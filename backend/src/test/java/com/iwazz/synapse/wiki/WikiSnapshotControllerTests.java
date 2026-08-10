package com.iwazz.synapse.wiki;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabase;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseBuilder;
import org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType;
import org.springframework.web.server.ResponseStatusException;

class WikiSnapshotControllerTests {

    private EmbeddedDatabase database;
    private WikiSnapshotController controller;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        if (database != null) database.shutdown();
        database = new EmbeddedDatabaseBuilder().generateUniqueName(true).setType(EmbeddedDatabaseType.H2).build();
        JdbcTemplate jdbcTemplate = new JdbcTemplate(database);
        jdbcTemplate.execute("""
            CREATE TABLE wiki_snapshot (
                snapshot_key VARCHAR(40) PRIMARY KEY,
                generated_at VARCHAR(50) NOT NULL,
                document_count INTEGER NOT NULL,
                chunk_count INTEGER NOT NULL,
                checksum_sha256 VARCHAR(64) NOT NULL,
                index_json CLOB NOT NULL,
                document_contents_json CLOB NOT NULL,
                search_index_json CLOB NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
            )
            """);
        controller = new WikiSnapshotController(new WikiSnapshotService(jdbcTemplate, objectMapper), "ingest-secret", "read-secret");
    }

    @Test
    void storesAndReadsAValidatedSnapshot() throws Exception {
        JsonNode index = objectMapper.readTree("""
            {"dataset":{"generatedAt":"2026-08-10T00:00:00Z","documentCount":1},"documents":[{"documentId":"POST-1"}]}
            """);
        JsonNode contents = objectMapper.readTree("{\"POST-1\":{\"sections\":[]}}");
        JsonNode searchIndex = objectMapper.readTree("""
            {"documentCount":1,"chunkCount":1,"chunks":[{"documentId":"POST-1"}]}
            """);

        var stored = controller.upload("ingest-secret", new WikiSnapshotController.WikiSnapshotRequest(index, contents, searchIndex));
        assertThat(stored.getBody()).containsEntry("documentCount", 1);
        assertThat(controller.resource("index", "read-secret").getBody()).isEqualTo(index);
        assertThat(controller.status("read-secret").getBody()).containsEntry("available", true);
    }

    @Test
    void rejectsInvalidKeysAndMismatchedCounts() throws Exception {
        assertThatThrownBy(() -> controller.status("wrong"))
            .isInstanceOfSatisfying(ResponseStatusException.class, error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));

        JsonNode index = objectMapper.readTree("{\"dataset\":{\"documentCount\":2},\"documents\":[]}");
        JsonNode contents = objectMapper.readTree("{\"POST-1\":{}}");
        JsonNode searchIndex = objectMapper.readTree("{\"documentCount\":1,\"chunkCount\":0,\"chunks\":[]}");
        assertThatThrownBy(() -> controller.upload("ingest-secret", new WikiSnapshotController.WikiSnapshotRequest(index, contents, searchIndex)))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("counts do not match");
    }
}
