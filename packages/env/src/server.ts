import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
	emptyStringAsUndefined: true,
	runtimeEnv: process.env,
	server: {
		BETTER_AUTH_SECRET: z.string().min(32),
		BETTER_AUTH_URL: z.url(),
		CORS_ORIGIN: z.url(),
		CRON_SECRET: z.string().min(16).optional(),
		DATABASE_URL: z.string().min(1),
		GITHUB_TOKEN: z.string().min(1).optional(),
		MODEL_API_KEY: z.string().min(1).optional(),
		MODEL_NAME: z.string().min(1).default("gpt-5.6-sol"),
		MODEL_RESPONSES_URL: z
			.url()
			.default("https://aicoding.xdreamdev.com/v1/responses"),
		NODE_ENV: z
			.enum(["development", "production", "test"])
			.default("development"),
	},
	skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
