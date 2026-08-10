from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import os
import re
import sys
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any


FILENAME_PATTERN = re.compile(
    r"^(?P<post_id>\d+)_(?P<date>20\d{2}-\d{2}-\d{2})_(?P<author>[^_]+)_(?P<title>.+)\.html$",
    re.IGNORECASE,
)
BLOCK_TAGS = {"p", "div", "li", "tr", "h1", "h2", "h3", "h4", "blockquote"}
SKIP_TAGS = {"script", "style", "svg", "noscript", "template"}
MIME_OVERRIDES = {
    ".hwp": "application/x-hwp",
    ".ppt": "application/vnd.ms-powerpoint",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}
CATEGORY_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("인사·노무", ("인사", "급여", "근태", "연차", "휴가", "퇴직", "채용", "근로", "출퇴근", "법정의무교육")),
    ("복지·행사", ("복지", "행사", "워크샵", "워크숍", "건강검진", "명절", "경조", "선물", "동호회")),
    ("규정·제도", ("규정", "제도", "지침", "내규", "윤리", "보안서약", "개인정보")),
    ("IT·보안", ("보안", "계정", "비밀번호", "메일", "레드마인", "redmine", "소프트웨어", "라이선스", "vpn")),
    ("장비·인프라", ("장비", "서버", "nas", "네트워크", "자산", "노트북", "모니터", "전산")),
    ("업무 가이드", ("가이드", "매뉴얼", "안내서", "신청 방법", "사용 방법", "작성법", "프로세스")),
    ("경영·협의", ("경영", "노사협의", "조직", "회의", "협의", "사업계획")),
]
CATEGORY_ORDER = ["IT·보안", "경영·협의", "규정·제도", "복지·행사", "업무 가이드", "인사·노무", "장비·인프라", "전사 공지"]
SUPPORTED_AUDIENCES = {"NEW_HIRE"}
AUDIENCE_CRITERIA: dict[str, tuple[str, ...]] = {
    "A_INITIAL_TARGET": ("신입", "신규 입사", "입사자", "온보딩", "입사 첫날", "입사 초기", "최초 사용", "초기 설정"),
    "B_BASIC_SYSTEM": ("그룹웨어", "다우오피스", "계정", "사내 시스템", "캘린더", "nas", "메신저", "outlook", "프린터", "화상회의"),
    "C_WORK_RULE": ("근무시간", "출퇴근", "연차", "반차", "초과근로", "연장근무", "휴가", "근태", "외근", "출장", "근무제"),
    "D_SECURITY_ASSET": ("계정 보안", "비밀번호", "정보보호", "정보유출", "dlp", "자산", "장비 반출", "개인정보", "보안 준수", "업무용 pc"),
    "E_REQUIRED_SETUP": ("법정의무교육", "필수 교육", "기본 교육", "사내 교육", "계정 설정", "장비 설정", "설치 안내", "사용방법"),
    "F_BASIC_ADMIN": ("급여", "증명서", "복리후생", "복지제도", "행정 절차", "전자결재"),
}
AUDIENCE_EXCLUSIONS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("일회성 행사", ("회식", "워크샵 일정", "워크숍 일정", "명절 선물", "봉사 참여", "벚꽃", "신년회", "휴무일", "샌드위치 휴일")),
    ("개별 인사 또는 경조", ("인사발령", "부고알림")),
    ("설문·의견 수렴", ("설문조사", "의견 수렴", "물어보살")),
    ("일시적 장애·점검", ("사용 중지", "도로 통제", "긴급 점검", "장애 공지")),
    ("전문 개발 도구", ("claude code 토큰", "개발 도구 토큰")),
)
TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("LEGAL-TRAINING", ("법정의무교육",)),
    ("PERSONNEL", ("인사발령", "인사 공지")),
    ("YEAR-END-TAX", ("연말정산",)),
    ("HOLIDAY", ("휴무", "공휴일", "대체휴일")),
    ("OVERTIME", ("연장근로", "시간외", "야근")),
    ("WORKWEEK", ("주 4.5", "근무제", "근무시간")),
    ("ASSET", ("자산조사", "장비조사", "자산 실사", "장비 현황 관리")),
    ("NAS", ("nas",)),
    ("ATTENDANCE", ("근태", "출퇴근")),
    ("LABOR-COUNCIL", ("노사협의",)),
]


class ArticleParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.skip_depth = 0
        self.in_body = False
        self.body_depth = -1
        self.in_article_header = False
        self.article_header_depth = -1
        self.in_title = False
        self.in_author = False
        self.in_date = False
        self.title_parts: list[str] = []
        self.author_parts: list[str] = []
        self.date_parts: list[str] = []
        self.blocks: list[str] = []
        self.current: list[str] = []

    @staticmethod
    def _attrs(attrs: list[tuple[str, str | None]]) -> dict[str, str]:
        return {key: value or "" for key, value in attrs}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.depth += 1
        attr = self._attrs(attrs)
        classes = set(attr.get("class", "").split())
        if tag in SKIP_TAGS:
            self.skip_depth += 1
        if attr.get("id") == "boardContent":
            self.in_body = True
            self.body_depth = self.depth
        if "article_header" in classes:
            self.in_article_header = True
            self.article_header_depth = self.depth
        if tag == "h1" and self.in_article_header:
            self.in_title = True
        if tag == "a" and "name" in classes:
            self.in_author = True
        if tag == "span" and "date" in classes:
            self.in_date = True
        if self.in_body and tag in BLOCK_TAGS:
            self._flush()
        if self.in_body and tag == "br":
            self._flush()

    def handle_endtag(self, tag: str) -> None:
        if self.in_body and tag in BLOCK_TAGS:
            self._flush()
        if tag == "h1":
            self.in_title = False
        if tag == "a":
            self.in_author = False
        if tag == "span":
            self.in_date = False
        if self.in_body and self.depth == self.body_depth:
            self._flush()
            self.in_body = False
        if self.in_article_header and self.depth == self.article_header_depth:
            self.in_article_header = False
        if tag in SKIP_TAGS and self.skip_depth:
            self.skip_depth -= 1
        self.depth -= 1

    def handle_data(self, data: str) -> None:
        if self.skip_depth:
            return
        value = re.sub(r"\s+", " ", data).strip()
        if not value:
            return
        if self.in_title:
            self.title_parts.append(value)
        if self.in_author:
            self.author_parts.append(value)
        if self.in_date:
            self.date_parts.append(value)
        if self.in_body:
            self.current.append(value)

    def _flush(self) -> None:
        text = re.sub(r"\s+", " ", " ".join(self.current)).strip()
        self.current.clear()
        if text and (not self.blocks or self.blocks[-1] != text):
            self.blocks.append(text)


@dataclass
class Extraction:
    text: str
    searchable: bool
    status: str


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Read an external company-board export and create a browser-safe wiki index.")
    parser.add_argument("--source", type=Path, help="External board export directory (or IWAZ_WIKI_SOURCE_DIR).")
    parser.add_argument("--output", type=Path, default=Path("public/wiki-data"), help="Generated index directory.")
    parser.add_argument("--audience-overrides", type=Path, default=Path("config/wiki/audience-overrides.json"), help="Manual audience decisions.")
    return parser.parse_args()


def load_audience_overrides(path: Path) -> dict[str, dict[str, Any]]:
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    overrides = data.get("overrides", {})
    if not isinstance(overrides, dict):
        raise ValueError("audience overrides must contain an overrides object")
    for document_id, decision in overrides.items():
        audiences = decision.get("audiences", []) if isinstance(decision, dict) else None
        priority = decision.get("onboardingPriority") if isinstance(decision, dict) else None
        if not isinstance(audiences, list) or any(value not in SUPPORTED_AUDIENCES for value in audiences):
            raise ValueError(f"unsupported audience override: {document_id}")
        if priority is not None and priority not in {1, 2, 3}:
            raise ValueError(f"invalid onboarding priority: {document_id}")
    return overrides


