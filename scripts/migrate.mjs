// Applies database migrations, loads starter data once, and creates the admin login.
// Runs automatically before every build, and is safe to run repeatedly.
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import postgres from "postgres";
import { seed } from "../db/seed.mjs";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_RESET } = process.env;
if (!DATABASE_URL) {
  console.error("\nDATABASE_URL is not set. Add your Postgres connection string to the environment, then deploy again.\n");
  process.exit(1);
}
const sql = postgres(DATABASE_URL, { max: 1, prepare: false, onnotice: () => {} });

async function hash(password) {
  const salt = randomBytes(16);
  const key = await promisify(scrypt)(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 });
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

let failed = false;
try {
  await sql`create table if not exists _migrations (name text primary key, applied_at timestamptz default now())`;
  const dir = new URL("../db/migrations/", import.meta.url);
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if ((await sql`select 1 from _migrations where name = ${name}`).length) continue;
    const text = await readFile(new URL(name, dir), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(text);
      await tx`insert into _migrations (name) values (${name})`;
    });
    console.log("Applied", name);
  }
  if (!(await sql`select 1 from _migrations where name = 'seed'`).length) {
    await sql.begin(async (tx) => {
      await seed(tx);
      await tx`insert into _migrations (name) values ('seed')`;
    });
    console.log("Loaded starter services, templates and content");
  }

  const [admin] = await sql`select id, email from users where role = 'admin' limit 1`;
  const reset = ADMIN_RESET === "true";
  if (!admin || reset) {
    const email = (ADMIN_EMAIL ?? "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email) || (ADMIN_PASSWORD ?? "").length < 12) {
      if (reset) throw new Error("ADMIN_RESET needs a valid ADMIN_EMAIL and an ADMIN_PASSWORD of 12+ characters.");
      console.warn("No admin login yet: set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters), then deploy again.");
    } else if (admin) {
      await sql.begin(async (tx) => {
        await tx`update users set email = ${email}, password_hash = ${await hash(ADMIN_PASSWORD)}, disabled = false where id = ${admin.id}`;
        await tx`delete from sessions where user_id = ${admin.id}`;
      });
      console.log("Admin login reset. Remove ADMIN_RESET now.");
    } else {
      await sql`insert into users (email, password_hash, name, role, referral_code)
        values (${email}, ${await hash(ADMIN_PASSWORD)}, 'Admin', 'admin', ${randomBytes(4).toString("hex").toUpperCase()})`;
      console.log("Admin login created");
    }
  }
} catch (e) {
  console.error("Database setup failed:", e.message);
  failed = true;
}
await sql.end();
process.exit(failed ? 1 : 0);
