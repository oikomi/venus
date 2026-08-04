import { env } from "@venus/env/server";
import { z } from "zod";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";
const SEARCH_PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 20_000;
const README_REQUEST_TIMEOUT_MS = 10_000;
const README_MAX_LENGTH = 6000;
const DAY_IN_MS = 86_400_000;
const MARKDOWN_CODE_BLOCK_PATTERN = /```[\s\S]*?```/g;
const MARKDOWN_LINK_PATTERN = /\[([^\]]+)\]\([^)]*\)/g;

const githubRepositorySchema = z.object({
	archived: z.boolean(),
	created_at: z.string(),
	description: z.string().nullable(),
	fork: z.boolean(),
	forks_count: z.number().int().nonnegative(),
	full_name: z.string(),
	homepage: z.string().nullable(),
	html_url: z.url(),
	id: z.number().int().positive(),
	language: z.string().nullable(),
	license: z
		.object({
			spdx_id: z.string().nullable(),
		})
		.nullable(),
	name: z.string(),
	open_issues_count: z.number().int().nonnegative(),
	owner: z.object({
		avatar_url: z.url(),
		login: z.string(),
	}),
	pushed_at: z.string().nullable(),
	stargazers_count: z.number().int().nonnegative(),
	topics: z.array(z.string()).optional().default([]),
	updated_at: z.string(),
});

const githubSearchResponseSchema = z.object({
	items: z.array(githubRepositorySchema),
});

type GitHubRepositoryResponse = z.infer<typeof githubRepositorySchema>;

export interface GitHubRepository {
	avatarUrl: string;
	createdAt: Date;
	description: string | null;
	forks: number;
	fullName: string;
	githubId: number;
	homepage: string | null;
	language: string | null;
	license: string | null;
	name: string;
	openIssues: number;
	owner: string;
	pushedAt: Date;
	readmeExcerpt: string | null;
	stars: number;
	topics: string[];
	url: string;
}

const formatQueryDate = (date: Date): string => date.toISOString().slice(0, 10);

const subtractDays = (date: Date, days: number): Date =>
	new Date(date.getTime() - days * DAY_IN_MS);

const getSearchQueries = (now: Date): string[] => [
	`created:>=${formatQueryDate(subtractDays(now, 14))} stars:>=10 fork:false archived:false`,
	`created:>=${formatQueryDate(subtractDays(now, 90))} stars:>=50 fork:false archived:false`,
	`pushed:>=${formatQueryDate(subtractDays(now, 7))} stars:>=500 fork:false archived:false`,
];

const mapRepository = (
	repository: GitHubRepositoryResponse
): GitHubRepository => {
	const licenseId = repository.license?.spdx_id;
	return {
		avatarUrl: repository.owner.avatar_url,
		createdAt: new Date(repository.created_at),
		description: repository.description,
		forks: repository.forks_count,
		fullName: repository.full_name,
		githubId: repository.id,
		homepage: repository.homepage || null,
		language: repository.language,
		license: licenseId && licenseId !== "NOASSERTION" ? licenseId : null,
		name: repository.name,
		openIssues: repository.open_issues_count,
		owner: repository.owner.login,
		pushedAt: new Date(repository.pushed_at ?? repository.updated_at),
		readmeExcerpt: null,
		stars: repository.stargazers_count,
		topics: repository.topics,
		url: repository.html_url,
	};
};

const getGitHubHeaders = (accept: string): Record<string, string> => {
	const headers: Record<string, string> = {
		Accept: accept,
		"User-Agent": "venus-github-trend-report",
		"X-GitHub-Api-Version": GITHUB_API_VERSION,
	};

	if (env.GITHUB_TOKEN) {
		headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
	}

	return headers;
};

const fetchSearchResults = async (
	query: string
): Promise<GitHubRepositoryResponse[]> => {
	const searchParams = new URLSearchParams({
		order: "desc",
		per_page: String(SEARCH_PAGE_SIZE),
		q: query,
		sort: "stars",
	});
	const response = await fetch(
		`${GITHUB_API_URL}/search/repositories?${searchParams}`,
		{
			headers: getGitHubHeaders("application/vnd.github+json"),
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		}
	);

	if (!response.ok) {
		const responseMessage = (await response.text()).slice(0, 240);
		throw new Error(
			`GitHub API request failed (${response.status}): ${responseMessage}`
		);
	}

	const parsedResponse = githubSearchResponseSchema.safeParse(
		await response.json()
	);
	if (!parsedResponse.success) {
		throw new Error("GitHub API returned an unexpected repository payload");
	}

	return parsedResponse.data.items;
};

const cleanReadmeExcerpt = (readme: string): string | null => {
	const lines = readme
		.replace(MARKDOWN_CODE_BLOCK_PATTERN, " ")
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => {
			if (line.length === 0 || line.startsWith("<")) {
				return false;
			}
			return !(line.startsWith("![") || line.startsWith("[!["));
		});
	const excerpt = lines.join(" ").replace(MARKDOWN_LINK_PATTERN, "$1");
	return excerpt.slice(0, README_MAX_LENGTH).trim() || null;
};

const fetchRepositoryReadme = async (
	repository: GitHubRepository
): Promise<string | null> => {
	const readmeUrl = `${GITHUB_API_URL}/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/readme`;
	try {
		const response = await fetch(readmeUrl, {
			headers: getGitHubHeaders("application/vnd.github.raw+json"),
			signal: AbortSignal.timeout(README_REQUEST_TIMEOUT_MS),
		});
		if (!response.ok) {
			return null;
		}
		return cleanReadmeExcerpt(await response.text());
	} catch {
		return null;
	}
};

export const enrichRepositoriesWithReadmes = async <
	Repository extends GitHubRepository,
>(
	repositories: Repository[]
): Promise<Repository[]> =>
	Promise.all(
		repositories.map(async (repository) => ({
			...repository,
			readmeExcerpt:
				repository.readmeExcerpt ?? (await fetchRepositoryReadme(repository)),
		}))
	);

export const fetchGitHubCandidates = async (
	now: Date
): Promise<GitHubRepository[]> => {
	const searchResults = await Promise.all(
		getSearchQueries(now).map((query) => fetchSearchResults(query))
	);
	const repositoriesById = new Map<number, GitHubRepository>();

	for (const repositories of searchResults) {
		for (const repository of repositories) {
			if (repository.archived || repository.fork) {
				continue;
			}
			repositoriesById.set(repository.id, mapRepository(repository));
		}
	}

	return [...repositoriesById.values()].sort(
		(left, right) => right.stars - left.stars
	);
};
