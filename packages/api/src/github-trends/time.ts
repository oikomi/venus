const REPORT_TIME_ZONE = "Asia/Shanghai";
const SCHEDULED_UTC_HOUR = 1;

const reportDateFormatter = new Intl.DateTimeFormat("en-CA", {
	day: "2-digit",
	month: "2-digit",
	timeZone: REPORT_TIME_ZONE,
	year: "numeric",
});

export const getReportDate = (date: Date): string =>
	reportDateFormatter.format(date);

export const getNextScheduledAt = (now: Date): Date => {
	const nextRun = new Date(now);
	nextRun.setUTCHours(SCHEDULED_UTC_HOUR, 0, 0, 0);

	if (nextRun <= now) {
		nextRun.setUTCDate(nextRun.getUTCDate() + 1);
	}

	return nextRun;
};
