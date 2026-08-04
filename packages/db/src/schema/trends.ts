import {
	bigint,
	boolean,
	date,
	index,
	integer,
	jsonb,
	pgTable,
	real,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

export type TrendRunStatus = "completed" | "failed" | "running";
export type GrowthMode = "estimated" | "measured";
export type ProjectCategory =
	| "ai"
	| "data"
	| "developer-tools"
	| "infrastructure"
	| "mobile"
	| "security"
	| "web"
	| "other";
export type RiskLevel = "high" | "low" | "medium";
export type AnalysisSource = "model" | "rules";

export interface CategoryCount {
	category: ProjectCategory;
	count: number;
}

export interface StoredBusinessInsight {
	barrier: string;
	firstCustomerPlan?: string;
	firstStep: string;
	monetizationPaths: string[];
	opportunity: string;
	personalPlaybook?: string;
	targetCustomer: string;
}

export interface StoredGlossaryEntry {
	meaning: string;
	term: string;
}

export interface StoredProjectProfile {
	analogy?: string;
	beginnerExample?: string;
	beginnerFit?: string;
	beginnerSteps?: string[];
	concreteExample?: string;
	coreUseCases: string[];
	glossary?: StoredGlossaryEntry[];
	howItWorks?: string[];
	inputsAndOutputs?: string;
	plainSummary?: string;
	productForm?: string;
	purpose: string;
	targetUsers: string;
}

export interface StoredProjectAnalysis {
	businessInsight: StoredBusinessInsight;
	overview: string;
	projectProfile?: StoredProjectProfile;
	recommendation: string;
	riskLevel: RiskLevel;
	risks: string[];
	scores: {
		activity: number;
		community: number;
		freshness: number;
		momentum: number;
	};
	source: AnalysisSource;
	strengths: string[];
	whyTrending: string[];
}

export const trendRun = pgTable(
	"trend_run",
	{
		candidateCount: integer("candidate_count").default(0).notNull(),
		categoryBreakdown: jsonb("category_breakdown")
			.$type<CategoryCount[]>()
			.default([])
			.notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		errorMessage: text("error_message"),
		id: uuid("id").defaultRandom().primaryKey(),
		measuredCount: integer("measured_count").default(0).notNull(),
		reportDate: date("report_date").notNull().unique(),
		startedAt: timestamp("started_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		status: text("status").$type<TrendRunStatus>().notNull(),
		summary: text("summary").default("").notNull(),
		topLanguage: text("top_language"),
		totalStarGrowth: integer("total_star_growth").default(0).notNull(),
	},
	(table) => [
		index("trend_run_status_date_idx").on(table.status, table.reportDate),
	]
);

export const repositorySnapshot = pgTable(
	"repository_snapshot",
	{
		analysis: jsonb("analysis").$type<StoredProjectAnalysis>().notNull(),
		avatarUrl: text("avatar_url").notNull(),
		capturedAt: timestamp("captured_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		category: text("category").$type<ProjectCategory>().notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		dailyGrowth: integer("daily_growth").default(0).notNull(),
		description: text("description"),
		forks: integer("forks").default(0).notNull(),
		fullName: text("full_name").notNull(),
		githubId: bigint("github_id", { mode: "number" }).notNull(),
		growthMode: text("growth_mode").$type<GrowthMode>().notNull(),
		growthPercent: real("growth_percent").default(0).notNull(),
		homepage: text("homepage"),
		id: uuid("id").defaultRandom().primaryKey(),
		isNewEntry: boolean("is_new_entry").default(false).notNull(),
		license: text("license"),
		name: text("name").notNull(),
		observedHours: real("observed_hours"),
		openIssues: integer("open_issues").default(0).notNull(),
		owner: text("owner").notNull(),
		previousStars: integer("previous_stars"),
		primaryLanguage: text("primary_language"),
		pushedAt: timestamp("pushed_at", { withTimezone: true }).notNull(),
		rank: integer("rank"),
		rankingScore: real("ranking_score").default(0).notNull(),
		runId: uuid("run_id")
			.notNull()
			.references(() => trendRun.id, { onDelete: "cascade" }),
		stars: integer("stars").default(0).notNull(),
		topics: jsonb("topics").$type<string[]>().default([]).notNull(),
		url: text("url").notNull(),
	},
	(table) => [
		index("repository_snapshot_run_rank_idx").on(table.runId, table.rank),
		index("repository_snapshot_github_captured_idx").on(
			table.githubId,
			table.capturedAt
		),
		index("repository_snapshot_name_captured_idx").on(
			table.fullName,
			table.capturedAt
		),
	]
);

export const trendSchema = {
	repositorySnapshot,
	trendRun,
};