def analyze_new_hire_candidate(title: str, body: str, attachment_names: list[str], attachment_text: str) -> dict[str, Any]:
    haystack = re.sub(r"\s+", " ", f"{title}\n{body}\n{' '.join(attachment_names)}\n{attachment_text}").lower()
    matched = [criterion for criterion, keywords in AUDIENCE_CRITERIA.items() if any(keyword in haystack for keyword in keywords)]
    exclusions = [reason for reason, keywords in AUDIENCE_EXCLUSIONS if any(keyword in haystack for keyword in keywords)]
    automatic = len(matched) >= 2 and not exclusions
    return {
        "matchedCriteria": matched,
        "exclusionReasons": exclusions,
        "automaticCandidate": automatic,
        "needsAudienceReview": (len(matched) >= 2 and bool(exclusions)) or len(matched) == 1,
    }


def warn(message: str, warnings: list[str]) -> None:
    warnings.append(message)
    print(f"WARNING: {message}", file=sys.stderr)


def text_from_pdf(path: Path) -> str:
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        return "\n".join((page.extract_text() or "") for page in pdf.pages)


def text_from_docx(path: Path) -> str:
    from docx import Document
    document = Document(path)
    values = [paragraph.text for paragraph in document.paragraphs]
    for table in document.tables:
        values.extend(" | ".join(cell.text for cell in row.cells) for row in table.rows)
    return "\n".join(values)


def text_from_xlsx(path: Path) -> str:
    from openpyxl import load_workbook
    workbook = load_workbook(path, read_only=True, data_only=True)
    values: list[str] = []
    try:
        for sheet in workbook.worksheets[:20]:
            values.append(f"[{sheet.title}]")
            for row_index, row in enumerate(sheet.iter_rows(values_only=True)):
                if row_index >= 5000:
                    break
                cells = [str(value).strip() for value in row if value not in (None, "")]
                if cells:
                    values.append(" | ".join(cells[:50]))
    finally:
        workbook.close()
    return "\n".join(values)


def text_from_pptx(path: Path) -> str:
    from pptx import Presentation
    presentation = Presentation(path)
    values: list[str] = []
    for number, slide in enumerate(presentation.slides, 1):
        values.append(f"[슬라이드 {number}]")
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                values.append(shape.text.strip())
    return "\n".join(values)


def extract_attachment(path: Path) -> Extraction:
    extension = path.suffix.lower()
    if extension in {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}:
        return Extraction("", False, "METADATA_ONLY")
    if extension == ".zip":
        return Extraction("", False, "SKIPPED_ARCHIVE")
    if extension in {".exe", ".msi", ".bat", ".cmd", ".ps1"}:
        return Extraction("", False, "BLOCKED_SECURITY")
    if extension == ".hwp":
        return Extraction("", False, "UNSUPPORTED_HWP")
    if extension == ".ppt":
        return Extraction("", False, "UNSUPPORTED_LEGACY_FORMAT")
    extractors = {".pdf": text_from_pdf, ".docx": text_from_docx, ".xlsx": text_from_xlsx, ".pptx": text_from_pptx}
    extractor = extractors.get(extension)
    if not extractor:
        return Extraction("", False, "UNSUPPORTED")
    try:
        text = re.sub(r"\n{3,}", "\n\n", extractor(path)).strip()
        return Extraction(text, bool(text), "EXTRACTED" if text else "EMPTY")
    except Exception as error:  # one damaged attachment must not stop the ingestion
        return Extraction("", False, f"FAILED: {type(error).__name__}")


def infer_category(title: str, body: str) -> str:
    haystack = f"{title} {body}".lower()
    for category, keywords in CATEGORY_RULES:
        if any(keyword.lower() in haystack for keyword in keywords):
            return category
    return "전사 공지"


