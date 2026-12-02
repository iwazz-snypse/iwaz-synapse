from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
from collections import Counter, defaultdict
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path

import pdfplumber


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path(__file__).resolve().parents[3] / "wiki-data" / "prototype-wiki-data"
PUBLIC_TARGET = PROJECT_ROOT / ".wiki-data" / "legacy-assets"
DATA_TARGET = PROJECT_ROOT / "src" / "features" / "wiki" / "data"
ALLOWED_CATEGORIES = (
    "사내 공지",
    "사내 규정",
    "경영지원",
    "인프라·장비",
    "신입사원 안내",
    "업무 매뉴얼",
)
REQUIRED_META_FIELDS = (
    "title",
    "category",
    "department",
    "version",
    "publishedAt",
    "effectiveAt",
    "versionGroupId",
    "supersedesId",
)
SECTION_PATTERN = re.compile(r"^(\d+)\.\s+(.+)$")
STEP_PATTERN = re.compile(r"^(\d+)\)\s*(.+)$")
DATE_PATTERN = re.compile(r"^20\d{2}-\d{2}-\d{2}$")
YEAR_FOLDER_PATTERN = re.compile(r"^20\d{2}$")
SOURCE_EXTENSIONS = {".pdf": "application/pdf", ".html": "text/html"}
CHUNK_TARGET = 850
CHUNK_OVERLAP = 120


class WikiIndexError(RuntimeError):
    pass


def read_json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise WikiIndexError(f"JSON을 읽을 수 없습니다: {path} ({error})") from error


