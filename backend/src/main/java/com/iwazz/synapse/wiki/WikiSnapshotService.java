package com.iwazz.synapse.wiki;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WikiSnapshotService {

    private static final String CURRENT = "current";

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public WikiSnapshotService(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Map<String, Object> save(JsonNode index, JsonNode documentContents, JsonNode searchIndex) {
        validate(index, documentContents, searchIndex);
        String indexJson = serialize(index);
        String contentsJson = serialize(documentContents);
        String searchJson = serialize(searchIndex);
        int documentCount = index.path("dataset").path("documentCount").asInt();
        int chunkCount = searchIndex.path("chunkCount").asInt();
        String generatedAt = index.path("dataset").path("generatedAt").asText(Instant.now().toString());
        String checksum = sha256(indexJson + contentsJson + searchJson);

        int updated = jdbcTemplate.update("""
            UPDATE wiki_snapshot
               SET generated_at = ?, document_count = ?, chunk_count = ?, checksum_sha256 = ?,
                   index_json = ?, document_contents_json = ?, search_index_json = ?, updated_at = CURRENT_TIMESTAMP
             WHERE snapshot_key = ?
            """, generatedAt, documentCount, chunkCount, checksum, indexJson, contentsJson, searchJson, CURRENT);
        if (updated == 0) {
            jdbcTemplate.update("""
                INSERT INTO wiki_snapshot (
                    snapshot_key, generated_at, document_count, chunk_count, checksum_sha256,
                    index_json, document_contents_json, search_index_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, CURRENT, generatedAt, documentCount, chunkCount, checksum, indexJson, contentsJson, searchJson);
        }
        return Map.of(
            "status", "stored",
            "generatedAt", generatedAt,
            "documentCount", documentCount,
            "chunkCount", chunkCount,
            "checksumSha256", checksum
        );
    }

    public Optional<JsonNode> findResource(String resource) {
        String column = switch (resource) {
            case "index" -> "index_json";
            case "document-contents" -> "document_contents_json";
            case "search-index" -> "search_index_json";
            default -> throw new IllegalArgumentException("Unsupported wiki resource");
        };
        return jdbcTemplate.query(
            "SELECT " + column + " FROM wiki_snapshot WHERE snapshot_key = ?",
            (resultSet, rowNum) -> parse(resultSet.getString(1)),
            CURRENT
        ).stream().findFirst();
    }

    public Optional<Map<String, Object>> status() {
        return jdbcTemplate.query("""
            SELECT generated_at, document_count, chunk_count, checksum_sha256, updated_at
              FROM wiki_snapshot WHERE snapshot_key = ?
            """, (resultSet, rowNum) -> Map.<String, Object>of(
                "available", true,
                "generatedAt", resultSet.getString("generated_at"),
                "documentCount", resultSet.getInt("document_count"),
                "chunkCount", resultSet.getInt("chunk_count"),
                "checksumSha256", resultSet.getString("checksum_sha256"),
                "updatedAt", resultSet.getTimestamp("updated_at").toInstant().toString()
            ), CURRENT).stream().findFirst();
    }

    private void validate(JsonNode index, JsonNode documentContents, JsonNode searchIndex) {
        if (!index.isObject() || !documentContents.isObject() || !searchIndex.isObject()) {
            throw new IllegalArgumentException("Wiki snapshot resources must be JSON objects");
        }
        int indexCount = index.path("dataset").path("documentCount").asInt(-1);
        int searchCount = searchIndex.path("documentCount").asInt(-2);
        int contentsCount = documentContents.size();
        if (indexCount < 1 || indexCount != searchCount || indexCount != contentsCount) {
            throw new IllegalArgumentException("Wiki snapshot document counts do not match");
        }
        if (!index.path("documents").isArray() || !searchIndex.path("chunks").isArray()) {
            throw new IllegalArgumentException("Wiki snapshot index arrays are missing");
        }
    }

    private String serialize(JsonNode value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JacksonException error) {
            throw new IllegalArgumentException("Wiki snapshot JSON serialization failed", error);
        }
    }

    private JsonNode parse(String value) {
        try {
            return objectMapper.readTree(value);
        } catch (JacksonException error) {
            throw new IllegalStateException("Stored wiki snapshot is invalid", error);
        }
    }

    private String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 is unavailable", error);
        }
    }
}
