import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postgres from 'postgres';
import type { WikiDatasetIndex, WikiDocumentContent, WikiSearchIndex } from '../features/wiki/types';

export interface WikiSnapshot {
  index: WikiDatasetIndex;
  documentContents: Record<string, WikiDocumentContent>;
  searchIndex: WikiSearchIndex;
}

const resourceColumns = {
  index: 'index_json',
  documentContents: 'document_contents_json',
  searchIndex: 'search_index_json'
} as const;

const legacyResources = {
  index: 'index',
  'document-contents': 'documentContents',
  'search-index': 'searchIndex'
} as const;

export type WikiResource = keyof WikiSnapshot;

export function isWikiResource(value: string | null): value is WikiResource {
  return value !== null && Object.hasOwn(resourceColumns, value);
}

export function getLegacyWikiResource(value: string): WikiResource | undefined {
  return Object.hasOwn(legacyResources, value) ? legacyResources[value as keyof typeof legacyResources] : undefined;
}

const snapshotKey = 'current';
let database: ReturnType<typeof postgres> | undefined;

function getDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing');
  return database ??= postgres(url, { max: 2, connect_timeout: 5, idle_timeout: 20, prepare: false });
}

function useLocalFiles() {
  return process.env.NODE_ENV === 'development' && !process.env.DATABASE_URL;
}

async function readLocalResource<T extends WikiResource>(resource: T) {
  try {
    const data = await readFile(resolve(process.cwd(), '.wiki-data', `${resource}.json`), 'utf8');
    return JSON.parse(data) as WikiSnapshot[T];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

export async function readWikiResource<T extends WikiResource>(resource: T) {
  if (useLocalFiles()) return readLocalResource(resource);
  const sql = getDatabase();
  const column: string = resourceColumns[resource];
  const [row] = await sql<{ data: string }[]>`
    SELECT ${sql(column)} AS data FROM wiki_snapshot WHERE snapshot_key = ${snapshotKey}
  `;
  return row ? JSON.parse(row.data) as WikiSnapshot[T] : null;
}

export async function readWikiSnapshot(): Promise<WikiSnapshot | null> {
  if (useLocalFiles()) {
    const [index, documentContents, searchIndex] = await Promise.all([
      readLocalResource('index'), readLocalResource('documentContents'), readLocalResource('searchIndex')
    ]);
    return index && documentContents && searchIndex ? { index, documentContents, searchIndex } : null;
  }
  const sql = getDatabase();
  const [row] = await sql<{ index_json: string; document_contents_json: string; search_index_json: string }[]>`
    SELECT index_json, document_contents_json, search_index_json
    FROM wiki_snapshot WHERE snapshot_key = ${snapshotKey}
  `;
  return row ? {
    index: JSON.parse(row.index_json) as WikiSnapshot['index'],
    documentContents: JSON.parse(row.document_contents_json) as WikiSnapshot['documentContents'],
    searchIndex: JSON.parse(row.search_index_json) as WikiSnapshot['searchIndex']
  } : null;
}

export async function readWikiStatus() {
  const sql = getDatabase();
  const [row] = await sql`
    SELECT generated_at AS "generatedAt", document_count AS "documentCount", chunk_count AS "chunkCount",
           checksum_sha256 AS "checksumSha256", updated_at AS "updatedAt"
    FROM wiki_snapshot WHERE snapshot_key = ${snapshotKey}
  `;
  return row ? { available: true, ...row } : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWikiSnapshot(value: unknown): value is WikiSnapshot {
  if (!isObject(value)) return false;
  const { index, documentContents, searchIndex } = value;
  if (!isObject(index) || !isObject(index.dataset) || !isObject(documentContents) || !isObject(searchIndex)) return false;
  const { documentCount, generatedAt } = index.dataset;
  return typeof generatedAt === 'string' && generatedAt.length > 0 && generatedAt.length <= 50
    && Array.isArray(index.categories) && Array.isArray(index.versionGroups)
    && Array.isArray(index.documents) && index.documents.length > 0
    && documentCount === index.documents.length && documentCount === Object.keys(documentContents).length
    && documentCount === searchIndex.documentCount
    && Array.isArray(searchIndex.chunks) && searchIndex.chunkCount === searchIndex.chunks.length;
}

export async function saveWikiSnapshot({ index, documentContents, searchIndex }: WikiSnapshot) {
  const sql = getDatabase();
  const indexJson = JSON.stringify(index);
  const contentsJson = JSON.stringify(documentContents);
  const searchJson = JSON.stringify(searchIndex);
  const { generatedAt, documentCount } = index.dataset;
  const { chunkCount } = searchIndex;
  const checksumSha256 = createHash('sha256').update(indexJson).update(contentsJson).update(searchJson).digest('hex');

  await sql`
    INSERT INTO wiki_snapshot (
      snapshot_key, generated_at, document_count, chunk_count, checksum_sha256,
      index_json, document_contents_json, search_index_json
    ) VALUES (
      ${snapshotKey}, ${generatedAt}, ${documentCount}, ${chunkCount}, ${checksumSha256},
      ${indexJson}, ${contentsJson}, ${searchJson}
    ) ON CONFLICT (snapshot_key) DO UPDATE SET
      generated_at = excluded.generated_at,
      document_count = excluded.document_count,
      chunk_count = excluded.chunk_count,
      checksum_sha256 = excluded.checksum_sha256,
      index_json = excluded.index_json,
      document_contents_json = excluded.document_contents_json,
      search_index_json = excluded.search_index_json,
      updated_at = CURRENT_TIMESTAMP
  `;
  return { status: 'stored', generatedAt, documentCount, chunkCount, checksumSha256 };
}
