CREATE TABLE app_metadata (
    metadata_key VARCHAR(100) NOT NULL,
    metadata_value VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (metadata_key)
);

INSERT INTO app_metadata (metadata_key, metadata_value)
VALUES ('schema.version', '1');
