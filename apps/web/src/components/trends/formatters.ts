import type { ProjectCategory } from "@venus/db/schema/trends";

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
	ai: "AI / 智能",
	data: "数据",
	"developer-tools": "开发工具",
	infrastructure: "基础设施",
	mobile: "移动端",
	other: "其他",
	security: "安全",
	web: "Web",
};

const compactNumberFormatter = new Intl.NumberFormat("zh-CN", {
	compactDisplay: "short",
	maximumFractionDigits: 1,
	notation: "compact",
});

const fullNumberFormatter = new Intl.NumberFormat("zh-CN");

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
	day: "2-digit",
	month: "short",
	timeZone: "Asia/Shanghai",
	weekday: "short",
	year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", {
	day: "2-digit",
	hour: "2-digit",
	hour12: false,
	minute: "2-digit",
	month: "2-digit",
	timeZone: "Asia/Shanghai",
});

export const formatCompactNumber = (value: number): string =>
	compactNumberFormatter.format(value);

export const formatFullNumber = (value: number): string =>
	fullNumberFormatter.format(value);

export const formatReportDate = (date: string): string =>
	dateFormatter.format(new Date(`${date}T00:00:00+08:00`));

export const formatDateTime = (date: string): string =>
	dateTimeFormatter.format(new Date(date));
