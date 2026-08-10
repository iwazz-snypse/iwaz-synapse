from __future__ import annotations

import argparse
import html
import json
import re
import zipfile
from html.parser import HTMLParser
from pathlib import Path


DEFAULT_ARCHIVE = Path.home() / "Downloads" / "(주)아이와즈_게시판_2024-2026" / "전사게시판" / "전사 공지.zip"
DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "tmp" / "sanitized-wiki"


DOCUMENTS = [
    # 2024
    dict(prefix="1587046_", title="성과관리체계 구축을 위한 전 직원 설문 안내", category="사내 공지", department="경영기획팀", group="NOTICE-PERFORMANCE-2024", version="1.0", keywords=["성과관리", "설문", "참여"], layout="survey"),
    dict(prefix="1608188_", title="휴일·야간 근무 신청 및 승인 절차", category="업무 매뉴얼", department="인재운영팀", group="WORK-OVERTIME", version="1.0", keywords=["연장근무", "휴일근무", "승인"], layout="manual"),
    dict(prefix="1636226_", title="2024년 법정의무교육 실시 안내", category="경영지원", department="인재운영팀", group="HR-LEGAL-TRAINING", version="1.0", keywords=["법정의무교육", "교육", "이수"], layout="attachment"),
    dict(prefix="1636921_", title="복지·근무 제도 운영지침 모음", category="사내 규정", department="인재운영팀", group="RULE-BENEFIT-2024", version="1.0", keywords=["운영지침", "복지", "근무제도"], layout="attachment"),
    dict(prefix="1643140_", title="일터혁신 컨설팅 참여 협조 안내", category="사내 공지", department="경영기획팀", group="NOTICE-INNOVATION-2024", version="1.0", keywords=["일터혁신", "컨설팅", "협조"], layout="notice"),
    dict(prefix="1644848_", title="사내 동아리 설립 제안서 접수 안내", category="경영지원", department="조직문화팀", group="GA-CLUB-2024", version="1.0", keywords=["사내동아리", "제안서", "접수"], layout="manual"),
    dict(prefix="1660853_", title="그룹웨어 메일 Outlook 연결 방법", category="업무 매뉴얼", department="IT지원팀", group="MANUAL-OUTLOOK-2024", version="1.0", keywords=["그룹웨어", "메일", "Outlook"], layout="manual"),
    dict(prefix="1660861_", title="회의실 화상회의 음향 장비 설정 방법", category="인프라·장비", department="IT지원팀", group="INFRA-MEETING-2024", version="1.0", keywords=["회의실", "화상회의", "음향장비"], layout="manual"),
    dict(prefix="1691104_", title="사내 프린터 설치 안내", category="인프라·장비", department="IT지원팀", group="INFRA-PRINTER-2024", version="1.0", keywords=["프린터", "설치", "드라이버"], layout="attachment"),
    dict(prefix="1691130_", title="2024년 업무 장비 현황 점검 안내", category="인프라·장비", department="IT지원팀", group="INFRA-ASSET-AUDIT", version="1.0", keywords=["장비", "자산", "현황점검"], layout="table"),
    # 2025
    dict(prefix="1727629_", title="RedMine 업무 등록 및 활용 권고사항", category="업무 매뉴얼", department="업무혁신팀", group="MANUAL-REDMINE-2025", version="1.0", keywords=["RedMine", "업무등록", "프로젝트"], layout="manual"),
    dict(prefix="1729864_", title="NAS 자료 저장 및 운영 원칙", category="인프라·장비", department="IT지원팀", group="INFRA-NAS-2025", version="1.0", keywords=["NAS", "자료저장", "백업"], layout="table"),
    dict(prefix="1730799_", title="의무근무시간 준수 및 근태 기록 안내", category="사내 규정", department="인재운영팀", group="RULE-ATTENDANCE-2025", version="1.0", keywords=["의무근무", "근태", "출퇴근"], layout="notice"),
    dict(prefix="1750926_", title="2025년 전사 워크숍 일정 안내", category="사내 공지", department="조직문화팀", group="NOTICE-WORKSHOP-2025", version="1.0", keywords=["워크숍", "일정", "참여"], layout="schedule"),
    dict(prefix="1755763_", title="그룹웨어를 활용한 장비 현황 관리 안내", category="인프라·장비", department="IT지원팀", group="INFRA-ASSET-AUDIT", version="1.1", supersedes="INFRA-ASSET-AUDIT-2024-1.0", keywords=["장비관리", "그룹웨어", "자산"], layout="manual"),
    dict(prefix="1756762_", title="효율적인 업무 관리를 위한 파트장 제도 안내", category="사내 공지", department="경영기획팀", group="NOTICE-PART-LEAD-2025", version="1.0", keywords=["파트장", "업무관리", "협업"], layout="notice"),
    dict(prefix="1765223_", title="임직원 복지제도 이용 안내", category="경영지원", department="인재운영팀", group="GA-BENEFIT-2025", version="1.0", keywords=["복지제도", "지원", "이용"], layout="table"),
    dict(prefix="1766609_", title="2025년 법정의무교육 실시 안내", category="경영지원", department="인재운영팀", group="HR-LEGAL-TRAINING", version="1.1", supersedes="HR-LEGAL-TRAINING-2024-1.0", keywords=["법정의무교육", "교육", "이수"], layout="attachment"),
    dict(prefix="1802701_", title="2026년 1월 전사 휴무일 안내", category="사내 공지", department="경영지원팀", group="NOTICE-HOLIDAY-2025", version="1.0", keywords=["전사휴무", "휴무일", "일정"], layout="schedule"),
    dict(prefix="1806744_", title="연장근무 신청서 작성 방법", category="업무 매뉴얼", department="인재운영팀", group="WORK-OVERTIME", version="1.1", supersedes="WORK-OVERTIME-2024-1.0", keywords=["연장근무", "신청서", "작성방법"], layout="manual"),
    # 2026
    dict(prefix="1475410206023344128_", title="연차·연장근무 그룹웨어 신청 방법", category="업무 매뉴얼", department="인재운영팀", group="WORK-OVERTIME", version="2.0", supersedes="WORK-OVERTIME-2025-1.1", keywords=["연차", "연장근무", "그룹웨어"], layout="attachment"),
    dict(prefix="1486217395621244928_", title="노사협의회 주요 논의사항 안내", category="사내 공지", department="경영지원팀", group="NOTICE-LMC-2026", version="1.0", keywords=["노사협의회", "논의사항", "공지"], layout="table"),
    dict(prefix="1488412713871781888_", title="봄맞이 사내 프로그램 운영 안내", category="사내 공지", department="조직문화팀", group="NOTICE-SPRING-2026", version="1.0", keywords=["사내행사", "봄", "참여"], layout="schedule"),
    dict(prefix="1493074812388585472_", title="사옥 인근 도로 통제 및 출퇴근 유의사항", category="사내 공지", department="경영지원팀", group="NOTICE-ROAD-2026", version="1.0", keywords=["도로통제", "출퇴근", "교통"], layout="callout"),
    dict(prefix="1493116214552330240_", title="사내 AI 업무 도구 사용 안내", category="업무 매뉴얼", department="업무혁신팀", group="MANUAL-AI-TOOL-2026", version="1.0", keywords=["AI도구", "업무활용", "보안"], layout="notice"),
    dict(prefix="1493147917144317952_", title="AI 개발 도구 토큰 효율 사용 가이드", category="업무 매뉴얼", department="개발지원팀", group="MANUAL-AI-TOKEN-2026", version="1.0", keywords=["AI개발도구", "토큰", "사용가이드"], layout="attachment"),
    dict(prefix="1504675287923953664_", title="2026년 법정의무교육 실시 안내", category="경영지원", department="인재운영팀", group="HR-LEGAL-TRAINING", version="2.0", supersedes="HR-LEGAL-TRAINING-2025-1.1", keywords=["법정의무교육", "교육", "이수"], layout="attachment"),
    dict(prefix="1515940895311040512_", title="주 4.5일제 도입 및 근무제도 변경 안내", category="사내 규정", department="인재운영팀", group="RULE-WORKWEEK-2026", version="1.0", keywords=["주4.5일제", "근무제도", "근로시간"], layout="table"),
    dict(prefix="1526749951831351296_", title="그룹웨어 외근·출장·회의 일정 등록 요령", category="업무 매뉴얼", department="업무혁신팀", group="MANUAL-CALENDAR-2026", version="1.0", keywords=["그룹웨어", "캘린더", "외근", "출장"], layout="manual"),
    dict(prefix="1526835413791092736_", title="2026년 전사 자산 및 장비 현황 조사", category="인프라·장비", department="IT지원팀", group="INFRA-ASSET-AUDIT", version="2.0", supersedes="INFRA-ASSET-AUDIT-2025-1.1", keywords=["자산조사", "장비현황", "담당자"], layout="table"),
]


