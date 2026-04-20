import "dotenv/config";
import { Client } from "pg";

function withDb(dbName: string, baseUrl: string) {
  const u = new URL(baseUrl);
  u.pathname = `/${dbName}`;
  return u.toString();
}

async function createIfMissing(client: Client, dbName: string) {
  const exists = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
  if (exists.rowCount) return;
  await client.query(`CREATE DATABASE ${dbName}`);
}

async function main() {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL missing");

  const adminUrl = withDb("template1", base);

  const client = new Client({ connectionString: adminUrl });
  await client.connect();

  await createIfMissing(client, "next_lms");
  await createIfMissing(client, "next_lms_shadow");

  await client.end();

  console.log("Created (or verified) databases: next_lms, next_lms_shadow");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

