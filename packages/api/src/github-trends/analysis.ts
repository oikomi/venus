import type {
	GrowthMode,
	ProjectCategory,
	RiskLevel,
	StoredBusinessInsight,
	StoredProjectAnalysis,
	StoredProjectProfile,
} from "@venus/db/schema/trends";

import type { GitHubRepository } from "./github";

const DAY_IN_MS = 86_400_000;
const HOUR_IN_MS = 3_600_000;
const ESTIMATE_CONFIDENCE = 0.62;
const MAX_SCORE = 100;

const CATEGORY_RULES: Array<{
	category: ProjectCategory;
	keywords: string[];
}> = [
	{
		category: "ai",
		keywords: [
			"ai",
			"agent",
			"llm",
			"machine-learning",
			"deep-learning",
			"rag",
			"inference",
			"intelligence",
			"model",
		],
	},
	{
		category: "developer-tools",
		keywords: [
			"developer-tools",
			"cli",
			"compiler",
			"ide",
			"sdk",
			"testing",
			"code-generation",
		],
	},
	{
		category: "infrastructure",
		keywords: [
			"cloud",
			"devops",
			"docker",
			"kubernetes",
			"database",
			"observability",
			"infrastructure",
		],
	},
	{
		category: "security",
		keywords: ["security", "privacy", "vulnerability", "authentication"],
	},
	{
		category: "data",
		keywords: ["data", "analytics", "etl", "warehouse", "vector-database"],
	},
	{
		category: "web",
		keywords: [
			"web",
			"frontend",
			"react",
			"nextjs",
			"vue",
			"svelte",
			"browser",
		],
	},
	{
		category: "mobile",
		keywords: ["mobile", "android", "ios", "react-native", "flutter"],
	},
];

const PROJECT_CATEGORY_CONTEXT: Record<
	ProjectCategory,
	{
		categoryPurpose: string;
		coreUseCases: [string, string];
		example: string;
		input: string;
		output: string;
		processing: string;
		targetUsers: string;
	}