def infer_department(title: str, body: str) -> str:
    haystack = f"{title} {body}".lower()
    rules = [
        ("인사운영", ("인사", "급여", "근태", "연차", "채용", "노무")),
        ("IT지원", ("서버", "nas", "네트워크", "계정", "보안", "장비", "전산")),
        ("경영기획", ("경영", "사업계획", "노사협의")),
        ("조직문화", ("행사", "워크샵", "워크숍", "복지", "동호회")),
        ("경영지원", ("공지", "법인카드", "총무", "계약", "구매")),
    ]
    for department, keywords in rules:
        if any(keyword in haystack for keyword in keywords):
            return department
    return "담당 부서 미확인"


def topic_id(title: str, post_id: str) -> str:
    lowered = title.lower()
    for topic, keywords in TOPIC_RULES:
        if any(keyword.lower() in lowered for keyword in keywords):
            return topic
    return f"POST-{post_id}"


def keywords_for(title: str, body: str, category: str, department: str) -> list[str]:
    tokens = re.findall(r"[가-힣A-Za-z0-9]{2,}", f"{title} {body[:1500]}")
    counts = Counter(token.lower() for token in tokens if token not in {"대한", "관련", "안내", "공지", "합니다", "있습니다"})
    result = [title, category, department]
    result.extend(token for token, _ in counts.most_common(12))
    return list(dict.fromkeys(result))


def make_sections(blocks: list[str]) -> dict[str, Any]:
    content_blocks: list[dict[str, str]] = []
    for text in blocks:
        block_type = "bullet" if re.match(r"^(?:[-•·]|\d+[.)])\s*", text) else "paragraph"
        content_blocks.append({"type": block_type, "text": text})
    return {"sections": [{"title": "본문", "blocks": content_blocks or [{"type": "paragraph", "text": "본문 내용이 없습니다."}]}]}


def chunks(text: str, target: int = 850) -> list[str]:
    paragraphs = [part.strip() for part in re.split(r"\n+", text) if part.strip()]
    result: list[str] = []
    current = ""
    for paragraph in paragraphs:
        if current and len(current) + len(paragraph) + 1 > target:
            result.append(current)
            current = paragraph
        else:
            current = f"{current}\n{paragraph}".strip()
    if current:
        result.append(current)
    return result or [text[:target]]


