"use client";

import type { TrendReport } from "@venus/api/github-trends/types";
import { Download } from "lucide-react";

import {
	getFirstCustomerPlan,
	getPersonalPlaybook,
	getProjectProfile,
} from "./analysis-content";
import { CATEGORY_LABELS, formatFullNumber } from "./formatters";

interface ReportExportButtonProps {
	report: TrendReport;
}

const buildMarkdownReport = (report: TrendReport): string => {
	const lines = [
		`# GitHub 增长日报 · ${report.date}`,
		"",
		report.summary,
		"",
		`- 候选项目：${report.candidateCount}`,
		`- Top 20 日增信号：${formatFullNumber(report.totalStarGrowth)} stars`,
		`- 连续快照覆盖：${report.measuredCount}/${report.projects.length}`,
		`- 主导语言：${report.topLanguage ?? "未识别"}`,
		"",
	];

	for (const project of report.projects) {
		const projectProfile = getProjectProfile(project);
		const { businessInsight } = project.analysis;
		lines.push(
			`## ${project.rank}. [${project.fullName}](${project.url})`,
			"",
			project.description ?? "暂无项目描述。",
			"",
			`- 分类：${CATEGORY_LABELS[project.category]}`,
			`- 增长：+${formatFullNumber(project.dailyGrowth)} stars / 日（${project.growthMode === "measured" ? "实测" : "估算"}）`,
			`- 总 stars：${formatFullNumber(project.stars)}`,
			`- 语言：${project.language ?? "未识别"}`,
			`- 分析来源：${project.analysis.source === "model" ? "模型" : "规则降级"}`,
			"",
			"### 先用人话说清楚",
			projectProfile.plainSummary,
			"",
			`- 可以把它想成：${projectProfile.analogy}`,
			`- 普通人例子：${projectProfile.beginnerExample}`,
			`- 普通人能否直接用：${projectProfile.beginnerFit}`,
			...projectProfile.beginnerSteps.map(
				(step, index) => `- 入门第 ${index + 1} 步：${step}`
			),
			...projectProfile.glossary.map(
				({ meaning, term }) => `- 术语翻译：${term} = ${meaning}`
			),
			"",
			"### 技术细节",
			projectProfile.purpose,
			"",
			`- 产品形态：${projectProfile.productForm}`,
			`- 输入与输出：${projectProfile.inputsAndOutputs}`,
			...projectProfile.howItWorks.map(
				(step, index) => `- 运行步骤 ${index + 1}：${step}`
			),
			`- 具体使用例子：${projectProfile.concreteExample}`,
			`- 适合谁：${projectProfile.targetUsers}`,
			...projectProfile.coreUseCases.map((useCase) => `- 核心用途：${useCase}`),
			"",
			"### 个人如何利用这个项目赚钱",
			getPersonalPlaybook(project),
			"",
			`- 变现切口：${businessInsight.opportunity}`,
			`- 谁会付费：${businessInsight.targetCustomer}`,
			`- 第一单怎么找：${getFirstCustomerPlan(project)}`,
			`- 7 天验证：${businessInsight.firstStep}`,
			`- 投入与门槛：${businessInsight.barrier}`,
			...businessInsight.monetizationPaths.map((path) => `- 收费路径：${path}`),
			""
		);
	}

	return lines.join("\n");
};

export const ReportExportButton = ({ report }: ReportExportButtonProps) => {
	const handleDownload = () => {
		const reportBlob = new Blob([buildMarkdownReport(report)], {
			type: "text/markdown;charset=utf-8",
		});
		const downloadUrl = URL.createObjectURL(reportBlob);
		const downloadLink = document.createElement("a");
		downloadLink.href = downloadUrl;
		downloadLink.download = `github-trends-${report.date}.md`;
		document.body.append(downloadLink);
		downloadLink.click();
		downloadLink.remove();
		URL.revokeObjectURL(downloadUrl);
	};

	return (
		<button
			className="trend-action trend-action-primary"
			onClick={handleDownload}
			type="button"
		>
			<Download aria-hidden="true" size={16} />
			下载日报
		</button>
	);
};
