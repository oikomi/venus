import { getTrendPageData } from "@venus/api/github-trends/service";

import { TrendDashboard } from "@/components/trends/trend-dashboard";

export const dynamic = "force-dynamic";

interface HomePageProps {
	searchParams: Promise<{ date?: string | string[] }>;
}

const REPORT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export default async function HomePage({ searchParams }: HomePageProps) {
	const params = await searchParams;
	const dateParam = Array.isArray(params.date) ? params.date[0] : params.date;
	const requestedDate =
		dateParam && REPORT_DATE_PATTERN.test(dateParam) ? dateParam : undefined;
	const pageData = await getTrendPageData(requestedDate);

	return <TrendDashboard data={pageData} />;
}