def main() -> int:
    args = parse_args()
    source = (args.source or (Path(os.environ["IWAZ_WIKI_SOURCE_DIR"]) if os.environ.get("IWAZ_WIKI_SOURCE_DIR") else None))
    if source is None:
        print("IWAZ_WIKI_SOURCE_DIR or --source is required.", file=sys.stderr)
        return 2
    source = source.resolve()
    output = args.output.resolve()
    if not source.is_dir():
        print(f"Source directory does not exist: {source}", file=sys.stderr)
        return 2
    if output == source or source in output.parents:
        print("Output must not be inside the read-only source directory.", file=sys.stderr)
        return 2
    try:
        audience_overrides = load_audience_overrides(args.audience_overrides.resolve())
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"Audience overrides are invalid: {error}", file=sys.stderr)
        return 2
    warnings: list[str] = []
    records: list[dict[str, Any]] = []
    audience_candidates: list[dict[str, Any]] = []
    contents: dict[str, Any] = {}
    attachment_texts: dict[str, str] = {}
    html_paths = sorted(source.glob("*.html"))
    for html_path in html_paths:
        match = FILENAME_PATTERN.match(html_path.name)
        if not match:
            warn(f"filename pattern mismatch: {html_path.name}", warnings)
            continue
        fields = match.groupdict()
        try:
            raw_html = html_path.read_text(encoding="utf-8", errors="replace")
            parser = ArticleParser()
            parser.feed(raw_html)
        except Exception as error:
            warn(f"HTML parse failed ({html_path.name}): {error}", warnings)
            continue
        title = re.sub(r"\s+", " ", " ".join(parser.title_parts)).strip() or fields["title"]
        title = re.sub(r"\s*\[\d+\]\s*$", "", title).strip()
        author = re.sub(r"\s+", " ", " ".join(parser.author_parts)).strip() or fields["author"]
        date_text = " ".join(parser.date_parts)
        published = (re.search(r"20\d{2}[-./]\d{2}[-./]\d{2}", date_text) or re.search(r"20\d{2}-\d{2}-\d{2}", fields["date"]))
        published_at = published.group(0).replace(".", "-").replace("/", "-") if published else fields["date"]
        body = "\n".join(parser.blocks).strip()
        category = infer_category(title, body)
        department = infer_department(title, body)
        document_id = f"POST-{fields['post_id']}"
        attachment_dir = html_path.with_suffix("")
        attachments: list[dict[str, Any]] = []
        searchable_attachment_text: list[str] = []
        if attachment_dir.is_dir():
            for ordinal, attachment_path in enumerate(sorted(path for path in attachment_dir.iterdir() if path.is_file()), 1):
                extraction = extract_attachment(attachment_path)
                if extraction.status.startswith("FAILED"):
                    warn(f"attachment extraction failed ({attachment_path.relative_to(source)}): {extraction.status}", warnings)
                relative = attachment_path.relative_to(source).as_posix()
                extension = attachment_path.suffix.lower().lstrip(".")
                mime_type = MIME_OVERRIDES.get(attachment_path.suffix.lower()) or mimetypes.guess_type(attachment_path.name)[0] or "application/octet-stream"
                attachment_id = f"{document_id}-ATT-{ordinal:03d}"
                attachments.append({
                    "attachmentId": attachment_id,
                    "name": attachment_path.name,
                    "extension": extension,
                    "mimeType": mime_type,
                    "size": attachment_path.stat().st_size,
                    "relativeSourcePath": relative,
                    "searchable": extraction.searchable,
                    "textExtractionStatus": extraction.status,
                })
                if extraction.text:
                    searchable_attachment_text.append(f"[첨부파일: {attachment_path.name}]\n{extraction.text}")
        source_hash = hashlib.sha256(html_path.read_bytes()).hexdigest()
        summary = next((block for block in parser.blocks if len(block) >= 20), parser.blocks[0] if parser.blocks else title)[:220]
        audience_analysis = analyze_new_hire_candidate(
            title,
            body,
            [attachment["name"] for attachment in attachments],
            "\n\n".join(searchable_attachment_text),
        )
        manual_decision = audience_overrides.get(document_id)
        audiences = list(manual_decision["audiences"]) if manual_decision is not None else (["NEW_HIRE"] if audience_analysis["automaticCandidate"] else [])
        onboarding_priority = manual_decision.get("onboardingPriority") if manual_decision is not None else (max(1, 5 - len(audience_analysis["matchedCriteria"])) if audiences else None)
        record = {
            "documentId": document_id,
            "sourcePostId": fields["post_id"],
            "versionGroupId": topic_id(title, fields["post_id"]),
            "title": title,
            "category": category,
            "audiences": audiences,
            **({"onboardingPriority": onboarding_priority} if onboarding_priority is not None else {}),
            "year": int(published_at[:4]),
            "version": "1.0",
            "status": "CURRENT",
            "department": department,
            "author": author,
            "publishedAt": published_at,
            "effectiveAt": published_at,
            "supersedesId": None,
            "keywords": keywords_for(title, body, category, department),
            "summary": summary,
            "extractedText": body,
            "changeNote": "전사 게시판 원문 등록",
            "independent": True,
            "sourceHtmlPath": html_path.relative_to(source).as_posix(),
            "fileSizeBytes": html_path.stat().st_size,
            "sha256": source_hash,
            "attachments": attachments,
            "sourceProvenance": "승인된 전사 게시판 내보내기",
        }
        records.append(record)
        audience_candidates.append({
            "documentId": document_id,
            "title": title,
            "category": category,
            **audience_analysis,
            "manualOverride": manual_decision is not None,
            "finalAudiences": audiences,
            **({"onboardingPriority": onboarding_priority} if onboarding_priority is not None else {}),
        })
        contents[document_id] = make_sections(parser.blocks)
        attachment_texts[document_id] = "\n\n".join(searchable_attachment_text)

    groups: dict[str, list[dict[str, Any]]] = {}
    for record in records:
        groups.setdefault(record["versionGroupId"], []).append(record)
    version_groups: list[dict[str, Any]] = []
    for group_id, versions in groups.items():
        versions.sort(key=lambda item: (item["publishedAt"], int(item["sourcePostId"])))
        previous: str | None = None
        for index, record in enumerate(versions):
            record["version"] = f"1.{index}"
            record["supersedesId"] = previous
            record["status"] = "CURRENT" if index == len(versions) - 1 else "SUPERSEDED"
            record["independent"] = len(versions) == 1
            record["changeNote"] = "전사 게시판 최신 공지" if record["status"] == "CURRENT" else "후속 공지로 대체됨"
            previous = record["documentId"]
        version_groups.append({
            "versionGroupId": group_id,
            "title": versions[-1]["title"],
            "versions": [item["documentId"] for item in versions],
            "currentId": versions[-1]["documentId"],
        })

    records.sort(key=lambda item: (item["publishedAt"], int(item["sourcePostId"])), reverse=True)
    years = sorted({record["year"] for record in records})
    generated_at = datetime.now(timezone.utc).isoformat()
    search_chunks: list[dict[str, Any]] = []
    for record in records:
        html_text = "\n".join(block["text"] for section in contents[record["documentId"]]["sections"] for block in section["blocks"] if "text" in block)
        full_text = f"{record['title']}\n{record['summary']}\n{html_text}\n{attachment_texts[record['documentId']]}".strip()
        for index, content in enumerate(chunks(full_text)):
            search_chunks.append({
                "chunkId": f"{record['documentId']}-CHUNK-{index + 1:03d}",
                **{key: record[key] for key in ("documentId", "versionGroupId", "title", "category", "audiences", "version", "status", "department", "year", "publishedAt", "effectiveAt", "keywords")},
                **({"onboardingPriority": record["onboardingPriority"]} if "onboardingPriority" in record else {}),
                "chunkIndex": index,
                "content": content,
            })
    dataset = {
        "name": "iWAZ Synapse 전사 게시판 지식 인덱스",
        "description": "승인된 전사 게시판 내보내기에서 생성한 위키 및 챗봇용 검색 인덱스",
        "generatedAt": generated_at,
        "years": years,
        "documentCount": len(records),
        "documentsPerYear": {str(year): sum(record["year"] == year for record in records) for year in years},
        "sourceKind": "external-company-board-export",
    }
    output.mkdir(parents=True, exist_ok=True)
    present_categories = {record["category"] for record in records}
    categories = [category for category in CATEGORY_ORDER if category in present_categories]
    (output / "index.json").write_text(json.dumps({"dataset": dataset, "categories": categories, "versionGroups": version_groups, "documents": records}, ensure_ascii=False, indent=2), encoding="utf-8")
    (output / "documentContents.json").write_text(json.dumps(contents, ensure_ascii=False, indent=2), encoding="utf-8")
    (output / "searchIndex.json").write_text(json.dumps({"generatedAt": generated_at, "documentCount": len(records), "chunkCount": len(search_chunks), "chunks": search_chunks}, ensure_ascii=False, indent=2), encoding="utf-8")
    (output / "audience-candidates.json").write_text(json.dumps({
        "generatedAt": generated_at,
        "documentCount": len(records),
        "automaticCandidateCount": sum(item["automaticCandidate"] for item in audience_candidates),
        "finalNewHireCount": sum("NEW_HIRE" in item["finalAudiences"] for item in audience_candidates),
        "documents": audience_candidates,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    report = {
        "generatedAt": generated_at,
        "sourceDirectoryConfigured": True,
        "scannedHtmlFiles": len(html_paths),
        "indexedDocuments": len(records),
        "attachmentCount": sum(len(record["attachments"]) for record in records),
        "searchableAttachmentCount": sum(attachment["searchable"] for record in records for attachment in record["attachments"]),
        "newHireDocumentCount": sum("NEW_HIRE" in record["audiences"] for record in records),
        "manualAudienceOverrideCount": sum(item["manualOverride"] for item in audience_candidates),
        "warnings": warnings,
    }
    (output / "ingestion-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if records else 1


if __name__ == "__main__":
    raise SystemExit(main())