class EditorTextExtractor(HTMLParser):
    BLOCK_TAGS = {"p", "div", "li", "tr", "h1", "h2", "h3", "br"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_editor = False
        self.depth = 0
        self.fragments: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        classes = (dict(attrs).get("class") or "").split()
        if not self.in_editor and "editor_view" in classes:
            self.in_editor = True
            self.depth = 1
            return
        if self.in_editor:
            self.depth += 1
            if tag in self.BLOCK_TAGS:
                self.fragments.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if not self.in_editor:
            return
        if tag in self.BLOCK_TAGS:
            self.fragments.append("\n")
        self.depth -= 1
        if self.depth <= 0:
            self.in_editor = False

    def handle_data(self, data: str) -> None:
        if self.in_editor:
            self.fragments.append(data)

    def lines(self) -> list[str]:
        values = []
        for line in "".join(self.fragments).splitlines():
            cleaned = re.sub(r"\s+", " ", html.unescape(line)).strip(" ·-\t")
            if cleaned and cleaned not in {"댓글", "첨부파일", "다운로드"}:
                values.append(cleaned)
        return values


def redact(value: str, author_names: set[str] | None = None) -> str:
    for name in author_names or set():
        value = value.replace(name, "담당자")
    value = re.sub(r"https?://\S+|www\.\S+", "[내부 링크 생략]", value, flags=re.I)
    value = re.sub(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", "[이메일 생략]", value)
    value = re.sub(r"(?:[A-Za-z]:\\|\\\\)[^\s<]+", "[내부 경로 생략]", value)
    value = re.sub(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", "[내부 주소 생략]", value)
    value = re.sub(r"\b0\d{1,2}[- )]?\d{3,4}[- ]?\d{4}\b", "[연락처 생략]", value)
    value = re.sub(r"[가-힣]+(?:시|도)\s+[가-힣]+(?:구|군)\s+[가-힣0-9-]+(?:로|길|동)(?:\s+\d+(?:-\d+)?(?:번지)?)?", "[상세 위치 생략]", value)
    value = re.sub(r"[가-힣]+동\s+\d+(?:-\d+)?번지", "[상세 위치 생략]", value)
    value = re.sub(r"(설명회\s*장소\s*:)\s*.+", r"\1 [사내 공지 장소]", value)
    value = re.sub(r"[가-힣]{2,4}(?:선임|책임|팀장|대표|이사|님)", "담당자", value)
    value = re.sub(r"\b(?:ID|아이디|계정|비밀번호|Password)\s*[:：]\s*\S+", "계정 정보: [생략]", value, flags=re.I)
    value = value.replace("담당자 부장", "담당 부서").replace("담당자 팀장", "담당 부서")
    if re.fullmatch(r"(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*._-])[A-Za-z\d!@#$%^&*._-]{6,}", value):
        return "[계정 정보 생략]"
    return re.sub(r"\s+", " ", value).strip()


def safe_attachment_names(entries: list[zipfile.ZipInfo], html_name: str) -> list[str]:
    folder = html_name[:-5] + "/"
    allowed = {".pdf", ".png", ".jpg", ".jpeg", ".docx", ".xlsx", ".pptx"}
    result = []
    for entry in entries:
        if entry.is_dir() or not entry.filename.startswith(folder):
            continue
        name = Path(entry.filename).name
        if Path(name).suffix.lower() not in allowed:
            continue
        result.append(redact(name).replace("샘플", "양식"))
    return result[:8]


def extract_date(filename: str) -> str:
    match = re.search(r"_(20\d{2}-\d{2}-\d{2})_", filename)
    if not match:
        raise RuntimeError(f"게시일을 찾을 수 없습니다: {filename}")
    return match.group(1)


def summarize(lines: list[str], title: str) -> str:
    candidates = [line for line in lines if len(line) >= 18 and title not in line]
    return (candidates[0][:150].rstrip("., ") + ".") if candidates else f"{title}의 대상, 일정과 확인사항을 정리한 전사 안내입니다."


def render_html(record: dict, lines: list[str], attachments: list[str], published_at: str) -> str:
    title = record["title"]
    summary = summarize(lines, title)
    content = lines[:14] or [summary]
    split = max(1, min(5, len(content) // 2))
    first, second = content[:split], content[split:]
    layout = record["layout"]
    pieces = [
        "<!doctype html>", '<html lang="ko"><head><meta charset="utf-8">',
        f"<title>{html.escape(title)}</title></head><body>",
        f'<article class="notice-document" data-layout="{layout}">',
        f"<header><p>{html.escape(record['category'])}</p><h1>{html.escape(title)}</h1>",
        f"<p>{html.escape(summary)}</p><time datetime=\"{published_at}\">{published_at}</time></header>",
    ]
    if layout in {"schedule", "callout", "notice", "survey"}:
        label = {"schedule": "일정 확인", "callout": "필수 확인", "notice": "안내", "survey": "참여 안내"}[layout]
        pieces.append(f"<aside><strong>{label}</strong> {html.escape(first[0])}</aside>")
        first = first[1:] or first
    pieces.append("<section><h2>주요 내용</h2>")
    if layout == "table":
        pieces.append("<table><thead><tr><th>구분</th><th>확인 내용</th></tr></thead><tbody>")
        for index, line in enumerate(content[:6], 1):
            pieces.append(f"<tr><td>항목 {index}</td><td>{html.escape(line)}</td></tr>")
        pieces.append("</tbody></table>")
    elif layout == "manual":
        pieces.append("<ol>")
        for line in content[:8]:
            pieces.append(f"<li>{html.escape(line)}</li>")
        pieces.append("</ol>")
    else:
        for line in first:
            pieces.append(f"<p>{html.escape(line)}</p>")
        if second:
            pieces.append("<ul>")
            for line in second[:7]:
                pieces.append(f"<li>{html.escape(line)}</li>")
            pieces.append("</ul>")
    pieces.append("</section>")
    if attachments:
        pieces.append("<section><h2>참고 첨부</h2><p>원본 첨부파일은 내부 보관하며, 공개 위키에는 파일명과 안내 내용만 제공합니다.</p><ul>")
        for attachment in attachments:
            pieces.append(f"<li>{html.escape(attachment)}</li>")
        pieces.append("</ul></section>")
    pieces.append("<section><h2>문의 및 확인</h2><p>세부 적용 여부는 담당 부서의 최신 안내를 기준으로 확인해 주세요.</p></section>")
    pieces.append("</article></body></html>")
    return "".join(pieces)


def rebuild(archive: Path, output: Path) -> None:
    source = output / "source"
    source.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as zipped:
        entries = zipped.infolist()
        html_entries = [entry for entry in entries if Path(entry.filename).suffix.lower() == ".html"]
        author_names = {
            match.group(1)
            for entry in html_entries
            if (match := re.search(r"_20\d{2}-\d{2}-\d{2}_([^_]+)_", Path(entry.filename).name))
        }
        created = []
        for record in DOCUMENTS:
            matches = [entry for entry in html_entries if Path(entry.filename).name.startswith(record["prefix"])]
            if len(matches) != 1:
                raise RuntimeError(f"공지 원문 선택 오류: {record['prefix']} ({len(matches)}건)")
            entry = matches[0]
            published_at = extract_date(Path(entry.filename).name)
            year = int(published_at[:4])
            parser = EditorTextExtractor()
            parser.feed(zipped.read(entry).decode("utf-8", "replace"))
            lines = [redact(line, author_names) for line in parser.lines()]
            lines = [line for line in lines if line and not re.search(r"댓글|작성자|조회수", line)]
            attachments = safe_attachment_names(entries, entry.filename)
            group_id = record["group"]
            document_id = f"{group_id}-{record['version']}" if group_id.endswith(f"-{year}") else f"{group_id}-{year}-{record['version']}"
            basename = f"{document_id}_{re.sub(r'[^0-9A-Za-z가-힣]+', '_', record['title']).strip('_')}_v{record['version']}"
            html_path = source / str(year) / f"{basename}.html"
            meta_path = source / str(year) / f"{basename}.meta.json"
            html_path.parent.mkdir(parents=True, exist_ok=True)
            html_path.write_text(render_html(record, lines, attachments, published_at), encoding="utf-8")
            meta = {
                "title": record["title"],
                "category": record["category"],
                "department": record["department"],
                "version": record["version"],
                "publishedAt": published_at,
                "effectiveAt": published_at,
                "versionGroupId": group_id,
                "supersedesId": record.get("supersedes"),
                "keywords": record["keywords"],
                "summary": summarize(lines, record["title"]),
                "changeNote": "전사 공지 아카이브 기준 비식별 정리",
                "independent": "supersedes" not in record and sum(item["group"] == group_id for item in DOCUMENTS) == 1,
                "isFictional": False,
                "attachments": attachments,
                "sourceProvenance": "SANITIZED_NOTICE_ARCHIVE",
            }
            meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            created.append({"documentId": document_id, "year": year, "layout": record["layout"], "attachments": len(attachments)})
    report = {
        "documents": len(created),
        "years": {str(year): sum(item["year"] == year for item in created) for year in (2024, 2025, 2026)},
        "layouts": {layout: sum(item["layout"] == layout for item in created) for layout in sorted({item["layout"] for item in created})},
        "attachmentReferences": sum(item["attachments"] for item in created),
        "privacy": "작성자·댓글·연락처·이메일·내부 URL·IP·계정정보 제거, 원본 첨부 미배포",
    }
    (output / "sanitization-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="전사 공지 ZIP을 공개 가능한 비식별 위키 원본으로 재구축")
    parser.add_argument("archive", nargs="?", type=Path, default=DEFAULT_ARCHIVE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    rebuild(args.archive, args.output)


if __name__ == "__main__":
    main()
