import { expo } from "@better-auth/expo";
import { createDb } from "@venus/db";
import { authSchema } from "@venus/db/schema/auth";
import { env } from "@venus/env/server";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

export function createAuth() {
	const db = createDb();

	return betterAuth({
		baseURL: env.BETTER_AUTH_URL,
		database: drizzleAdapter(db, {
			provider: "pg",

			schema: authSchema,
		}),
		emailAndPassword: {
			enabled: true,
		},
		plugins: [nextCookies(), expo()],
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: [
			env.CORS_ORIGIN,
			"venus://",
			"exp://",
			"http://localhost:8081",
		],
	});
}

export const auth = createAuth();
