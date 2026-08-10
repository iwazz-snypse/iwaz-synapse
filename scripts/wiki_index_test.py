from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from reportlab.pdfgen import canvas

import wiki_index


def make_pdf(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(path))
    lines = [
        "1. Purpose", "This document explains remote work security.",
        "2. Rules", "- Use an approved device.",
        "3. Steps", "1) Check the device before connecting.",
        "4. Changes", "Initial version.",
        "5. Checklist", "- Confirm access is protected.",
    ]
    y = 800
    for line in lines:
        pdf.drawString(72, y, line)
        y -= 24
    pdf.save()


def make_meta(path: Path, **overrides: object) -> None:
    value = {
        "title": "재택근무 보안수칙",
        "category": "사내 규정",
        "department": "정보보안팀",
        "version": "1.0",
        "publishedAt": "2026-08-01",
        "effectiveAt": "2026-08-10",
        "versionGroupId": "RULE-REMOTE",
        "supersedesId": None,
        "keywords": ["재택근무", "보안", "기기"],
    }
    value.update(overrides)
    path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")


class WikiIndexTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name) / "wiki-data"
        self.year = self.root / "source" / "2026"
        self.pdf = self.year / "RULE-REMOTE-2026-1.0_remote_work_v1.0.pdf"
        make_pdf(self.pdf)
        make_meta(self.pdf.with_suffix(".meta.json"))
        self.original_data_target = wiki_index.DATA_TARGET
        self.original_public_target = wiki_index.PUBLIC_TARGET
        wiki_index.DATA_TARGET = Path(self.temp.name) / "app-data"
        wiki_index.PUBLIC_TARGET = Path(self.temp.name) / "public-data"

    def tearDown(self) -> None:
        wiki_index.DATA_TARGET = self.original_data_target
        wiki_index.PUBLIC_TARGET = self.original_public_target
        self.temp.cleanup()

    def test_new_pdf_and_metadata_are_indexed_without_code_changes(self) -> None:
        index = wiki_index.build_index(self.root)
        self.assertEqual(index["dataset"]["documentCount"], 1)
        self.assertEqual(index["documents"][0]["documentId"], "RULE-REMOTE-2026-1.0")
        self.assertEqual(index["documents"][0]["status"], "CURRENT")
        search = json.loads((wiki_index.DATA_TARGET / "searchIndex.json").read_text(encoding="utf-8"))
        self.assertEqual(search["documentCount"], 1)
        self.assertIn("remote work security", search["chunks"][0]["content"].lower())
        self.assertTrue((wiki_index.PUBLIC_TARGET / "2026" / self.pdf.name).is_file())

    def test_second_run_reuses_sha256_extraction_cache(self) -> None:
        wiki_index.build_index(self.root)
        cache_before = (self.root / "generated" / "extraction-cache.json").read_text(encoding="utf-8")
        wiki_index.build_index(self.root)
        cache_after = (self.root / "generated" / "extraction-cache.json").read_text(encoding="utf-8")
        self.assertEqual(cache_before, cache_after)

    def test_sanitized_html_preserves_callouts_lists_and_tables(self) -> None:
        self.pdf.unlink()
        self.pdf.with_suffix(".meta.json").unlink()
        html_path = self.year / "RULE-REMOTE-2026-1.0_remote_work_v1.0.html"
        html_path.write_text(
            '<article><aside><strong>필수 확인</strong> 승인된 장비만 사용합니다.</aside>'
            '<section><h2>주요 내용</h2><p>접속 전 보안 상태를 확인합니다.</p>'
            '<ol><li>장비를 확인합니다.</li><li>접속 기록을 남깁니다.</li></ol>'
            '<table><thead><tr><th>구분</th><th>기준</th></tr></thead>'
            '<tbody><tr><td>접속</td><td>보호 연결</td></tr></tbody></table></section></article>',
            encoding="utf-8",
        )
        make_meta(html_path.with_suffix(".meta.json"), attachments=["보안 점검표.pdf"])
        index = wiki_index.build_index(self.root)
        document = index["documents"][0]
        content = json.loads((wiki_index.DATA_TARGET / "documentContents.json").read_text(encoding="utf-8"))[document["documentId"]]
        blocks = [block for section in content["sections"] for block in section["blocks"]]
        self.assertEqual(document["mimeType"], "text/html")
        self.assertEqual(document["attachments"], ["보안 점검표.pdf"])
        self.assertIn("callout", [block["type"] for block in blocks])
        self.assertIn("step", [block["type"] for block in blocks])
        self.assertEqual(next(block for block in blocks if block["type"] == "table")["rows"], [["접속", "보호 연결"]])
        self.assertTrue((wiki_index.PUBLIC_TARGET / "2026" / html_path.name).is_file())

    def test_invalid_category_stops_generation(self) -> None:
        make_meta(self.pdf.with_suffix(".meta.json"), category="전체")
        with self.assertRaisesRegex(wiki_index.WikiIndexError, "허용되지 않은 카테고리"):
            wiki_index.build_index(self.root)

    def test_missing_metadata_stops_generation(self) -> None:
        self.pdf.with_suffix(".meta.json").unlink()
        with self.assertRaisesRegex(wiki_index.WikiIndexError, "메타데이터 누락"):
            wiki_index.build_index(self.root)

    def test_invalid_date_stops_generation(self) -> None:
        make_meta(self.pdf.with_suffix(".meta.json"), effectiveAt="2026-02-30")
        with self.assertRaisesRegex(wiki_index.WikiIndexError, "유효하지 않은 날짜"):
            wiki_index.build_index(self.root)

    def test_duplicate_group_version_stops_generation(self) -> None:
        duplicate = self.year / "RULE-REMOTE-2026-1.0_duplicate.pdf"
        make_pdf(duplicate)
        make_meta(duplicate.with_suffix(".meta.json"))
        with self.assertRaisesRegex(wiki_index.WikiIndexError, "documentId 중복"):
            wiki_index.build_index(self.root)


if __name__ == "__main__":
    unittest.main()