> = {
	ai: {
		categoryPurpose: "用于构建、运行或集成 AI 模型与智能代理能力",
		coreUseCases: [
			"验证模型、智能代理或自动化工作流在具体任务中的效果",
			"把 AI 能力接入文档、客服、销售、研发或内容流程",
		],
		example:
			"把一组测试文档和一个明确任务交给项目公开入口，观察它调用模型或工具的过程，并检查最终回复或执行结果",
		input: "任务指令、业务文档、模型凭据或已连接工具",
		output: "模型回复、工具执行结果或可复用的自动化工作流",
		processing: "由公开的模型、智能体或工作流组件读取上下文并执行任务",
		targetUsers:
			"AI 应用开发者、自动化团队，以及希望把重复工作交给智能工具的小型组织",
	},
	data: {
		categoryPurpose: "用于采集、处理、分析或管理数据",
		coreUseCases: [
			"搭建可重复的数据处理、检索或分析流程",
			"把分散数据整理成可查询、可监控或可决策的结果",
		],
		example:
			"导入一份脱敏数据或连接测试数据源，运行仓库提供的处理流程，再核对生成的数据集、查询结果或分析指标",
		input: "文件、数据库记录、事件流或查询条件",
		output: "清洗后的数据、查询结果、索引、指标或可视化结果",
		processing: "按项目公开的数据管道、索引或分析逻辑处理输入",
		targetUsers: "数据开发者、分析人员，以及缺少专职数据团队的小型组织",
	},
	"developer-tools": {
		categoryPurpose: "用于改善软件开发、测试、构建或自动化流程",
		coreUseCases: [
			"集成到日常编码、测试、构建或发布流程",
			"把重复的工程操作沉淀成团队可复用的工具链",
		],
		example:
			"在一个测试仓库中提供源码和配置，运行项目的命令或插件，再检查生成代码、测试结果、构建产物或诊断报告",
		input: "源码、项目配置、命令参数或开发环境信息",
		output: "生成或修改的代码、测试结果、构建产物或诊断信息",
		processing: "由命令、插件、编译器或自动化规则分析并处理工程内容",
		targetUsers: "独立开发者、软件团队和负责提升研发效率的平台工程人员",
	},
	infrastructure: {
		categoryPurpose: "用于部署、运行或管理软件基础设施",
		coreUseCases: [
			"搭建可重复的部署、运维、监控或资源管理流程",
			"替代部分手工基础设施操作并形成标准化运行环境",
		],
		example:
			"在隔离环境中提交一份部署配置，启动仓库提供的服务或控制组件，再检查资源状态、日志、监控指标和恢复步骤",
		input: "部署配置、资源定义、运行状态或服务凭据",
		output: "运行中的服务、资源变更、日志、监控指标或告警",
		processing: "由控制组件创建、编排、监控或维护基础设施资源",
		targetUsers: "运维与平台团队，以及没有专职基础设施工程师的小型公司",
	},
	mobile: {
		categoryPurpose: "用于构建、扩展或交付移动端产品",
		coreUseCases: [
			"快速验证移动应用、交互或设备能力",
			"复用现有能力完成移动端原型、定制和上线",
		],
		example:
			"用测试内容和一项设备功能配置出最小应用，在模拟器或测试设备中运行，再检查交互、数据保存和可构建产物",
		input: "页面内容、交互规则、业务数据和设备能力配置",
		output: "可运行的移动应用、界面组件或可发布构建产物",
		processing: "通过项目提供的框架、组件或构建流程生成并运行移动端体验",
		targetUsers: "移动开发者、产品团队和需要快速交付 App 的小型机构",
	},
	other: {
		categoryPurpose: "面向仓库公开描述所列场景提供开源能力",
		coreUseCases: [
			"验证仓库公开说明的核心功能是否解决真实问题",
			"围绕其接口、内容或工作流进行集成与二次交付",
		],
		example:
			"根据仓库 README 选择一个最小示例，提供它要求的文件、参数或内容，运行完整流程并核对最终产物",
		input: "README 所列的文件、参数、内容或外部连接",
		output: "仓库示例展示的处理结果或可检查产物",
		processing: "按照仓库公开接口和示例完成处理",
		targetUsers: "与仓库公开使用场景相匹配的开发者、创作者或专业用户",
	},
	security: {
		categoryPurpose: "用于发现、降低或管理软件与数据安全风险",
		coreUseCases: [
			"把安全检查、风险发现或防护步骤接入现有流程",
			"形成可重复的安全评估、修复建议或合规记录",
		],
		example:
			"对一个明确授权的测试目标提供配置或日志，运行仓库的检查规则，再人工复核发现项、证据和修复建议",
		input: "已授权目标、代码、配置、日志或检查策略",
		output: "发现项、证据、风险说明、修复建议或防护结果",
		processing: "由项目公开的扫描、检测或防护规则分析目标",
		targetUsers: "安全工程师、软件团队和缺少专职安全人员的小型组织",
	},
	web: {
		categoryPurpose: "用于构建、扩展或交付 Web 产品",
		coreUseCases: [
			"快速验证网站、后台系统或在线服务的产品原型",
			"复用现有组件与能力完成行业化定制和上线",
		],
		example:
			"用一组测试内容和业务规则配置出最小页面或服务，在浏览器中走通关键操作，再检查数据、响应和部署产物",
		input: "页面内容、用户操作、业务数据和应用配置",
		output: "可访问的网页、接口响应、管理界面或可部署构建产物",
		processing: "通过项目提供的框架、组件或服务处理请求并渲染结果",
		targetUsers: "Web 开发者、产品团队和需要快速上线数字服务的小型机构",
	},
};

const BEGINNER_CATEGORY_CONTEXT: Record<
	ProjectCategory,
	{
		analogy: string;
		beginnerExample: (projectName: string) => string;
		beginnerFit: string;
		beginnerSteps: (projectName: string) => [string, string, string];
		glossary: Array<{ meaning: string; term: string }>;
		plainSummary: (projectName: string) => string;
	}
