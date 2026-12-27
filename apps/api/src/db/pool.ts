import { Pool, types } from "pg";
import { env } from "../config/env";

// Return PostgreSQL DATE (OID 1082) as raw 'YYYY-MM-DD' strings instead of local-midnight Date objects.
types.setTypeParser(1082, (val: string) => val);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
});
