import { db } from "@venus/db";
import {
	type CategoryCount,
	repositorySnapshot,
	trendRun,
} from "@venus/db/schema/trends";
import { and, asc, desc, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";

import {
	buildProjectAnalysis,
	type EvaluatedRepository,
	evaluateRepository,
	type PreviousSnapshot,
} from "./analysis";
import { enrichRepositoriesWithReadmes, fetchGitHubCandidates } from "./github";
import { analyzeTopRepositories } from "./model-analysis";
import { getNextScheduledAt, getReportDate } from "./time";
import type { CollectionResult, TrendPageData, TrendProject } from "./types";

const TOP_PROJECT_LIMIT = 20;
const HISTORY_WINDOW_DAYS = 8;
const DAY_IN_MS = 86_400_000;
const RUN_STALE_AFTER_MS = 30 * 60 * 1000;
const MAX_ERROR_MESSAGE_LENGTH = 1000;

type SnapshotInsert = typeof repositorySnapshot.$inferInsert;

interface PreparedRun {
	alreadyCollected: boolean;
	candidateCount: number;
	runId: string;
	shouldCollect: boolean;
}

const prepareRun = async (
	reportDate: string,
	now: Date
): Promise<PreparedRun> => {
	const [existingRun] = await db
		.select({
			candidateCount: trendRun.candidateCount,
			id: trendRun.id,
			startedAt: trendRun.startedAt,
			status: trendRun.status,
		})
		.from(trendRun)
		.where(eq(trendRun.reportDate, reportDate))
		.limit(1);

	if (existingRun?.status === "completed") {
		return {
			alreadyCollected: true,
			candidateCount: existingRun.candidateCount,
			runId: existingRun.id,
			shouldCollect: false,
		};
	}

	const isActiveRun =
		existingRun?.status === "running" &&
		now.getTime() - existingRun.startedAt.getTime() < RUN_STALE_AFTER_MS;
	if (existingRun && isActiveRun) {
		return {
			alreadyCollected: true,
			candidateCount: existingRun.candidateCount,
			runId: existingRun.id,
			shouldCollect: false,
		};
	}

	if (existingRun) {
		await db
			.update(trendRun)
			.set({
				completedAt: null,
				errorMessage: null,
				startedAt: now,
				status: "running",
			})
			.where(eq(trendRun.id, existingRun.id));
		return {
			alreadyCollected: false,
			candidateCount: 0,
			runId: existingRun.id,
			shouldCollect: true,
		};
	}

	const [insertedRun] = await db
		.insert(trendRun)
		.values({ reportDate, startedAt: now, status: "running" })
		.onConflictDoNothing({ target: trendRun.reportDate })
		.returning({ id: trendRun.id });

	if (insertedRun) {
		return {
			alreadyCollected: false,
			candidateCount: 0,
			runId: insertedRun.id,
			shouldCollect: true,
		};
	}

	const [concurrentRun] = await db
		.select({ candidateCount: trendRun.candidateCount, id: trendRun.id })
		.from(trendRun)
		.where(eq(trendRun.reportDate, reportDate))
		.limit(1);

	if (!concurrentRun) {
		throw new Error("Unable to create or find the daily trend run");
	}

	return {
		alreadyCollected: true,
		candidateCount: concurrentRun.candidateCount,
		runId: concurrentRun.id,
		shouldCollect: false,
	};
};

const getPreviousTopProjects = async (
	reportDate: string
): Promise<Set<string>> => {
	const [previousRun] = await db
		.select({ id: trendRun.id })
		.from(trendRun)
		.where(
			and(eq(trendRun.status, "completed"), lt(trendRun.reportDate, reportDate))
		)
		.orderBy(desc(trendRun.reportDate))
		.limit(1);

	if (!previousRun) {
		return new Set();
	}

	const previousProjects = await db
		.select({ fullName: repositorySnapshot.fullName })
		.from(repositorySnapshot)
		.where(
			and(
				eq(repositorySnapshot.runId, previousRun.id),
				isNotNull(repositorySnapshot.rank)
			)
		);

	return new Set(previousProjects.map(({ fullName }) => fullName));
};

const getPreviousSnapshots = async (
	githubIds: number[],
	now: Date
): Promise<Map<number, PreviousSnapshot>> => {
	if (githubIds.length === 0) {
		return new Map();
	}

	const historyCutoff = new Date(
		now.getTime() - HISTORY_WINDOW_DAYS * DAY_IN_MS
	);
	const snapshots = await db
		.select({
			capturedAt: repositorySnapshot.capturedAt,
			githubId: repositorySnapshot.githubId,
			stars: repositorySnapshot.stars,
		})
		.from(repositorySnapshot)
		.where(
			and(
				inArray(repositorySnapshot.githubId, githubIds),
				gte(repositorySnapshot.capturedAt, historyCutoff)
			)
		)
		.orderBy(desc(repositorySnapshot.capturedAt));
	const latestSnapshots = new Map<number, PreviousSnapshot>();

	for (const snapshot of snapshots) {
		if (!latestSnapshots.has(snapshot.githubId)) {
			latestSnapshots.set(snapshot.githubId, snapshot);
		}
	}

	return latestSnapshots;
};

const sortRepositories = (
	repositories: EvaluatedRepository[]
): EvaluatedRepository[] =>
	repositories.toSorted((left, right) => {
		if (right.rankingScore !== left.rankingScore) {
			return right.rankingScore - left.rankingScore;
		}
		return right.stars - left.stars;
	});

const getCategoryBreakdown = (
	repositories: EvaluatedRepository[]
): CategoryCount[] => {
	const counts = new Map<EvaluatedRepository["category"], number>();
	for (const repository of repositories) {
		counts.set(repository.category, (counts.get(repository.category) ?? 0) + 1);
	}

	return [...counts.entries()]
		.map(([category, count]) => ({ category, count }))
		.toSorted((left, right) => right.count - left.count);
};

const getTopLanguage = (repositories: EvaluatedRepository[]): string | null => {
	const languageCounts = new Map<string, number>();
	for (const repository of repositories) {
		if (!repository.language) {
			continue;
		}
		languageCounts.set(
			repository.language,
			(languageCounts.get(repository.language) ?? 0) + 1
		);
	}

	let topLanguage: string | null = null;
	let topCount = 0;
	for (const [language, count] of languageCounts) {
		if (count > topCount) {
			topCount = count;
			topLanguage = language;
		}
	}

	return topLanguage;
};

const sumDailyGrowth = (repositories: EvaluatedRepository[]): number => {
	let totalGrowth = 0;
	for (const repository of repositories) {
		totalGrowth += repository.dailyGrowth;
	}
	return totalGrowth;
};

const buildDailySummary = ({
	candidateCount,
	measuredCount,
	topRepository,
}: {
	candidateCount: number;
	measuredCount: number;
	topRepository: EvaluatedRepository;
}): string => {
	const evidence =
		topRepository.growthMode === "measured"
			? `实测日增 ${topRepository.dailyGrowth} stars`
			: `首日估算日增 ${topRepository.dailyGrowth} stars`;
	return `本期从 ${candidateCount} 个候选项目中筛出 Top 20，其中 ${measuredCount} 个已有连续快照。${topRepository.fullName} 当前${evidence}，位列第一。建议优先关注连续增长与近期维护活跃同时成立的项目。`;
};

const buildSnapshotRows = ({
	analysesByFullName,
	now,
	runId,
	sortedRepositories,
}: {
	analysesByFullName: Awaited<
		ReturnType<typeof analyzeTopRepositories>
	>["analysesByFullName"];
	now: Date;
	runId: string;
	sortedRepositories: EvaluatedRepository[];
}): SnapshotInsert[] => {
	const topRepositories = sortedRepositories.slice(0, TOP_PROJECT_LIMIT);
	const rankByGithubId = new Map<number, number>();
	for (const [index, repository] of topRepositories.entries()) {
		rankByGithubId.set(repository.githubId, index + 1);
	}
	const maxRankingScore = topRepositories[0]?.rankingScore ?? 1;
	const snapshotRows: SnapshotInsert[] = [];

	for (const [index, repository] of sortedRepositories.entries()) {
		const overallRank = index + 1;
		snapshotRows.push({
			analysis:
				analysesByFullName.get(repository.fullName) ??
				buildProjectAnalysis({
					maxRankingScore,
					now,
					rank: overallRank,
					repository,
				}),
			avatarUrl: repository.avatarUrl,
			capturedAt: now,
			category: repository.category,
			createdAt: repository.createdAt,
			dailyGrowth: repository.dailyGrowth,
			description: repository.description,
			forks: repository.forks,
			fullName: repository.fullName,
			githubId: repository.githubId,
			growthMode: repository.growthMode,
			growthPercent: repository.growthPercent,
			homepage: repository.homepage,
			isNewEntry: repository.isNewEntry,
			license: repository.license,
			name: repository.name,
			observedHours: repository.observedHours,
			openIssues: repository.openIssues,
			owner: repository.owner,
			previousStars: repository.previousStars,
			primaryLanguage: repository.language,
			pushedAt: repository.pushedAt,
			rank: rankByGithubId.get(repository.githubId) ?? null,
			rankingScore: repository.rankingScore,
			runId,
			stars: repository.stars,
			topics: repository.topics,
			url: repository.url,
		});
	}

	return snapshotRows;
};

const getErrorMessage = (error: unknown): string => {
	if (error instanceof Error) {
		return error.message.slice(0, MAX_ERROR_MESSAGE_LENGTH);
	}
	return "Unknown daily trend collection error";
};

export const collectDailyTrendReport = async (): Promise<CollectionResult> => {
	const now = new Date();
	const reportDate = getReportDate(now);
	const preparedRun = await prepareRun(reportDate, now);

	if (!preparedRun.shouldCollect) {
		return {
			alreadyCollected: preparedRun.alreadyCollected,
			analysisMode: "existing",
			candidateCount: preparedRun.candidateCount,
			reportDate,
			topProjectCount: preparedRun.candidateCount > 0 ? TOP_PROJECT_LIMIT : 0,
		};
	}

	try {
		const [candidates, previousTopProjects] = await Promise.all([
			fetchGitHubCandidates(now),
			getPreviousTopProjects(reportDate),
		]);
		if (candidates.length === 0) {
			throw new Error("GitHub candidate search returned no repositories");
		}

		const previousSnapshots = await getPreviousSnapshots(
			candidates.map(({ githubId }) => githubId),
			now
		);
		const evaluatedRepositories = candidates.map((repository) =>
			evaluateRepository({
				now,
				previousSnapshot: previousSnapshots.get(repository.githubId),
				previousTopProjects,
				repository,
			})
		);
		const sortedRepositories = sortRepositories(evaluatedRepositories);
		const topRepositories = sortedRepositories.slice(0, TOP_PROJECT_LIMIT);
		const measuredCount = topRepositories.filter(
			({ growthMode }) => growthMode === "measured"
		).length;
		const [topRepository] = topRepositories;
		if (!topRepository) {
			throw new Error("Unable to rank GitHub trend candidates");
		}
		const analysisRepositories =
			await enrichRepositoriesWithReadmes(topRepositories);
		const modelAnalysisResult = await analyzeTopRepositories({
			now,
			repositories: analysisRepositories,
		});

		const categoryBreakdown = getCategoryBreakdown(topRepositories);
		const summary = buildDailySummary({
			candidateCount: candidates.length,
			measuredCount,
			topRepository,
		});
		const snapshotRows = buildSnapshotRows({
			analysesByFullName: modelAnalysisResult.analysesByFullName,
			now,
			runId: preparedRun.runId,
			sortedRepositories,
		});
		const totalStarGrowth = sumDailyGrowth(topRepositories);

		await db.transaction(async (transaction) => {
			await transaction
				.delete(repositorySnapshot)
				.where(eq(repositorySnapshot.runId, preparedRun.runId));
			await transaction.insert(repositorySnapshot).values(snapshotRows);
			await transaction
				.update(trendRun)
				.set({
					candidateCount: candidates.length,
					categoryBreakdown,
					completedAt: new Date(),
					errorMessage: modelAnalysisResult.errorMessage,
					measuredCount,
					status: "completed",
					summary,
					topLanguage: getTopLanguage(topRepositories),
					totalStarGrowth,
				})
				.where(eq(trendRun.id, preparedRun.runId));
		});

		return {
			alreadyCollected: false,
			analysisMode: modelAnalysisResult.mode,
			candidateCount: candidates.length,
			reportDate,
			topProjectCount: topRepositories.length,
		};
	} catch (error) {
		await db
			.update(trendRun)
			.set({
				completedAt: new Date(),
				errorMessage: getErrorMessage(error),
				status: "failed",
			})
			.where(eq(trendRun.id, preparedRun.runId));
		throw error;
	}
};

const loadTrendPageData = async (
	requestedDate?: string
): Promise<TrendPageData> => {
	const completedRuns = await db
		.select({
			candidateCount: trendRun.candidateCount,
			categoryBreakdown: trendRun.categoryBreakdown,
			completedAt: trendRun.completedAt,
			date: trendRun.reportDate,
			id: trendRun.id,
			measuredCount: trendRun.measuredCount,
			startedAt: trendRun.startedAt,
			summary: trendRun.summary,
			topLanguage: trendRun.topLanguage,
			totalStarGrowth: trendRun.totalStarGrowth,
		})
		.from(trendRun)
		.where(eq(trendRun.status, "completed"))
		.orderBy(desc(trendRun.reportDate))
		.limit(31);
	const selectedRun = requestedDate
		? completedRuns.find(({ date }) => date === requestedDate)
		: completedRuns[0];

	if (!selectedRun) {
		return {
			availableDates: completedRuns.map(({ date }) => date),
			loadError: null,
			report: null,
		};
	}

	const snapshots = await db
		.select()
		.from(repositorySnapshot)
		.where(
			and(
				eq(repositorySnapshot.runId, selectedRun.id),
				isNotNull(repositorySnapshot.rank)
			)
		)
		.orderBy(asc(repositorySnapshot.rank));
	const selectedAt = selectedRun.completedAt ?? selectedRun.startedAt;
	const projects: TrendProject[] = [];

	for (const snapshot of snapshots) {
		if (snapshot.rank === null) {
			continue;
		}
		projects.push({
			analysis: snapshot.analysis,
			avatarUrl: snapshot.avatarUrl,
			capturedAt: snapshot.capturedAt.toISOString(),
			category: snapshot.category,
			createdAt: snapshot.createdAt.toISOString(),
			dailyGrowth: snapshot.dailyGrowth,
			description: snapshot.description,
			forks: snapshot.forks,
			fullName: snapshot.fullName,
			githubId: String(snapshot.githubId),
			growthMode: snapshot.growthMode,
			growthPercent: snapshot.growthPercent,
			homepage: snapshot.homepage,
			isNewEntry: snapshot.isNewEntry,
			language: snapshot.primaryLanguage,
			license: snapshot.license,
			name: snapshot.name,
			observedHours: snapshot.observedHours,
			openIssues: snapshot.openIssues,
			owner: snapshot.owner,
			previousStars: snapshot.previousStars,
			pushedAt: snapshot.pushedAt.toISOString(),
			rank: snapshot.rank,
			rankingScore: snapshot.rankingScore,
			stars: snapshot.stars,
			topics: snapshot.topics,
			url: snapshot.url,
		});
	}

	return {
		availableDates: completedRuns.map(({ date }) => date),
		loadError: null,
		report: {
			candidateCount: selectedRun.candidateCount,
			capturedAt: selectedAt.toISOString(),
			categoryBreakdown: selectedRun.categoryBreakdown,
			date: selectedRun.date,
			id: selectedRun.id,
			measuredCount: selectedRun.measuredCount,
			nextScheduledAt: getNextScheduledAt(new Date()).toISOString(),
			projects,
			summary: selectedRun.summary,
			topLanguage: selectedRun.topLanguage,
			totalStarGrowth: selectedRun.totalStarGrowth,
		},
	};
};

export const getTrendPageData = async (
	requestedDate?: string
): Promise<TrendPageData> => {
	try {
		return await loadTrendPageData(requestedDate);
	} catch {
		return {
			availableDates: [],
			loadError: "趋势数据库暂不可用，请检查连接并执行最新迁移。",
			report: null,
		};
	}
};