> = {
	ai: {
		analogy:
			"你可以把它理解成一名按说明书办事的数字助理：它能读材料、调用工具并交出结果，但仍需要人告诉它规则并检查答案。",
		beginnerExample: (projectName) =>
			`例如，一家三人工作室把常见客户问题和回复标准交给 ${projectName}，从它公开提供的聊天或网页入口测试提问，最后检查它生成的回复是否符合店里的真实规则。`,
		beginnerFit:
			"普通人通常能使用安装后的聊天或网页入口，但首次安装、连接模型和设置权限多半需要会用电脑命令或服务器的人协助。",
		beginnerSteps: (projectName) => [
			`先看 ${projectName} 的公开演示，确认它处理的任务与你每天重复做的工作相同`,
			"使用官方体验入口；如果没有体验入口，请一名技术伙伴只安装最小示例",
			"拿一份不含隐私的真实材料测试，并逐项核对结果是否可用",
		],
		glossary: [
			{
				meaning: "能根据目标读取资料、选择工具并分步骤完成任务的软件助手。",
				term: "智能代理",
			},
			{
				meaning: "让软件调用文字生成、理解或推理能力时使用的一把数字钥匙。",
				term: "模型密钥",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 帮人把一类需要反复阅读、判断或操作的工作交给数字助手处理，并留下可以人工检查的结果。`,
	},
	data: {
		analogy:
			"你可以把它理解成一间自动整理资料的档案室：原始文件送进去后会被分类并变得容易查找，但分类规则仍要由人确定。",
		beginnerExample: (projectName) =>
			`例如，一位网店经营者把脱敏后的订单表交给技术伙伴接入 ${projectName}，再从项目提供的查询入口查看商品和退货情况，最后得到可以核对的整理结果。`,
		beginnerFit:
			"普通人可以查看整理后的结果，但连接文件、数据库和设置处理规则通常需要数据人员或开发者先完成。",
		beginnerSteps: (projectName) => [
			`先确认 ${projectName} 支持你已有的文件或数据来源`,
			"用官方示例数据跑通一次，复杂安装交给懂数据工具的人",
			"换成一小份脱敏数据，并核对总数、字段和查询结果",
		],
		glossary: [
			{
				meaning: "软件读取资料的原始位置，例如表格、业务系统或数据库。",
				term: "数据源",
			},
			{
				meaning: "把杂乱资料按统一规则整理、转换并送到下一处的一组步骤。",
				term: "数据管道",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 帮人收集、整理或查询分散的数据，把原始资料变成更容易检查和使用的结果。`,
	},
	"developer-tools": {
		analogy:
			"你可以把它理解成程序员工作台上的专用电动工具：能把一项重复操作做得更快，但不会编程的人通常无法独立使用。",
		beginnerExample: (projectName) =>
			`例如，一名独立开发者把测试项目交给 ${projectName} 处理，从编辑器或命令入口启动任务，最后检查生成的代码、测试报告或错误提示。`,
		beginnerFit:
			"这类项目主要给开发者使用。普通人可以购买基于它做出的服务，但要亲自安装和操作，通常需要会编程或找技术伙伴。",
		beginnerSteps: (projectName) => [
			`先确认 ${projectName} 解决的是你本人还是技术伙伴正在遇到的开发问题`,
			"请开发者用官方示例项目跑通一次，不要一开始接入正式产品",
			"选一个可撤销的小任务试用，并对比处理前后的代码或报告",
		],
		glossary: [
			{
				meaning: "程序员输入简短文字指令来启动软件的操作窗口。",
				term: "命令行",
			},
			{
				meaning: "帮助开发者把某项能力接进自己软件的一套工具和说明。",
				term: "开发工具包",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 帮程序员完成一类重复的编码、测试或发布工作，最后交出代码、报告或可运行的软件。`,
	},
	infrastructure: {
		analogy:
			"你可以把它理解成网站背后的物业管理系统：负责开机、巡检和处理异常，但通常由专业人员操作，访客不会直接接触它。",
		beginnerExample: (projectName) =>
			`例如，一家小公司的技术人员用 ${projectName} 管理测试服务，从管理入口提交运行设置，最后检查服务是否启动、日志是否正常以及出现故障时能否恢复。`,
		beginnerFit:
			"普通人不适合独立操作。首次部署和长期维护通常需要熟悉服务器的技术人员；业务人员只会看到它支撑起来的网站或内部系统。",
		beginnerSteps: (projectName) => [
			`先让技术伙伴说明 ${projectName} 能替代哪项现有运维工作`,
			"只在测试环境运行官方最小示例，并记录安装和维护时间",
			"模拟一次常见故障，确认能查看状态、日志并恢复服务",
		],
		glossary: [
			{
				meaning: "把软件安装到一台能持续运行的电脑上，并让用户可以访问。",
				term: "部署",
			},
			{
				meaning: "软件运行时留下的过程记录，用来查找问题原因。",
				term: "日志",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 帮技术人员安装、运行或照看网站背后的服务，减少重复操作并留下可检查的运行记录。`,
	},
	mobile: {
		analogy:
			"你可以把它理解成一套做手机应用的半成品工具箱：常用零件已经准备好，但仍需要有人把它们组装成真正可用的产品。",
		beginnerExample: (projectName) =>
			`例如，一位健身教练把课程页面和预约规则写成需求，请开发者用 ${projectName} 组装测试应用，再在手机上检查预约、保存和提醒是否符合业务。`,
		beginnerFit:
			"普通人可以提出内容和流程并参与验收，但要把它做成可安装的手机应用，通常仍需要移动端开发者。",
		beginnerSteps: (projectName) => [
			`先查看 ${projectName} 的示例应用，确认它能做出你需要的关键页面`,
			"把最重要的一条用户流程画出来，请开发者只做这个最小版本",
			"在一台真实手机上完整操作一次，并记录无法完成的步骤",
		],
		glossary: [
			{
				meaning: "在电脑里模拟一部手机，用来提前检查应用。",
				term: "模拟器",
			},
			{
				meaning: "可以安装到手机或提交应用商店的软件文件。",
				term: "构建产物",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 提供制作手机应用所需的现成能力，让开发者更快交出可以安装和测试的应用。`,
	},
	other: {
		analogy:
			"你可以把它理解成一件附带说明书的专业工具：先要确认它究竟解决哪类问题，再决定自己能用还是需要专业人员帮忙。",
		beginnerExample: (projectName) =>
			`例如，先从 ${projectName} 的公开说明中挑一个最小例子，按要求准备测试材料并请合适的人运行，最后核对它是否真的产生说明中承诺的结果。`,
		beginnerFit:
			"公开信息不足以判断普通人能否独立使用。先看官方演示和安装要求；只要出现编程、服务器或密钥配置，就应找技术伙伴。",
		beginnerSteps: (projectName) => [
			`先用一句话写下你希望 ${projectName} 帮你完成的具体事情`,
			"查看官方最小示例，确认它的输入和结果与你的需求一致",
			"使用无隐私的测试材料跑一次，并保留结果作为是否继续的依据",
		],
		glossary: [
			{
				meaning: "项目作者用来介绍用途、安装方法和示例的说明文档。",
				term: "项目说明",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 提供一套可以自行安装和修改的公开工具，具体用途需要结合项目说明和示例确认。`,
	},
	security: {
		analogy:
			"你可以把它理解成软件的体检工具：它能指出值得复查的异常，但最终是否有问题以及怎样修复，仍要由懂安全的人判断。",
		beginnerExample: (projectName) =>
			`例如，一家小网站在书面授权后，把测试代码或日志交给安全人员用 ${projectName} 检查，最后收到包含问题位置、证据和修改建议的报告。`,
		beginnerFit:
			"普通人可以阅读最终报告，但扫描范围、结果判断和修复工作需要安全或开发经验；没有明确授权时不能拿它检查别人的系统。",
		beginnerSteps: (projectName) => [
			"先确认你对要检查的代码或系统拥有明确授权",
			`让安全人员用 ${projectName} 检查一个测试目标并解释结果`,
			"只挑一个确认过的问题修复，再次检查它是否消失",
		],
		glossary: [
			{
				meaning: "软件中可能被他人利用、造成数据或系统风险的缺陷。",
				term: "漏洞",
			},
			{
				meaning: "用工具按规则检查代码、配置或运行中的系统。",
				term: "扫描",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 帮技术人员检查软件或数据中的安全问题，并给出可以复核的线索、证据或修复建议。`,
	},
	web: {
		analogy:
			"你可以把它理解成一套搭网站的预制材料：页面和常用功能更快成形，但业务规则、内容和上线维护仍需要人完成。",
		beginnerExample: (projectName) =>
			`例如，一家社区门店把预约流程和服务内容交给开发者，用 ${projectName} 做出测试网页，再由店员在浏览器里完成一次预约并核对后台记录。`,
		beginnerFit:
			"普通人可以负责内容、业务流程和验收；要修改代码、连接数据并正式上线，通常需要网页开发者协助。",
		beginnerSteps: (projectName) => [
			`先打开 ${projectName} 的公开示例，确认它包含你需要的页面或功能`,
			"只整理一条最重要的用户流程，请开发者做成可点击的最小版本",
			"让一位真实用户在浏览器中完成任务，并检查后台是否留下正确结果",
		],
		glossary: [
			{
				meaning: "用户在浏览器里看到并操作的页面部分。",
				term: "前端",
			},
			{
				meaning: "网页背后保存数据、执行规则并返回结果的部分。",
				term: "后端",
			},
		],
		plainSummary: (projectName) =>
			`${projectName} 提供制作网页或在线服务的现成能力，让开发者更快交出可以访问和操作的产品。`,
	},
};

const PRODUCT_FORM_SIGNALS: Array<{ label: string; pattern: RegExp }> = [
	{ label: "命令行工具", pattern: /\b(cli|command[- ]line)\b/i },
	{ label: "SDK", pattern: /\bsdk\b/i },
	{ label: "代码库或框架", pattern: /\b(library|framework)\b/i },
	{ label: "Web 应用或控制台", pattern: /\b(web app|dashboard|web ui)\b/i },
	{ label: "桌面应用", pattern: /\b(desktop app|macos app|windows app)\b/i },
	{ label: "API 服务", pattern: /\b(api server|http api|rest api)\b/i },
	{ label: "模型或模型权重", pattern: /\b(model weights|checkpoint)\b/i },
	{ label: "数据集", pattern: /\bdataset\b/i },
];

export interface PreviousSnapshot {
	capturedAt: Date;
	stars: number;
}

export interface EvaluatedRepository extends GitHubRepository {
	activityScore: number;
	category: ProjectCategory;
	communityScore: number;
	dailyGrowth: number;
	freshnessScore: number;
	growthMode: GrowthMode;
	growthPercent: number;
	isNewEntry: boolean;
	observedHours: number | null;
	previousStars: number | null;
	rankingScore: number;
}

const clampScore = (score: number): number =>
	Math.min(MAX_SCORE, Math.max(0, Math.round(score)));

const getAgeInDays = (date: Date, now: Date): number =>
	Math.max(1, (now.getTime() - date.getTime()) / DAY_IN_MS);

const includesKeyword = (value: string, keyword: string): boolean =>
	value.includes(keyword);

export const categorizeRepository = (
	repository: GitHubRepository
): ProjectCategory => {
	const searchableText = [
		repository.name,
		repository.description ?? "",
		repository.language ?? "",
		...repository.topics,
	]
		.join(" ")
		.toLowerCase();

	for (const rule of CATEGORY_RULES) {
		if (
			rule.keywords.some((keyword) => includesKeyword(searchableText, keyword))
		) {
			return rule.category;
		}
	}

	return "other";
};

const getFreshnessScore = (repository: GitHubRepository, now: Date): number => {
	const ageInDays = getAgeInDays(repository.createdAt, now);
	return clampScore(104 - Math.log2(ageInDays + 1) * 11);
};

const getActivityScore = (repository: GitHubRepository, now: Date): number => {
	const daysSincePush = Math.max(
		0,
		(now.getTime() - repository.pushedAt.getTime()) / DAY_IN_MS
	);
	return clampScore(100 - daysSincePush * 4);
};

const getCommunityScore = (repository: GitHubRepository): number => {
	const starSignal = (Math.log10(repository.stars + 1) / 6) * 78;
	const forkRatio = repository.forks / Math.max(repository.stars, 1);
	const forkSignal = Math.min(22, forkRatio * 220);
	return clampScore(starSignal + forkSignal);
};

export const evaluateRepository = ({
	now,
	previousSnapshot,
	previousTopProjects,
	repository,
}: {
	now: Date;
	previousSnapshot: PreviousSnapshot | undefined;
	previousTopProjects: Set<string>;
	repository: GitHubRepository;
}): EvaluatedRepository => {
	const ageInDays = getAgeInDays(repository.createdAt, now);
	const activityScore = getActivityScore(repository, now);
	const previousStars = previousSnapshot ? previousSnapshot.stars : null;
	const observedHours = previousSnapshot
		? Math.max(
				1,
				(now.getTime() - previousSnapshot.capturedAt.getTime()) / HOUR_IN_MS
			)
		: null;
	const measuredGrowth = previousSnapshot
		? Math.max(
				0,
				((repository.stars - previousSnapshot.stars) * 24) /
					Math.max(observedHours ?? 24, 1)
			)
		: null;
	const estimatedGrowth = repository.stars / ageInDays;
	const dailyGrowthValue = measuredGrowth ?? estimatedGrowth;
	const growthMode: GrowthMode = previousSnapshot ? "measured" : "estimated";
	const confidence = growthMode === "measured" ? 1 : ESTIMATE_CONFIDENCE;
	const activityMultiplier = 0.72 + (activityScore / MAX_SCORE) * 0.28;
	const rankingScore = dailyGrowthValue * confidence * activityMultiplier;
	const comparisonStars =
		previousStars === null ? Math.max(1, repository.stars) : previousStars;

	return {
		...repository,
		activityScore,
		category: categorizeRepository(repository),
		communityScore: getCommunityScore(repository),
		dailyGrowth: Math.round(dailyGrowthValue),
		freshnessScore: getFreshnessScore(repository, now),
		growthMode,
		growthPercent:
			Math.round((dailyGrowthValue / Math.max(comparisonStars, 1)) * 10_000) /
			100,
		isNewEntry:
			previousTopProjects.size > 0 &&
			!previousTopProjects.has(repository.fullName),
		observedHours,
		previousStars,
		rankingScore,
	};
};

const getRiskAssessment = (
	repository: EvaluatedRepository,
	now: Date
): { level: RiskLevel; risks: string[] } => {
	const risks: string[] = [];
	const ageInDays = getAgeInDays(repository.createdAt, now);

	if (repository.growthMode === "estimated") {
		risks.push("尚无连续日快照，当前增量为基于项目年龄的首日估算");
	}
	if (!repository.license) {
		risks.push("仓库未声明标准开源许可证，商用前需核对授权边界");
	}
	if (ageInDays < 7) {
		risks.push("项目发布不足一周，热度持续性和维护节奏仍需观察");
	}
	if (repository.openIssues > Math.max(50, repository.stars * 0.08)) {
		risks.push("开放 issue 相对较多，需进一步判断是高参与度还是维护压力");
	}

	if (risks.length === 0) {
		risks.push("暂未发现明显结构性风险，仍建议结合提交质量与维护者背景复核");
	}

	let level: RiskLevel = "low";
	if (risks.length >= 3) {
		level = "high";
	} else if (risks.length >= 2 || repository.growthMode === "estimated") {
		level = "medium";
	}

	return { level, risks };
};

const getTrackingSignal = (repository: EvaluatedRepository): string => {
	if (repository.growthMode === "estimated") {
		return "当前为首日基线估算，下一期连续快照将用于校准真实增量";
	}
	if (repository.isNewEntry) {
		return "本期首次进入 Top 20，短期动量明显抬升";
	}
	return "已在追踪池中形成连续信号，可与历史快照直接比较";
};

const getRuleProductForm = (repository: EvaluatedRepository): string => {
	const searchableText = [
		repository.description ?? "",
		repository.readmeExcerpt ?? "",
		...repository.topics,
	].join(" ");
	const matchedForms: string[] = [];
	for (const signal of PRODUCT_FORM_SIGNALS) {
		if (signal.pattern.test(searchableText)) {
			matchedForms.push(signal.label);
		}
		if (matchedForms.length === 2) {
			break;
		}
	}

	const formDescription =
		matchedForms.length > 0 ? matchedForms.join("和") : "源码仓库与配套示例";
	const normalizedText = searchableText.toLowerCase();
	let runtimeDescription = "运行位置需以 README 为准";
	if (
		normalizedText.includes("self-host") ||
		normalizedText.includes("self host")
	) {
		runtimeDescription = "公开说明包含自托管方式";
	} else if (
		normalizedText.includes("on your device") ||
		normalizedText.includes("runs locally")
	) {
		runtimeDescription = "公开说明显示它运行在用户本地设备";
	} else if (normalizedText.includes("cloud")) {
		runtimeDescription = "公开说明包含云端部署或云服务连接";
	}

	return `${repository.name} 主要以${formDescription}提供，仓库以 ${repository.language ?? "未标明语言"} 为主要技术栈；${runtimeDescription}。`;
};

const getProjectProfile = (
	repository: EvaluatedRepository
): StoredProjectProfile => {
	const context = PROJECT_CATEGORY_CONTEXT[repository.category];
	const beginnerContext = BEGINNER_CATEGORY_CONTEXT[repository.category];
	const description = repository.description?.trim();
	const topics = repository.topics.slice(0, 4);
	let publicEvidence =
		"仓库暂未提供足够的公开功能描述，具体能力仍需阅读 README 与示例复核。";
	if (description) {
		publicEvidence = `仓库自述为“${description}”。`;
	} else if (topics.length > 0) {
		publicEvidence = `仓库公开主题包括 ${topics.join("、")}。`;
	}
	const technicalUseCase = repository.language
		? `使用 ${repository.language} 技术栈评估、集成或扩展 ${repository.name}`
		: `通过仓库示例评估、集成或扩展 ${repository.name}`;

	return {
		analogy: beginnerContext.analogy,
		beginnerExample: beginnerContext.beginnerExample(repository.name),
		beginnerFit: beginnerContext.beginnerFit,
		beginnerSteps: beginnerContext.beginnerSteps(repository.name),
		concreteExample: `以 ${repository.name} 做最小验证：${context.example}。这个例子只使用仓库公开能力，不代表生产环境效果。`,
		coreUseCases: [
			context.coreUseCases[0],
			context.coreUseCases[1],
			technicalUseCase,
		],
		glossary: beginnerContext.glossary,
		howItWorks: [
			`按照 ${repository.name} README 准备运行环境、依赖和必要凭据`,
			`通过仓库公开的入口提供${context.input}`,
			`${repository.name} ${context.processing}`,
			`检查${context.output}，并用仓库示例核对结果和能力边界`,
		],
		inputsAndOutputs: `输入是${context.input}；处理是${context.processing}；输出是${context.output}。`,
		plainSummary: beginnerContext.plainSummary(repository.name),
		productForm: getRuleProductForm(repository),
		purpose: `${repository.fullName} 是一个${context.categoryPurpose}的项目。${publicEvidence}`,
		targetUsers: context.targetUsers,
	};
};

const getBusinessInsight = (
	repository: EvaluatedRepository
): StoredBusinessInsight => {
	const capability = (
		repository.description?.trim() ||
		repository.topics.slice(0, 3).join(" / ") ||
		`${repository.name} 的公开功能`
	).slice(0, 180);
	const licenseBarrier = repository.license
		? `需先掌握 ${repository.language ?? "项目主要"} 技术栈，并按 ${repository.license} 许可证确认可商用范围。`
		: "仓库未声明标准许可证，任何收费服务前都应先确认授权，并避免直接售卖项目代码。";

	if (repository.category === "ai") {
		return {
			barrier: licenseBarrier,
			firstCustomerPlan: `先选自己熟悉的行业，用 ${repository.name} 演示“${capability}”如何解决一个具体任务，再联系 10 家小团队，优先出售一次性试点而不是先开发完整产品。`,
			firstStep: `在 7 天内用 ${repository.name} 的“${capability}”能力完成一个真实任务样例，记录人工处理与使用项目后的时间、质量和限制，再访谈 3 位目标用户。`,
			monetizationPaths: [
				`围绕“${capability}”提供 ${repository.name} 部署、配置和数据接入服务`,
				`制作基于 ${repository.name} 的垂直工作流模板、中文教程或小班培训`,
				`围绕 ${repository.name} 的持续运维、流程更新和效果复盘收取服务费`,
			],
			opportunity: `不训练模型，也不倒卖源码；把 ${repository.name} 的能力配置成某个细分岗位能直接使用的工作流，以实施和持续服务收费。`,
			personalPlaybook: `个人先把 ${repository.name} 的“${capability}”能力落到一个自己熟悉的细分岗位，做出可演示结果，再把“配置 + 流程接入 + 培训 + 维护”打包成明确报价。`,
			targetCustomer:
				"缺少 AI 工程人员，但有重复文档、客服、销售或内容流程的小微团队",
		};
	}

	if (repository.category === "developer-tools") {
		return {
			barrier: licenseBarrier,
			firstCustomerPlan: `公开一份利用 ${repository.name} 实现“${capability}”前后的效率对比，定向联系 10 个技术负责人或外包团队，先卖一次安装与流程改造服务。`,
			firstStep: `用 ${repository.name} 解决一个真实开发任务，记录配置过程、节省时间与踩坑清单，再向 5 个小团队测试付费实施意愿。`,
			monetizationPaths: [
				`为小团队提供 ${repository.name} 安装、迁移、规则配置和维护服务`,
				`出售经过验证的 ${repository.name} 模板、插件、脚手架或团队规范包`,
				`制作围绕 ${repository.name} 的企业内训和中文实战课程`,
			],
			opportunity: `利用 ${repository.name} 帮客户减少接入和学习成本，收入来自选型、配置、迁移与培训，而不是复制售卖工具。`,
			personalPlaybook: `个人先用熟 ${repository.name} 的“${capability}”能力并沉淀可复用配置，再以“效率诊断 + 工具接入 + 团队培训”的小型顾问服务向开发团队收费。`,
			targetCustomer: "没有专职平台工程师的创业团队、外包团队和独立开发者",
		};
	}

	if (
		repository.category === "infrastructure" ||
		repository.category === "data"
	) {
		return {
			barrier: `${licenseBarrier} 还需要具备备份、监控和故障处理能力，不能只会安装。`,
			firstCustomerPlan: `先为一个熟人团队或自己的项目搭建 ${repository.name} 演示环境，验证“${capability}”并形成部署、备份和恢复证据，再向 10 家没有专职运维的小公司报价。`,
			firstStep: `在 7 天内搭建可重复的 ${repository.name} 演示环境，列出部署、备份和恢复清单，并用一次性实施报价验证需求。`,
			monetizationPaths: [
				`提供 ${repository.name} 的托管部署、迁移、监控和定期备份服务`,
				`出售围绕 ${repository.name} 的行业数据流程或自动化运维模板`,
				`按月提供 ${repository.name} 的容量、成本和稳定性巡检`,
			],
			opportunity: `把 ${repository.name} 变成客户无需自己维护的轻量托管方案，客户为稳定运行、迁移和故障处理付费。`,
			personalPlaybook: `个人可以把 ${repository.name} 的“${capability}”能力做成小型托管服务：先收一次性部署费，再按月收备份、监控、升级和故障响应服务费。`,
			targetCustomer: "需要自托管能力但没有专职运维或数据工程师的小企业",
		};
	}

	if (repository.category === "web" || repository.category === "mobile") {
		return {
			barrier: licenseBarrier,
			firstCustomerPlan: `选一个本地行业，用 ${repository.name} 围绕“${capability}”做出可点击样例和固定报价，逐一联系 10 家商户或创作者，先争取一个小额定制项目。`,
			firstStep: `在 7 天内基于 ${repository.name} 完成一个垂直行业样例，带着固定范围和报价询问 5 家商户是否愿意购买定制与维护。`,
			monetizationPaths: [
				`用 ${repository.name} 制作行业模板并收取定制、上线和维护费用`,
				`围绕 ${repository.name} 的插件、主题或内容组件销售数字产品`,
				`基于 ${repository.name} 为存量产品提供迁移、性能和无障碍改造`,
			],
			opportunity: `把 ${repository.name} 的开源能力做成特定行业的可演示成品，收入来自定制交付、上线和长期维护。`,
			personalPlaybook: `个人先把 ${repository.name} 的“${capability}”能力做成面向单一行业的成品样例，再用固定范围报价销售“模板 + 定制 + 上线 + 月度维护”。`,
			targetCustomer: "重视上线速度和固定预算的本地商户、内容创作者与小型机构",
		};
	}

	if (repository.category === "security") {
		return {
			barrier: `${licenseBarrier} 安全服务还需要明确授权范围、保护客户数据，并避免把自动扫描结果当作最终结论。`,
			firstCustomerPlan: `先用 ${repository.name} 的“${capability}”能力为自己的公开测试项目制作一份脱敏示例报告，再联系 10 家没有专职安全人员的小团队。`,
			firstStep: `在 7 天内完成一次合法授权的 ${repository.name} 测试，整理检查项、误报和修复建议，验证客户是否愿意为可读报告与复查付费。`,
			monetizationPaths: [
				`提供 ${repository.name} 的合规部署、配置和基础安全检查`,
				`把 ${repository.name} 的结果整理成管理者可读的风险与修复报告`,
				"按月提供复查、规则更新和安全流程培训",
			],
			opportunity: `利用 ${repository.name} 降低基础安全检查成本，再以报告解读、修复协助和持续复查收费。`,
			personalPlaybook: `个人可以用 ${repository.name} 的“${capability}”能力交付限定范围的“检查 + 报告 + 修复陪跑”，但必须取得客户书面授权。`,
			targetCustomer:
				"没有专职安全团队、但需要基础检查和整改建议的小型软件公司",
		};
	}

	return {
		barrier: licenseBarrier,
		firstCustomerPlan: `先发布一个使用 ${repository.name} 验证“${capability}”的中文案例，再从相关社区和熟人网络找到 10 位目标用户，优先销售小额咨询或代配置服务。`,
		firstStep: `在 7 天内做一份 ${repository.name} 中文案例或可运行演示，收集 10 个目标用户的反馈，再决定是否投入产品化。`,
		monetizationPaths: [
			`提供 ${repository.name} 的中文信息整理、选型咨询和上手陪跑`,
			`围绕 ${repository.name} 的真实使用场景制作教程、案例库或会员内容`,
			`为明确需求的客户提供 ${repository.name} 定制集成服务`,
		],
		opportunity: `当前只能确认 ${repository.name} 的关注度，个人应先从内容、咨询或小额服务验证，不适合直接重投入。`,
		personalPlaybook: `个人先成为 ${repository.name} “${capability}”能力的中文实践者，靠案例内容建立信任，再从咨询、代配置或定制集成中验证第一笔收入。`,
		targetCustomer:
			"已经关注该方向但缺少中文资料、选型经验或实施能力的个人与小团队",
	};
};

export const buildProjectAnalysis = ({
	maxRankingScore,
	now,
	rank,
	repository,
}: {
	maxRankingScore: number;
	now: Date;
	rank: number;
	repository: EvaluatedRepository;
}): StoredProjectAnalysis => {
	const momentumScore = clampScore(
		(repository.rankingScore / Math.max(maxRankingScore, 1)) * MAX_SCORE
	);
	const projectProfile = getProjectProfile(repository);
	const riskAssessment = getRiskAssessment(repository, now);
	const growthEvidence =
		repository.growthMode === "measured"
			? `约 ${Math.round(repository.observedHours ?? 24)} 小时内折算新增 ${repository.dailyGrowth} stars`
			: `累计 ${repository.stars} stars，按项目年龄估算日增 ${repository.dailyGrowth}`;
	const topicSummary = repository.topics.slice(0, 3).join("、");
	const technicalPosition = topicSummary
		? `核心主题集中在 ${topicSummary}`
		: `以 ${repository.language ?? "多语言"} 为主要技术栈`;
	const recommendation =
		momentumScore >= 75 && riskAssessment.level !== "high"
			? "建议进入重点观察清单，连续跟踪 3-7 天的 star 增量、发布节奏与维护者响应。"
			: "建议保持观察，待连续快照和社区活跃信号进一步稳定后再提高优先级。";

	return {
		businessInsight: getBusinessInsight(repository),
		overview: `${repository.fullName} 位列本期第 ${rank}，${growthEvidence}。`,
		projectProfile,
		recommendation,
		riskLevel: riskAssessment.level,
		risks: riskAssessment.risks,
		scores: {
			activity: repository.activityScore,
			community: repository.communityScore,
			freshness: repository.freshnessScore,
			momentum: momentumScore,
		},
		source: "rules",
		strengths: [
			`增长信号：${growthEvidence}`,
			`维护活跃度 ${repository.activityScore}/100，最近一次推送距采集时间较近`,
			`社区基础 ${repository.communityScore}/100，当前已有 ${repository.forks} forks`,
		],
		whyTrending: [
			technicalPosition,
			`日增长占当前 star 规模约 ${repository.growthPercent.toFixed(2)}%`,
			getTrackingSignal(repository),
		],
	};
};
