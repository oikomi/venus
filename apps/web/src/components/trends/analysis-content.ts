import type { TrendProject } from "@venus/api/github-trends/types";
import type { StoredProjectProfile } from "@venus/db/schema/trends";

const buildFallbackUseCases = (project: TrendProject): string[] => {
	const topicUseCases = project.topics
		.slice(0, 3)
		.map((topic) => `围绕 ${topic} 主题验证和集成仓库能力`);
	if (topicUseCases.length > 0) {
		return topicUseCases;
	}
	return [
		"根据仓库公开描述验证核心功能",
		"阅读 README、示例和许可证后评估实际集成方式",
	];
};

export const getProjectProfile = (
	project: TrendProject
): Required<StoredProjectProfile> => {
	const storedProfile = project.analysis.projectProfile;
	const fallbackPurpose = project.description
		? `${project.fullName} 的公开定位是：${project.description}`
		: `${project.fullName} 暂未提供足够的公开描述，需要结合 README 和示例进一步判断。`;
	const fallbackProductForm = `这是一个以 ${project.language ?? "未标明语言"} 为主要技术栈的开源项目，实际使用入口和部署方式需要以仓库 README 为准。`;
	const fallbackProfile: Required<StoredProjectProfile> = {
		analogy:
			"你可以把它理解成一件附带公开说明书的专业工具：它能否解决你的问题，要用一个小任务实际验证后才能确定。",
		beginnerExample: `例如，先准备一份不含隐私的测试材料，请熟悉这类工具的人按照 ${project.name} 的公开示例操作，再检查它最终交出的结果是否正是你需要的。`,
		beginnerFit:
			"旧版报告没有记录它是否适合非技术用户。若安装说明出现代码、命令、服务器或密钥，请找技术伙伴完成首次安装。",
		beginnerSteps: [
			"先查看项目的公开演示，确认它解决的问题与你的真实需求一致",
			"使用官方最小示例；无法直接体验时，请技术伙伴代为安装",
			"换成一份不含隐私的真实小任务，检查最终结果是否可用",
		],
		concreteExample: `例如，先选取一个与 ${project.name} 公开描述一致的小任务，按照 README 跑通输入、处理和结果检查，再判断是否适合接入真实流程。`,
		coreUseCases: buildFallbackUseCases(project),
		glossary: [
			{
				meaning: "项目作者用来介绍用途、安装方法和示例的说明文档。",
				term: "项目说明",
			},
		],
		howItWorks: [
			"按照仓库 README 完成安装、配置或启动",
			"提供项目要求的任务、数据或连接信息",
			"检查项目返回的结果，并结合示例确认能力边界",
		],
		inputsAndOutputs:
			"输入和输出形式未在旧版分析中结构化记录，需要以仓库 README、示例和接口文档为准。",
		plainSummary: fallbackPurpose,
		productForm: fallbackProductForm,
		purpose: fallbackPurpose,
		targetUsers:
			"需要该仓库公开能力，并愿意自行评估成熟度与集成成本的开发者或团队",
	};

	if (!storedProfile) {
		return fallbackProfile;
	}

	return {
		analogy: storedProfile.analogy ?? fallbackProfile.analogy,
		beginnerExample:
			storedProfile.beginnerExample ?? fallbackProfile.beginnerExample,
		beginnerFit: storedProfile.beginnerFit ?? fallbackProfile.beginnerFit,
		beginnerSteps: storedProfile.beginnerSteps ?? fallbackProfile.beginnerSteps,
		concreteExample:
			storedProfile.concreteExample ?? fallbackProfile.concreteExample,
		coreUseCases: storedProfile.coreUseCases,
		glossary: storedProfile.glossary ?? fallbackProfile.glossary,
		howItWorks: storedProfile.howItWorks ?? fallbackProfile.howItWorks,
		inputsAndOutputs:
			storedProfile.inputsAndOutputs ?? fallbackProfile.inputsAndOutputs,
		plainSummary: storedProfile.plainSummary ?? fallbackProfile.plainSummary,
		productForm: storedProfile.productForm ?? fallbackProfile.productForm,
		purpose: storedProfile.purpose,
		targetUsers: storedProfile.targetUsers,
	};
};

export const getPersonalPlaybook = (project: TrendProject): string =>
	project.analysis.businessInsight.personalPlaybook ??
	project.analysis.businessInsight.opportunity;

export const getFirstCustomerPlan = (project: TrendProject): string =>
	project.analysis.businessInsight.firstCustomerPlan ??
	project.analysis.businessInsight.firstStep;
