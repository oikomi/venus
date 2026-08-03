import { auth } from "@venus/auth";
import {
	type BetterAuthInstance,
	createAuthMiddleware,
} from "evlog/better-auth";

import { useLogger as getLogger } from "@/lib/evlog";

const identifyUser = createAuthMiddleware(auth as BetterAuthInstance, {
	exclude: ["/api/auth/**"],
	maskEmail: true,
});

export async function identifyEvlogUser(request: Request) {
	await identifyUser(
		getLogger(),
		request.headers,
		new URL(request.url).pathname
	);
}
