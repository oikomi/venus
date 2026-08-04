import { env } from "@venus/env/server";
import { drizzle } from "drizzle-orm/node-postgres";

import { authSchema } from "./schema/auth";
import { trendSchema } from "./schema/trends";

const schema = {
	...authSchema,
	...trendSchema,
};

export function createDb() {
	return drizzle(env.DATABASE_URL, { schema });
}

export const db = createDb();
