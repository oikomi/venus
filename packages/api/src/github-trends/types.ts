import type {
	GrowthMode,
	ProjectCategory,
	StoredProjectAnalysis,
} from "@venus/db/schema/trends";

export interface TrendProject {
	analysis: StoredProjectAnalysis;
	avatarUrl: string;
	capturedAt: string;
	category: ProjectCategory;
	createdAt: string;
	dailyGrowth: number;
	description: string | null;
	forks: number;
	fullName: string;
	githubId: string;
	growthMode: GrowthMode;
	growthPercent: number;
	homepage: string | null;
	isNewEntry: boolean;
	language: string | null;
	license: string | null;
	name: string;
	observedHours: number | null;
	openIssues: number;
	owner: string;
	previousStars: number | null;
	pushedAt: string;
	rank: number;
	rankingScore: number;
	stars: number;
	topics: string[];
	url: string;
}

export interface TrendReport {
	candidateCount: number;
	capturedAt: string;
	categoryBreakdown: Array<{
		category: ProjectCategory;
		count: number;
	}>;
	date: string;
	id: string;
	measuredCount: number;
	nextScheduledAt: string;
	projects: TrendProject[];
	summary: string;
	topLanguage: string | null;
	totalStarGrowth: number;
}

export interface TrendPageData {
	availableDates: string[];
	loadError: string | null;
	report: TrendReport | null;
}

export interface CollectionResult {
	alreadyCollected: boolean;
	analysisMode: "existing" | "model" | "rules";
	candidateCount: number;
	reportDate: string;
	topProjectCount: number;
}
