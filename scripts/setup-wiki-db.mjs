import { readFile } from 'node:fs/promises';
import postgres from 'postgres';

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  if (process.env.VERCEL_ENV === 'preview') {
    console.log('Wiki database setup skipped: this preview has no database connection.');
    process.exit(0);
  }
  console.error('Wiki database setup requires DATABASE_URL_UNPOOLED or DATABASE_URL.');
  process.exit(1);
}

const sql = postgres(url, { max: 1, connect_timeout: 10, prepare: false });
try {
  const schema = await readFile(new URL('../db/wiki_snapshot.sql', import.meta.url), 'utf8');
  await sql.begin(async (transaction) => {
    await transaction`SELECT pg_advisory_xact_lock(594825132622901::bigint)`;
    await transaction.unsafe(schema);
    await transaction`SELECT snapshot_key, generated_at, document_count, chunk_count, checksum_sha256,
                      index_json, document_contents_json, search_index_json, created_at, updated_at
                      FROM wiki_snapshot LIMIT 0`;
  });
  console.log('Wiki database schema verified: wiki_snapshot.');
} catch (error) {
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? ` (${error.code})` : '';
  console.error(`Wiki database setup failed${code}.`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
