import type { TrendProject } from "@venus/api/github-trends/types";
import type { ProjectCategory } from "@venus/db/schema/trends";
import { Search } from "lucide-react";
import Image from "next/image";

import {
	CATEGORY_LABELS,
	formatCompactNumber,
	formatFullNumber,
} from "./formatters";

export type CategoryFilter = "all" | ProjectCategory;

interface ProjectDirectoryProps {
	categoryFilter: CategoryFilter;
	categoryOptions: ProjectCategory[];
	onCategoryChange: (category: CategoryFilter) => void;
	onSearchChange: (value: string) => void;
	onSelect: (projectId: string) => void;
	projects: TrendProject[];
	searchTerm: string;
	selectedProjectId: string | null;
	totalCount: number;
}

export const ProjectDirectory = ({
	categoryFilter,
	categoryOptions,
	onCategoryChange,
	onSearchChange,
	onSelect,
	projects,
	searchTerm,
	selectedProjectId,
	totalCount,
}: ProjectDirectoryProps) => (
	<aside className="trend-directory">
		<header className="trend-directory-header">
			<div>
				<span className="trend-eyebrow">今日榜单</span>
				<h2>增长最快的项目</h2>
			</div>
			<span className="trend-directory-count">
				{projects.length}/{totalCount}
			</span>
		</header>

		<label className="trend-search-field">
			<Search aria-hidden="true" size={16} />
			<span className="sr-only">搜索项目</span>
			<input
				aria-label="搜索项目"
				onChange={(event) => onSearchChange(event.currentTarget.value)}
				placeholder="搜索项目、作者或主题"
				value={searchTerm}
			/>
		</label>

		<fieldset className="trend-category-tabs">
			<legend className="sr-only">项目分类</legend>
			<button
				aria-pressed={categoryFilter === "all"}
				className={categoryFilter === "all" ? "is-active" : undefined}
				onClick={() => onCategoryChange("all")}
				type="button"
			>
				全部
			</button>
			{categoryOptions.map((category) => (
				<button
					aria-pressed={categoryFilter === category}
					className={categoryFilter === category ? "is-active" : undefined}
					key={category}
					onClick={() => onCategoryChange(category)}
					type="button"
				>
					{CATEGORY_LABELS[category]}
				</button>
			))}
		</fieldset>

		<nav aria-label="Top 20 项目" className="trend-project-list">
			{projects.map((project) => {
				const isSelected = project.githubId === selectedProjectId;
				return (
					<button
						aria-pressed={isSelected}
						className={
							isSelected ? "is-selected trend-project-row" : "trend-project-row"
						}
						key={project.githubId}
						onClick={() => onSelect(project.githubId)}
						type="button"
					>
						<span className="trend-project-rank">
							{String(project.rank).padStart(2, "0")}
						</span>
						<Image
							alt=""
							className="trend-project-avatar"
							height={36}
							src={project.avatarUrl}
							width={36}
						/>
						<span className="trend-project-row-copy">
							<strong>{project.name}</strong>
							<small>
								{project.owner} · {CATEGORY_LABELS[project.category]}
							</small>
						</span>
						<span className="trend-project-row-growth">
							<strong>+{formatFullNumber(project.dailyGrowth)}</strong>
							<small>{formatCompactNumber(project.stars)} stars</small>
						</span>
					</button>
				);
			})}
		</nav>

		{projects.length === 0 ? (
			<div className="trend-directory-empty">
				<strong>没有匹配项目</strong>
				<span>调整搜索词或分类后重试。</span>
			</div>
		) : null}
	</aside>
);
