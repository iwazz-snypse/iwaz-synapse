CREATE TABLE IF NOT EXISTS wiki_snapshot (
    snapshot_key VARCHAR(40) NOT NULL,
    generated_at VARCHAR(50) NOT NULL,
    document_count INTEGER NOT NULL,
    chunk_count INTEGER NOT NULL,
    checksum_sha256 VARCHAR(64) NOT NULL,
    index_json TEXT NOT NULL,
    document_contents_json TEXT NOT NULL,
    search_index_json TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (snapshot_key)
);
