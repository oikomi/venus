"use client";

import type { TrendPageData } from "@venus/api/github-trends/types";
import {
	CalendarDays,
	ChevronDown,
	Clock3,
	DatabaseZap,
	FlaskConical,
	Sparkles,
	TrendingUp,
} from "lucide-react";
import { useRef, useState } from "react";

import { ModeToggle } from "@/components/mode-toggle";
import {
	formatDateTime,
	formatFullNumber,
	formatReportDate,
} from "./formatters";
import { type CategoryFilter, ProjectDirectory } from "./project-directory";
import { ProjectInspector } from "./project-inspector";
import { ReportExportButton } from "./report-export-button";

interface TrendDashboardProps {
	data: TrendPageData;
}

const EmptyDashboard = ({ data }: TrendDashboardProps) => (
	<div className="trend-shell trend-shell-empty">
		<header className="trend-header">
			<a aria-label="GitRise 首页" className="trend-brand" href="/">
				<span aria-hidden="true" className="trend-brand-mark">
					<TrendingUp size={19} strokeWidth={2.4} />
				</span>
				<span>
					<strong>GitRise</strong>
					<small>开源增长情报</small>
				</span>
			</a>
			<ModeToggle />
		</header>
		<main className="trend-empty-page">
			<div aria-hidden="true" className="trend-empty-icon">
				{data.loadError ? <DatabaseZap size={24} /> : <Sparkles size={24} />}
			</div>
			<span className="trend-eyebrow">数据状态</span>
			<h1>{data.loadError ? "数据服务尚未就绪" : "等待首份日报"}</h1>
			<p>
				{data.loadError ??
					"每天 09:00 自动采集 GitHub 增长项目，完成后将在这里生成 Top 20 和逐项目报告。"}
			</p>
		</main>
	</div>
);

export const TrendDashboard = ({ data }: TrendDashboardProps) => {
	if (!data.report) {
		return <EmptyDashboard data={data} />;
	}

	return <ReportWorkspace data={data} report={data.report} />;
};

interface ReportWorkspaceProps {
	data: TrendPageData;
	report: NonNullable<TrendPageData["report"]>;
}

