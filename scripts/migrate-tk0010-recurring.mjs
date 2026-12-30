#!/usr/bin/env node
/**
 * TK-0010: Tabelle belegbot_recurring_payments anlegen.
 *
 * WARUM EIN EIGENES SCRIPT: belegbot teilt sich die Postgres-DB mit dem
 * TeamPortal. `drizzle-kit push` wuerde alle fremden Tabellen droppen wollen —
 * deshalb nur chirurgische, idempotente Statements gegen DATABASE_URL_ADMIN.
 * Mehrfaches Ausfuehren ist harmlos, bestehende Daten bleiben unberuehrt.
 *
 * MUSS VOR DEM DEPLOY LAUFEN. Aufruf aus dem Projektroot:
 *   node scripts/migrate-tk0010-recurring.mjs
 */
import "dotenv/config";
import postgres from "postgres";

const URL = process.env.DATABASE_URL_ADMIN;
if (!URL) {
  console.error("DATABASE_URL_ADMIN fehlt in .env");
  process.exit(1);
}

const sql = postgres(URL, { ssl: "require", prepare: false, max: 1, onnotice: () => {} });

try {
  await sql`
    CREATE TABLE IF NOT EXISTS belegbot_recurring_payments (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now(),
      owner       text NOT NULL,
      is_shared   boolean NOT NULL DEFAULT false,
      paid_by     text NOT NULL,
      description text NOT NULL,
      amount      numeric(10, 2) NOT NULL,
      category    text NOT NULL,
      start_date  date NOT NULL,
      end_date    date
    )`;
  await sql`
    CREATE INDEX IF NOT EXISTS belegbot_recurring_payments_owner_idx
      ON belegbot_recurring_payments (owner)`;
  // Die App laeuft mit dem eingeschraenkten User, das Script als Admin.
  await sql`
    GRANT SELECT, INSERT, UPDATE, DELETE
      ON belegbot_recurring_payments TO teamportal_app`;

  const [{ n }] = await sql`SELECT count(*)::int AS n FROM belegbot_recurring_payments`;
  console.log(`belegbot_recurring_payments bereit, ${n} Eintraege.`);
} finally {
  await sql.end();
}
