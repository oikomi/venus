import type { TrendProject } from "@venus/api/github-trends/types";
import {
	ArrowUpRight,
	BriefcaseBusiness,
	ChevronDown,
	CircleDollarSign,
	CirclePlay,
	Clock3,
	Code2,
	GitFork,
	Lightbulb,
	Star,
	Users,
	Workflow,
} from "lucide-react";
import Image from "next/image";

import {
	getFirstCustomerPlan,
	getPersonalPlaybook,
	getProjectProfile,
} from "./analysis-content";
import {
	CATEGORY_LABELS,
	formatCompactNumber,
	formatDateTime,
	formatFullNumber,
} from "./formatters";

interface ProjectInspectorProps {
	project: TrendProject;
}

export const ProjectInspector = ({ project }: ProjectInspectorProps) => {
	const projectProfile = getProjectProfile(project);
	const { businessInsight } = project.analysis;
	const [primaryOffer, ...additionalOffers] = businessInsight.monetizationPaths;

	return (
		<article className="trend-report">
			<header className="trend-report-hero">
				<div className="trend-report-identity">
					<Image
						alt=""
						className="trend-report-avatar"
						height={64}
						priority
						src={project.avatarUrl}
						width={64}
					/>
					<div>
						<span className="trend-eyebrow">
							#{String(project.rank).padStart(2, "0")} · {project.owner}
						</span>
						<h1>{project.name}</h1>
					</div>
				</div>
				<a
					aria-label={`在 GitHub 打开 ${project.fullName}`}
					className="trend-repository-link"
					href={project.url}
					rel="noopener noreferrer"
					target="_blank"
				>
					GitHub
					<ArrowUpRight aria-hidden="true" size={17} />
				</a>
				<p className="trend-report-description">
					{projectProfile.plainSummary}
				</p>
				<div className="trend-report-tags">
					<span>{CATEGORY_LABELS[project.category]}</span>
					{project.language ? <span>{project.language}</span> : null}
					{project.license ? <span>{project.license}</span> : null}
					<span>
						{project.analysis.source === "model" ? "模型分析" : "规则分析"}
					</span>
				</div>
			</header>

			<dl className="trend-report-metrics">
				<div>
					<dt>
						<Star aria-hidden="true" size={15} />
						Stars
					</dt>
					<dd>{formatCompactNumber(project.stars)}</dd>
				</div>
				<div>
					<dt>
						<Workflow aria-hidden="true" size={15} />
						日增
					</dt>
					<dd>+{formatFullNumber(project.dailyGrowth)}</dd>
				</div>
				<div>
					<dt>
						<GitFork aria-hidden="true" size={15} />
						Forks
					</dt>
					<dd>{formatCompactNumber(project.forks)}</dd>
				</div>
				<div>
					<dt>
						<Code2 aria-hidden="true" size={15} />
						增长占比
					</dt>
					<dd>{project.growthPercent.toFixed(2)}%</dd>
				</div>
			</dl>

			<nav aria-label="项目报告章节" className="trend-report-nav">
				<a href="#project-overview">项目解读</a>
				<a href="#project-business">个人变现</a>
			</nav>

			<section className="trend-report-section" id="project-overview">
				<header className="trend-report-section-header">
					<div className="trend-section-icon trend-section-icon-blue">
						<Lightbulb aria-hidden="true" size={18} />
					</div>
					<div>
						<span className="trend-eyebrow">START HERE</span>
						<h2>先用人话说清楚</h2>
						<p>它像什么、谁会用，以及最后能拿到什么</p>
					</div>
				</header>

				<div className="trend-explanation-pair">
					<div>
						<span>把它想成</span>
						<p>{projectProfile.analogy}</p>
					</div>
					<div>
						<span>
							<CirclePlay aria-hidden="true" size={16} />
							举个例子
						</span>
						<p>{projectProfile.beginnerExample}</p>
					</div>
				</div>

				<div className="trend-beginner-fit">
					<Users aria-hidden="true" size={18} />
					<div>
						<strong>普通人能不能直接用？</strong>
						<p>{projectProfile.beginnerFit}</p>
					</div>
				</div>

				<div className="trend-beginner-steps">
					<div className="trend-subsection-heading">
						<Workflow aria-hidden="true" size={16} />
						<h3>想试一试，只做这三步</h3>
					</div>
					<ol>
						{projectProfile.beginnerSteps.map((step) => (
							<li className="trend-beginner-step" key={step}>
								{step}
							</li>
						))}
					</ol>
				</div>

				<details className="trend-progressive-details trend-technical-details">
					<summary>
						<span>
							<Code2 aria-hidden="true" size={17} />
							<span>
								<strong>技术细节</strong>
								<small>产品形态、安装过程、输入输出和术语</small>
							</span>
						</span>
						<ChevronDown
							aria-hidden="true"
							className="trend-details-chevron"
							size={18}
						/>
					</summary>
					<div className="trend-details-body">
						<p className="trend-technical-purpose">{projectProfile.purpose}</p>

						<dl className="trend-profile-facts">
							<div>
								<dt>产品形态</dt>
								<dd>{projectProfile.productForm}</dd>
							</div>
							<div>
								<dt>输入与输出</dt>
								<dd>{projectProfile.inputsAndOutputs}</dd>
							</div>
						</dl>

						<div className="trend-profile-grid">
							<div className="trend-profile-workflow-block">
								<div className="trend-subsection-heading">
									<Workflow aria-hidden="true" size={16} />
									<h3>实际怎么运行</h3>
								</div>
								<ol className="trend-profile-workflow">
									{projectProfile.howItWorks.map((step) => (
										<li key={step}>{step}</li>
									))}
								</ol>
							</div>
							<div className="trend-profile-example">
								<div className="trend-subsection-heading">
									<CirclePlay aria-hidden="true" size={16} />
									<h3>完整使用过程</h3>
								</div>
								<p>{projectProfile.concreteExample}</p>
							</div>
						</div>

						<div className="trend-profile-bottom-grid">
							<div>
								<div className="trend-subsection-heading">
									<Users aria-hidden="true" size={16} />
									<h3>适合谁</h3>
								</div>
								<p>{projectProfile.targetUsers}</p>
							</div>
							<div>
								<div className="trend-subsection-heading">
									<Code2 aria-hidden="true" size={16} />
									<h3>能解决的具体任务</h3>
								</div>
								<ul className="trend-report-list">
									{projectProfile.coreUseCases.map((useCase) => (
										<li key={useCase}>{useCase}</li>
									))}
								</ul>
							</div>
						</div>

						<div className="trend-glossary">
							<h3>术语翻译</h3>
							<dl>
								{projectProfile.glossary.map(({ meaning, term }) => (
									<div key={`${term}-${meaning}`}>
										<dt>{term}</dt>
										<dd>{meaning}</dd>
									</div>
								))}
							</dl>
						</div>

						<div className="trend-original-description">
							<strong>GitHub 原始简介</strong>
							<p>{project.description ?? "仓库暂未提供项目简介。"}</p>
						</div>
					</div>
				</details>
			</section>

			<section className="trend-report-section" id="project-business">
				<header className="trend-report-section-header">
					<div className="trend-section-icon trend-section-icon-green">
						<BriefcaseBusiness aria-hidden="true" size={18} />
					</div>
					<div>
						<span className="trend-eyebrow">SOLO BUSINESS</span>
						<h2>这东西怎么帮个人赚钱</h2>
						<p>从一项小服务开始，而不是先做一家公司</p>
					</div>
				</header>

				<div className="trend-primary-offer">
					<span>最容易开始的一种卖法</span>
					<p>{primaryOffer ?? businessInsight.opportunity}</p>
				</div>

				<div className="trend-business-simple-grid">
					<div>
						<span>谁会买</span>
						<p>{businessInsight.targetCustomer}</p>
					</div>
					<div>
						<span>你要交付什么</span>
						<p>{getPersonalPlaybook(project)}</p>
					</div>
				</div>

				<div className="trend-first-sale-plan">
					<div className="trend-subsection-heading">
						<CirclePlay aria-hidden="true" size={16} />
						<h3>怎么迈出第一步</h3>
					</div>
					<ol>
						<li className="trend-first-sale-step">
							<strong>找到第一位客户</strong>
							<p>{getFirstCustomerPlan(project)}</p>
						</li>
						<li className="trend-first-sale-step">
							<strong>7 天内先验证</strong>
							<p>{businessInsight.firstStep}</p>
						</li>
					</ol>
				</div>

				<details className="trend-progressive-details trend-commercial-details">
					<summary>
						<span>
							<CircleDollarSign aria-hidden="true" size={17} />
							<span>
								<strong>其他赚钱方式和门槛</strong>
								<small>更多收费选择、客户为什么付钱和必要投入</small>
							</span>
						</span>
						<ChevronDown
							aria-hidden="true"
							className="trend-details-chevron"
							size={18}
						/>
					</summary>
					<div className="trend-details-body">
						<dl className="trend-business-details">
							<div>
								<dt>客户为什么愿意付钱</dt>
								<dd>{businessInsight.opportunity}</dd>
							</div>
							<div>
								<dt>投入与门槛</dt>
								<dd>{businessInsight.barrier}</dd>
							</div>
						</dl>
						{additionalOffers.length > 0 ? (
							<div className="trend-monetization-block">
								<div className="trend-subsection-heading">
									<CircleDollarSign aria-hidden="true" size={16} />
									<h3>其他可以卖的服务</h3>
								</div>
								<ol className="trend-monetization-list">
									{additionalOffers.map((path) => (
										<li key={path}>{path}</li>
									))}
								</ol>
							</div>
						) : null}
					</div>
				</details>
			</section>

			<footer className="trend-report-footer">
				<span>
					<Clock3 aria-hidden="true" size={14} />
					分析更新于 {formatDateTime(project.capturedAt)}
				</span>
				<span>{project.topics.slice(0, 4).join(" · ")}</span>
			</footer>
		</article>
	);
};