const ReportWorkspace = ({ data, report }: ReportWorkspaceProps) => {
	const [searchTerm, setSearchTerm] = useState("");
	const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
	const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
		report.projects[0]?.githubId ?? null
	);
	const detailRef = useRef<HTMLElement>(null);
	const normalizedSearchTerm = searchTerm.trim().toLowerCase();
	const filteredProjects = report.projects.filter((project) => {
		const matchesCategory =
			categoryFilter === "all" || project.category === categoryFilter;
		const matchesSearch =
			normalizedSearchTerm.length === 0 ||
			[project.fullName, project.description ?? "", ...project.topics]
				.join(" ")
				.toLowerCase()
				.includes(normalizedSearchTerm);
		return matchesCategory && matchesSearch;
	});
	const [firstFilteredProject] = filteredProjects;
	const selectedProject =
		filteredProjects.find(({ githubId }) => githubId === selectedProjectId) ??
		firstFilteredProject;
	const categoryOptions = report.categoryBreakdown.map(
		({ category }) => category
	);
	const coveragePercent = Math.round(
		(report.measuredCount / Math.max(report.projects.length, 1)) * 100
	);

	const handleDateChange = (date: string) => {
		const target =
			date === data.availableDates[0]
				? "/"
				: `/?date=${encodeURIComponent(date)}`;
		globalThis.location.assign(target);
	};

	const handleProjectSelect = (projectId: string) => {
		setSelectedProjectId(projectId);
		const prefersReducedMotion = globalThis.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;
		const isMobile = globalThis.matchMedia("(max-width: 820px)").matches;
		globalThis.requestAnimationFrame(() => {
			const behavior = prefersReducedMotion ? "auto" : "smooth";
			if (isMobile) {
				detailRef.current?.scrollIntoView({ behavior, block: "start" });
				return;
			}
			detailRef.current?.scrollTo({ behavior, top: 0 });
		});
	};

	return (
		<div className="trend-shell">
			<header className="trend-header">
				<a aria-label="GitRise 首页" className="trend-brand" href="/">
					<span aria-hidden="true" className="trend-brand-mark">
						<TrendingUp size={19} strokeWidth={2.4} />
					</span>
					<span>
						<strong>GitRise</strong>
						<small>开源增长情报</small>
					</span>
				</a>

				<div className="trend-header-status">
					<span className="trend-live-state">
						<span aria-hidden="true" />
						日报已更新
					</span>
					<span>{formatDateTime(report.capturedAt)}</span>
					<span className="trend-next-run">
						<Clock3 aria-hidden="true" size={13} />
						下次 {formatDateTime(report.nextScheduledAt)}
					</span>
				</div>

				<div className="trend-header-actions">
					<label className="trend-date-select">
						<CalendarDays
							aria-hidden="true"
							className="trend-date-icon"
							size={15}
						/>
						<span className="sr-only">选择日报日期</span>
						<select
							aria-label="选择日报日期"
							onChange={(event) => handleDateChange(event.currentTarget.value)}
							value={report.date}
						>
							{data.availableDates.map((date) => (
								<option key={date} value={date}>
									{formatReportDate(date)}
								</option>
							))}
						</select>
					</label>
					<ModeToggle />
					<ReportExportButton report={report} />
				</div>
			</header>

			<section aria-label="日报概览" className="trend-overview-bar">
				<div className="trend-report-date">
					<span>{formatReportDate(report.date)}</span>
					<strong>GitHub Top 20</strong>
				</div>
				<dl className="trend-overview-metrics">
					<div>
						<dt>日增信号</dt>
						<dd>+{formatFullNumber(report.totalStarGrowth)}</dd>
					</div>
					<div>
						<dt>实测覆盖</dt>
						<dd>{coveragePercent}%</dd>
					</div>
					<div>
						<dt>主导语言</dt>
						<dd>{report.topLanguage ?? "—"}</dd>
					</div>
					<div>
						<dt>候选项目</dt>
						<dd>{report.candidateCount}</dd>
					</div>
				</dl>
			</section>

			<div className="trend-workbench">
				<ProjectDirectory
					categoryFilter={categoryFilter}
					categoryOptions={categoryOptions}
					onCategoryChange={setCategoryFilter}
					onSearchChange={setSearchTerm}
					onSelect={handleProjectSelect}
					projects={filteredProjects}
					searchTerm={searchTerm}
					selectedProjectId={selectedProject?.githubId ?? null}
					totalCount={report.projects.length}
				/>

				<main className="trend-detail" ref={detailRef}>
					<div className="trend-mobile-picker">
						<label>
							<span>正在查看</span>
							<select
								onChange={(event) =>
									handleProjectSelect(event.currentTarget.value)
								}
								value={selectedProject?.githubId ?? ""}
							>
								{report.projects.map((project) => (
									<option key={project.githubId} value={project.githubId}>
										#{String(project.rank).padStart(2, "0")} ·{" "}
										{project.fullName}
									</option>
								))}
							</select>
							<ChevronDown aria-hidden="true" size={16} />
						</label>
					</div>

					{selectedProject ? (
						<ProjectInspector
							key={selectedProject.githubId}
							project={selectedProject}
						/>
					) : (
						<div className="trend-no-selection">
							<strong>没有可显示的项目</strong>
							<span>请清除筛选条件后再试。</span>
						</div>
					)}

					<details className="trend-methodology">
						<summary>
							<span>
								<FlaskConical aria-hidden="true" size={16} />
								排名与数据口径
							</span>
							<ChevronDown aria-hidden="true" size={16} />
						</summary>
						<div>
							<p>
								每天从 GitHub 搜索接口汇总近 90 天新建、近 7
								天活跃且具备一定社区规模的仓库，并保存连续快照。
							</p>
							<p>
								排名参考 star 增量、维护活跃度、项目新鲜度、fork
								比例和许可证信号。没有历史快照时，日增会明确标记为估算。
							</p>
						</div>
					</details>
				</main>
			</div>
		</div>
	);
};
