import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

if (!url && process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL is required in production");
}

const sql = neon(url ?? "postgres://placeholder");
export const db = drizzle(sql, { schema });
export { schema };
