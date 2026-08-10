from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("ingest_company_wiki.py")


class CompanyWikiIngestionTest(unittest.TestCase):
    def test_indexes_article_and_never_executes_or_copies_attachments(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "approved-source"
            output = root / "generated"
            source.mkdir()
            article = source / "123_2026-08-10_홍길동_장비 점검 안내.html"
            article.write_text("""<!doctype html><html><body>
              <h1 class="approval_print_title">댓글</h1>
              <div class="article_header"><h1>전사 장비 점검 안내 <span>[2]</span></h1>
                <a class="name">홍길동</a><span class="date">2026-08-10 09:00</span></div>
              <div id="boardContent"><p>노트북과 서버의 자산 번호 및 위치를 확인해 주세요.</p></div>
            </body></html>""", encoding="utf-8")
            attachments = article.with_suffix("")
            attachments.mkdir()
            executable = attachments / "점검도구.exe"
            executable.write_bytes(b"this file must never be executed")
            archive = attachments / "참고자료.zip"
            archive.write_bytes(b"not opened recursively")
            overrides = root / "audience-overrides.json"
            overrides.write_text(json.dumps({"overrides": {"POST-123": {"audiences": ["NEW_HIRE"], "onboardingPriority": 2}}}, ensure_ascii=False), encoding="utf-8")
            before = {path.relative_to(source).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest() for path in source.rglob("*") if path.is_file()}

            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--source", str(source), "--output", str(output), "--audience-overrides", str(overrides)],
                check=False, capture_output=True, text=True, timeout=30,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            index = json.loads((output / "index.json").read_text(encoding="utf-8"))
            document = index["documents"][0]
            self.assertEqual(document["title"], "전사 장비 점검 안내")
            self.assertEqual(document["author"], "홍길동")
            self.assertEqual(document["audiences"], ["NEW_HIRE"])
            self.assertEqual(document["onboardingPriority"], 2)
            self.assertFalse(Path(document["sourceHtmlPath"]).is_absolute())
            statuses = {item["extension"]: item["textExtractionStatus"] for item in document["attachments"]}
            self.assertEqual(statuses, {"exe": "BLOCKED_SECURITY", "zip": "SKIPPED_ARCHIVE"})
            self.assertFalse(any(path.suffix in {".exe", ".zip", ".html"} for path in output.rglob("*")))
            after = {path.relative_to(source).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest() for path in source.rglob("*") if path.is_file()}
            self.assertEqual(before, after)
            candidates = json.loads((output / "audience-candidates.json").read_text(encoding="utf-8"))
            self.assertTrue(candidates["documents"][0]["manualOverride"])
            self.assertEqual(candidates["documents"][0]["finalAudiences"], ["NEW_HIRE"])

    def test_filename_failure_warns_without_stopping_valid_documents(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "source"
            output = root / "output"
            source.mkdir()
            (source / "invalid.html").write_text("<div id='boardContent'>invalid</div>", encoding="utf-8")
            (source / "124_2026-08-10_담당자_정상 공지.html").write_text(
                "<div class='article_header'><h1>정상 공지</h1><a class='name'>담당자</a><span class='date'>2026-08-10</span></div><div id='boardContent'><p>정상 본문입니다.</p></div>",
                encoding="utf-8",
            )
            result = subprocess.run([sys.executable, str(SCRIPT), "--source", str(source), "--output", str(output)], check=False, capture_output=True, text=True, timeout=30)
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads((output / "ingestion-report.json").read_text(encoding="utf-8"))
            self.assertEqual(report["scannedHtmlFiles"], 2)
            self.assertEqual(report["indexedDocuments"], 1)
            self.assertTrue(any("filename pattern mismatch" in warning for warning in report["warnings"]))


if __name__ == "__main__":
    unittest.main()
