package com.iwazz.synapse.wiki;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/wiki")
public class WikiSnapshotController {

    private final WikiSnapshotService service;
    private final String ingestKey;
    private final String readKey;

    public WikiSnapshotController(
        WikiSnapshotService service,
        @Value("${app.wiki.ingest-key:}") String ingestKey,
        @Value("${app.wiki.read-key:}") String readKey
    ) {
        this.service = service;
        this.ingestKey = ingestKey;
        this.readKey = readKey;
    }

    @PutMapping("/snapshot")
    public ResponseEntity<Map<String, Object>> upload(
        @RequestHeader(value = "X-Wiki-Ingest-Key", required = false) String providedKey,
        @RequestBody WikiSnapshotRequest request
    ) {
        requireSecret(ingestKey, providedKey, "Wiki ingestion is not configured");
        return ResponseEntity.ok(service.save(request.index(), request.documentContents(), request.searchIndex()));
    }

    @GetMapping("/snapshot/{resource}")
    public ResponseEntity<JsonNode> resource(
        @PathVariable String resource,
        @RequestHeader(value = "X-Wiki-Read-Key", required = false) String providedKey
    ) {
        requireSecret(readKey, providedKey, "Wiki reading is not configured");
        JsonNode body = service.findResource(resource)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Wiki snapshot is not available"));
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noCache())
            .header("X-Content-Type-Options", "nosniff")
            .body(body);
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status(
        @RequestHeader(value = "X-Wiki-Read-Key", required = false) String providedKey
    ) {
        requireSecret(readKey, providedKey, "Wiki reading is not configured");
        return service.status().map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("available", false)));
    }

    private void requireSecret(String configured, String provided, String unavailableMessage) {
        if (configured == null || configured.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, unavailableMessage);
        }
        if (provided == null || !MessageDigest.isEqual(
            configured.getBytes(StandardCharsets.UTF_8),
            provided.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid wiki access key");
        }
    }

    public record WikiSnapshotRequest(JsonNode index, JsonNode documentContents, JsonNode searchIndex) {}
}
