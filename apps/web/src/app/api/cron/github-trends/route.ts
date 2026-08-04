import { collectDailyTrendReport } from "@venus/api/github-trends/service";
import { env } from "@venus/env/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const maxDuration = 300;

const isAuthorized = (request: NextRequest): boolean => {
	if (!env.CRON_SECRET) {
		return env.NODE_ENV === "development";
	}

	return request.headers.get("authorization") === `Bearer ${env.CRON_SECRET}`;
};

export const GET = async (request: NextRequest): Promise<NextResponse> => {
	if (!isAuthorized(request)) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const result = await collectDailyTrendReport();
		return NextResponse.json(result);
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Trend collection failed";
		return NextResponse.json({ error: message }, { status: 500 });
	}
};