def write_json(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def validate_date(value: object, field: str, meta_path: Path) -> str:
    if not isinstance(value, str) or not DATE_PATTERN.fullmatch(value):
        raise WikiIndexError(f"날짜 형식 오류: {meta_path} / {field}={value!r}")
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError as error:
        raise WikiIndexError(f"유효하지 않은 날짜: {meta_path} / {field}={value}") from error
    return value


def resolve_source_root(root: Path) -> Path:
    root = root.resolve()
    return root / "source" if (root / "source").is_dir() else root


def discover_pairs(source_root: Path) -> list[tuple[Path, Path]]:
    sources = sorted(
        path for path in source_root.rglob("*")
        if path.is_file() and path.suffix.lower() in SOURCE_EXTENSIONS and YEAR_FOLDER_PATTERN.fullmatch(path.parent.name)
    )
    metas = {
        path: path
        for path in source_root.rglob("*.meta.json")
        if YEAR_FOLDER_PATTERN.fullmatch(path.parent.name)
    }
    if not sources:
        raise WikiIndexError(f"위키 원문을 찾을 수 없습니다: {source_root}")

    pairs: list[tuple[Path, Path]] = []
    for source_path in sources:
        meta_path = source_path.with_suffix(".meta.json")
        if not meta_path.is_file():
            raise WikiIndexError(f"메타데이터 누락: {source_path}")
        pairs.append((source_path, meta_path))
        metas.pop(meta_path, None)
    if metas:
        orphan = next(iter(metas.values()))
        raise WikiIndexError(f"PDF가 없는 메타데이터: {orphan}")
    return pairs


def document_id(meta: dict, year: int) -> str:
    group_id = meta["versionGroupId"]
    return f"{group_id}-{meta['version']}" if group_id.endswith(f"-{year}") else f"{group_id}-{year}-{meta['version']}"


def load_metadata(source_path: Path, meta_path: Path, source_root: Path) -> dict:
    meta = read_json(meta_path)
    missing = [field for field in REQUIRED_META_FIELDS if field not in meta]
    if missing:
        raise WikiIndexError(f"필수 메타데이터 누락: {meta_path} / {', '.join(missing)}")
    if meta["category"] not in ALLOWED_CATEGORIES:
        raise WikiIndexError(f"허용되지 않은 카테고리: {meta_path} / {meta['category']}")
    year = int(source_path.parent.name)
    validate_date(meta["publishedAt"], "publishedAt", meta_path)
    validate_date(meta["effectiveAt"], "effectiveAt", meta_path)
    if not isinstance(meta["supersedesId"], (str, type(None))):
        raise WikiIndexError(f"supersedesId는 문자열 또는 null이어야 합니다: {meta_path}")
    for field in ("title", "department", "version", "versionGroupId"):
        if not isinstance(meta[field], str) or not meta[field].strip():
            raise WikiIndexError(f"비어 있는 메타데이터: {meta_path} / {field}")
    return {
        "documentId": document_id(meta, year),
        "versionGroupId": meta["versionGroupId"],
        "title": meta["title"],
        "category": meta["category"],
        "year": year,
        "version": meta["version"],
        "department": meta["department"],
        "publishedAt": meta["publishedAt"],
        "effectiveAt": meta["effectiveAt"],
        "supersedesId": meta["supersedesId"],
        "keywords": list(dict.fromkeys(meta.get("keywords", []))),
        "summary": meta.get("summary", ""),
        "changeNote": meta.get("changeNote", ""),
        "independent": bool(meta.get("independent", False)),
        "file": source_path.relative_to(source_root).as_posix(),
        "mimeType": SOURCE_EXTENSIONS[source_path.suffix.lower()],
        "fileSizeBytes": source_path.stat().st_size,
        "sha256": sha256_file(source_path),
        "isFictional": bool(meta.get("isFictional", False)),
        "attachments": list(dict.fromkeys(meta.get("attachments", []))),
        "sourceProvenance": meta.get("sourceProvenance", "METADATA_SOURCE"),
        "_sourcePath": source_path,
        "_metaPath": meta_path,
    }


def validate_relationships(documents: list[dict]) -> tuple[list[dict], list[dict]]:
    ids: dict[str, dict] = {}
    versions: set[tuple[str, str]] = set()
    for document in documents:
        doc_id = document["documentId"]
        if doc_id in ids:
            raise WikiIndexError(f"documentId 중복: {doc_id}")
        ids[doc_id] = document
        version_key = (document["versionGroupId"], document["version"])
        if version_key in versions:
            raise WikiIndexError(f"동일 version 중복: {version_key[0]} v{version_key[1]}")
        versions.add(version_key)

    superseded_ids: set[str] = set()
    for document in documents:
        previous_id = document["supersedesId"]
        if previous_id is None:
            continue
        previous = ids.get(previous_id)
        if previous is None:
            raise WikiIndexError(f"supersedesId 대상 누락: {document['documentId']} -> {previous_id}")
        if previous["versionGroupId"] != document["versionGroupId"]:
            raise WikiIndexError(f"서로 다른 versionGroup 연결: {document['documentId']} -> {previous_id}")
        if previous_id in superseded_ids:
            raise WikiIndexError(f"하나의 버전을 여러 문서가 대체함: {previous_id}")
        superseded_ids.add(previous_id)

    grouped: dict[str, list[dict]] = defaultdict(list)
    for document in documents:
        document["status"] = "SUPERSEDED" if document["documentId"] in superseded_ids else "CURRENT"
        grouped[document["versionGroupId"]].append(document)

    version_groups: list[dict] = []
    for group_id, members in grouped.items():
        current = [member for member in members if member["status"] == "CURRENT"]
        if len(current) != 1:
            ids_text = ", ".join(member["documentId"] for member in current) or "없음"
            raise WikiIndexError(f"CURRENT 버전을 하나로 결정할 수 없음: {group_id} ({ids_text})")
        ordered = sorted(members, key=lambda item: (item["year"], tuple(int(part) for part in item["version"].split("."))))
        version_groups.append({
            "versionGroupId": group_id,
            "title": current[0]["title"],
            "versions": [member["documentId"] for member in ordered],
            "currentId": current[0]["documentId"],
        })
    return documents, sorted(version_groups, key=lambda group: group["versionGroupId"])


def extract_pdf(pdf_path: Path, document_id_value: str) -> dict:
    pages: list[str] = []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            pages.append(page.extract_text() or "")
        page_count = len(pdf.pages)
    lines = [line.strip() for text in pages for line in text.splitlines() if line.strip()]
    if not any(len(line) >= 2 for line in lines):
        raise WikiIndexError(f"PDF text extraction 실패: {document_id_value} / {pdf_path}")

    sections: list[dict] = []
    current: dict | None = None
    paragraph_lines: list[str] = []

    def flush_paragraph() -> None:
        nonlocal paragraph_lines
        if current is not None and paragraph_lines:
            current["blocks"].append({"type": "paragraph", "text": " ".join(paragraph_lines)})
        paragraph_lines = []

    for line in lines:
        heading = SECTION_PATTERN.match(line)
        if heading:
            flush_paragraph()
            current = {"number": int(heading.group(1)), "title": heading.group(2), "blocks": []}
            sections.append(current)
            continue
        if current is None:
            continue
        if line.startswith("관련 정보") or re.match(rf"^{re.escape(document_id_value)}\s*\|", line):
            flush_paragraph()
            break
        if line.startswith(("•", "- ")):
            flush_paragraph()
            current["blocks"].append({"type": "bullet", "text": line.lstrip("•- ").strip()})
            continue
        step = STEP_PATTERN.match(line)
        if step:
            flush_paragraph()
            current["blocks"].append({"type": "step", "number": int(step.group(1)), "text": step.group(2).strip()})
            continue
        paragraph_lines.append(line)
    flush_paragraph()
    if not sections or any(not section["blocks"] for section in sections):
        raise WikiIndexError(f"PDF section extraction 실패: {document_id_value} / {pdf_path}")
    full_text = " ".join(
        f"{section['number']}. {section['title']} " + " ".join(block["text"] for block in section["blocks"])
        for section in sections
    )
    return {"pageCount": page_count, "content": {"sections": sections}, "fullText": full_text}


class SanitizedNoticeParser(HTMLParser):
    """Parse the small, controlled HTML vocabulary emitted by the sanitizer."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.sections: list[dict] = []
        self.current_section: dict | None = None
        self.capture_tag: str | None = None
        self.capture_parts: list[str] = []
        self.list_kind: str | None = None
        self.in_header = False
        self.in_aside = False
        self.table_columns: list[str] = []
        self.table_rows: list[list[str]] = []
        self.table_row: list[str] | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "header":
            self.in_header = True
        elif tag == "aside":
            self.in_aside = True
            self.capture_tag, self.capture_parts = "aside", []
        elif tag == "h2":
            self.capture_tag, self.capture_parts = "h2", []
        elif tag in {"p", "li", "th", "td"} and not self.in_header:
            self.capture_tag, self.capture_parts = tag, []
        elif tag in {"ul", "ol"}:
            self.list_kind = tag
        elif tag == "table":
            self.table_columns, self.table_rows = [], []
        elif tag == "tr":
            self.table_row = []

    def handle_data(self, data: str) -> None:
        if self.capture_tag:
            self.capture_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "header":
            self.in_header = False
        if tag in {"h2", "p", "li", "th", "td", "aside"} and self.capture_tag == tag:
            value = re.sub(r"\s+", " ", "".join(self.capture_parts)).strip()
            self.capture_tag, self.capture_parts = None, []
            if tag == "h2" and value:
                self.current_section = {"title": value, "blocks": []}
                self.sections.append(self.current_section)
            elif tag == "aside" and value:
                section = {"title": "안내", "blocks": [{"type": "callout", "text": value}]}
                self.sections.append(section)
                self.in_aside = False
            elif tag in {"th", "td"} and value:
                if tag == "th":
                    self.table_columns.append(value)
                elif self.table_row is not None:
                    self.table_row.append(value)
            elif value and self.current_section is not None:
                block_type = "paragraph" if tag == "p" else ("step" if self.list_kind == "ol" else "bullet")
                self.current_section["blocks"].append({"type": block_type, "text": value})
        if tag in {"ul", "ol"}:
            self.list_kind = None
        elif tag == "tr":
            if self.table_row:
                self.table_rows.append(self.table_row)
            self.table_row = None
        elif tag == "table" and self.current_section is not None and self.table_rows:
            self.current_section["blocks"].append({
                "type": "table",
                "columns": self.table_columns,
                "rows": self.table_rows,
            })


def block_text(block: dict) -> str:
    if block["type"] == "table":
        return " ".join([*block.get("columns", []), *(cell for row in block.get("rows", []) for cell in row)])
    return block.get("text", "")


def extract_html(html_path: Path, document_id_value: str) -> dict:
    parser = SanitizedNoticeParser()
    try:
        parser.feed(html_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError) as error:
        raise WikiIndexError(f"HTML 본문을 읽을 수 없습니다: {document_id_value} / {html_path}") from error
    sections = [section for section in parser.sections if section["blocks"]]
    if not sections:
        raise WikiIndexError(f"HTML section extraction 실패: {document_id_value} / {html_path}")
    full_text = " ".join(
        f"{section['title']} " + " ".join(block_text(block) for block in section["blocks"])
        for section in sections
    )
    return {"pageCount": 1, "content": {"sections": sections}, "fullText": full_text}


def extract_source(source_path: Path, document_id_value: str) -> dict:
    if source_path.suffix.lower() == ".html":
        return extract_html(source_path, document_id_value)
    return extract_pdf(source_path, document_id_value)


def split_search_text(text: str) -> list[str]:
    words = text.split()
    chunks: list[str] = []
    start = 0
    while start < len(words):
        end, length = start, 0
        while end < len(words) and (length + len(words[end]) + 1 <= CHUNK_TARGET or end == start):
            length += len(words[end]) + 1
            end += 1
        chunks.append(" ".join(words[start:end]))
        if end >= len(words):
            break
        overlap_length, next_start = 0, end
        while next_start > start and overlap_length < CHUNK_OVERLAP:
            next_start -= 1
            overlap_length += len(words[next_start]) + 1
        start = max(next_start, start + 1)
    return chunks


def migrate_legacy(source_root: Path, legacy_index_path: Path) -> int:
    legacy = read_json(legacy_index_path)
    migrated = 0
    for document in legacy.get("documents", []):
        pdf_path = source_root / document["file"]
        if not pdf_path.is_file():
            raise WikiIndexError(f"마이그레이션 PDF 누락: {pdf_path}")
        meta_path = pdf_path.with_suffix(".meta.json")
        if meta_path.exists():
            continue
        meta = {
            "title": document["title"],
            "category": document["category"],
            "department": document["department"],
            "version": document["version"],
            "publishedAt": document["publishedAt"],
            "effectiveAt": document["effectiveAt"],
            "versionGroupId": document["versionGroupId"],
            "supersedesId": document.get("supersedesId"),
            "keywords": document.get("keywords", []),
            "summary": document.get("summary", ""),
            "changeNote": document.get("changeNote", ""),
            "independent": bool(document.get("independent", False)),
            "isFictional": bool(document.get("isFictional", False)),
        }
        write_json(meta_path, meta)
        migrated += 1
    return migrated


def build_index(source: Path, migrate: bool = False) -> dict:
    root = source.resolve()
    source_root = resolve_source_root(root)
    generated_root = root / "generated"
    if migrate:
        legacy_index = root / "index.json"
        if not legacy_index.is_file():
            raise WikiIndexError(f"기존 index.json을 찾을 수 없습니다: {legacy_index}")
        migrated = migrate_legacy(source_root, legacy_index)
        print(f"메타데이터 마이그레이션: {migrated}개 생성")

    pairs = discover_pairs(source_root)
    documents = [load_metadata(pdf, meta, source_root) for pdf, meta in pairs]
    documents, version_groups = validate_relationships(documents)

    cache_path = generated_root / "extraction-cache.json"
    old_cache = read_json(cache_path).get("entries", {}) if cache_path.is_file() else {}
    new_cache: dict[str, dict] = {}
    contents: dict[str, dict] = {}
    chunks: list[dict] = []
    cache_hits = 0
    for document in documents:
        digest = document["sha256"]
        cached = old_cache.get(digest)
        if cached:
            extracted = cached
            cache_hits += 1
        else:
            extracted = extract_source(document["_sourcePath"], document["documentId"])
        new_cache[digest] = extracted
        document["pageCount"] = extracted["pageCount"]
        contents[document["documentId"]] = extracted["content"]
        for chunk_index, content in enumerate(split_search_text(extracted["fullText"])):
            chunks.append({
                "chunkId": f"{document['documentId']}-{chunk_index + 1:02d}",
                "documentId": document["documentId"],
                "versionGroupId": document["versionGroupId"],
                "title": document["title"],
                "category": document["category"],
                "version": document["version"],
                "status": document["status"],
                "department": document["department"],
                "year": document["year"],
                "publishedAt": document["publishedAt"],
                "effectiveAt": document["effectiveAt"],
                "keywords": document["keywords"],
                "chunkIndex": chunk_index,
                "content": content,
            })

    generated_at = date.today().isoformat()
    public_documents = [{key: value for key, value in document.items() if not key.startswith("_")} for document in documents]
    public_documents.sort(key=lambda item: (item["year"], item["documentId"]))
    counts = Counter(document["category"] for document in public_documents)
    years = sorted({document["year"] for document in public_documents})
    index = {
        "dataset": {
            "name": "iWAZ 사내위키 문서 아카이브",
            "description": "연도별 사내 공지·규정·지원·인프라·온보딩·업무 매뉴얼 문서 모음",
            "generatedAt": generated_at,
            "years": years,
            "documentCount": len(public_documents),
            "documentsPerYear": {str(year): sum(document["year"] == year for document in public_documents) for year in years},
            "privacy": "개인 식별정보 및 내부 접속정보 미포함",
        },
        "categoryFilters": ["전체", *ALLOWED_CATEGORIES],
        "categories": list(ALLOWED_CATEGORIES),
        "categoryCounts": {category: counts[category] for category in ALLOWED_CATEGORIES},
        "versionGroups": version_groups,
        "documents": public_documents,
    }
    search_index = {
        "generatedAt": generated_at,
        "documentCount": len(public_documents),
        "chunkCount": len(chunks),
        "chunks": chunks,
    }
    if len({chunk["chunkId"] for chunk in chunks}) != len(chunks):
        raise WikiIndexError("search index chunkId 중복")
    if {chunk["documentId"] for chunk in chunks} != {document["documentId"] for document in public_documents}:
        raise WikiIndexError("search index 문서 관계 불일치")

    write_json(generated_root / "index.json", index)
    write_json(generated_root / "documentContents.json", contents)
    write_json(generated_root / "searchIndex.json", search_index)
    write_json(cache_path, {"entries": new_cache})
    write_json(DATA_TARGET / "index.json", index)
    write_json(DATA_TARGET / "documentContents.json", contents)
    write_json(DATA_TARGET / "searchIndex.json", search_index)

    if PUBLIC_TARGET.exists():
        shutil.rmtree(PUBLIC_TARGET)
    for document in documents:
        destination = PUBLIC_TARGET / document["file"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(document["_sourcePath"], destination)

    print(f"Source: {source_root}")
    print(f"Documents: {len(public_documents)} / CURRENT: {sum(item['status'] == 'CURRENT' for item in public_documents)}")
    print(f"Version groups: {len(version_groups)}")
    print(f"Search chunks: {len(chunks)}")
    print(f"Extraction cache: {cache_hits} hit(s), {len(documents) - cache_hits} parsed")
    print(f"Generated: {generated_root}")
    return index


def main() -> None:
    parser = argparse.ArgumentParser(description="iWAZ 위키 metadata 기반 인덱스 생성")
    parser.add_argument("source", nargs="?", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--migrate-legacy", action="store_true", help="기존 index.json에서 .meta.json을 최초 1회 생성")
    args = parser.parse_args()
    try:
        build_index(args.source, migrate=args.migrate_legacy)
    except WikiIndexError as error:
        raise SystemExit(f"위키 인덱싱 실패: {error}") from error


if __name__ == "__main__":
    main()
