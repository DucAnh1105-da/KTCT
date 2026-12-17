#!/usr/bin/env python3
"""
Xây dựng dữ liệu cho website ôn tập KTCT từ:
  - 5 bộ quiz online (chương 2-6) đã tải về dạng JSON
  - 11 PDF CK KTCT 1-11 (đã trích xuất văn bản vào _extracted/KTCT)
  - PDF 3 (tài liệu tham khảo lý thuyết; không nhập câu tự luận vào ngân hàng)

Quy tắc:
  * Đáp án từ nguồn được ưu tiên; câu tự giải thủ công được giữ riêng với trạng thái suy_luyen.
  * Câu chưa thể kết luận được để answer = null và đánh dấu requiresReview.
  * Giữ nguyên nội dung gốc, chỉ chuẩn hóa khoảng trắng và tiền tố (C2/16).
"""
import json
import html
import os
import re
import shutil
import datetime
from collections import Counter

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS = os.path.dirname(BASE)
EXTRACTED = os.path.join(DOWNLOADS, "_extracted", "KTCT")
DATA = os.path.join(BASE, "src", "data")
REPORTS = os.path.join(BASE, "reports")
BACKUPS = os.path.join(BASE, "data", "backups")
os.makedirs(DATA, exist_ok=True)
os.makedirs(REPORTS, exist_ok=True)
os.makedirs(BACKUPS, exist_ok=True)


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(s or "")).strip()


def norm_key(s: str) -> str:
    """Khóa so khớp gần đúng: bỏ khoảng trắng, hoa/thường, ký hiệu phân cách."""
    s = clean(s).lower()
    s = re.sub(r"\(c\d+/\d+\)", "", s)
    s = re.sub(r"[^0-9a-zàáảãạăằắẳẵặèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờởỡửữùúủũụưừứửữỳýỷỹỵ\d]", "", s)
    return re.sub(r"\s+", "", s)


def parse_file1(path):
    """CK KTCT 1: 'Câu N: ...' + options a. b. c. d. + 'Chương N:'."""
    t = open(path, encoding="utf-8").read()
    ms = list(re.finditer(r"(?i)Câu\s*(\d+)\s*:", t))
    items, chapter = [], 0
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(t)
        chunk = t[m.end():end]
        cms = list(re.finditer(r"(?i)Chương\s*(\d+)\s*:", t[:m.start()]))
        if cms:
            chapter = int(cms[-1].group(1))
        om = list(re.finditer(r"(?m)^\s*([a-d])[.)]\s+", chunk))
        if not om:
            continue
        stem = chunk[: om[0].start()].strip()
        opts = {}
        for j, o in enumerate(om):
            oend = om[j + 1].start() if j + 1 < len(om) else len(chunk)
            opts[o.group(1)] = clean(chunk[o.end():oend])
        items.append({"no": int(m.group(1)), "chapter": chapter, "stem": clean(stem), "opts": opts, "expl": ""})
    return items


def parse_file2(path):
    """CK KTCT 2: đánh số 1. 2. ... + options a) b) c) d)."""
    lines = open(path, encoding="utf-8").read().splitlines()
    items, cur = [], None
    for line in lines:
        m = re.match(r"^\s*(\d{1,3})\.\s+(.*)$", line)
        if m:
            if cur:
                items.append(cur)
            cur = {"no": int(m.group(1)), "stem": m.group(2).strip(), "opts": {}, "expl": ""}
            continue
        om = re.match(r"^\s*([a-d])\)\s+(.*)$", line)
        if om and cur is not None:
            val = om.group(2).strip()
            parts = re.split(r"\s+([a-d])\)\s+", val)
            if len(parts) > 2:
                cur["opts"][om.group(1)] = parts[0].strip()
                for k in range(1, len(parts), 2):
                    cur["opts"][parts[k]] = parts[k + 1].strip()
            else:
                cur["opts"][om.group(1)] = val
            continue
        if cur is not None and line.strip():
            cur["stem"] += " " + line.strip()
    if cur:
        items.append(cur)
    return items


def parse_file5(path):
    """CK KTCT 5: 'Câu N:' + A.-D. + 'Giải Thích' (một số câu)."""
    t = re.sub(r"\s+", " ", open(path, encoding="utf-8").read().replace("\f", " "))
    ms = list(re.finditer(r"Câu\s*(\d+)\s*:", t))
    items = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(t)
        chunk, expl = t[m.end():end], ""
        em = re.search(r"(?i)Giải\s+Thích", chunk)
        if em:
            chunk, expl = chunk[: em.start()], chunk[em.end():]
        om = list(re.finditer(r"(?:\s|^)([ABCD])\.\s+", chunk))
        if not om:
            continue
        stem = chunk[: om[0].start()].strip(" :")
        opts = {}
        for j, o in enumerate(om):
            oend = om[j + 1].start() if j + 1 < len(om) else len(chunk)
            opts[o.group(1)] = clean(chunk[o.end():oend])
        items.append({"no": int(m.group(1)), "stem": clean(stem), "opts": opts, "expl": clean(expl)})
    return items


def parse_uk(path):
    """CK KTCT 6-11: 'Câu N:' + A.-D. + 'Mở Rộng' (giải thích)."""
    t = re.sub(r"\s+", " ", open(path, encoding="utf-8").read().replace("\f", " "))
    ms = list(re.finditer(r"Câu\s*(\d+)\s*:", t))
    items = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(t)
        chunk, expl = t[m.end():end], ""
        em = re.search(r"(?i)Mở\s+Rộng", chunk)
        if em:
            chunk, expl = chunk[: em.start()], chunk[em.end():]
        om = list(re.finditer(r"(?:\s|^)([ABCD])\.\s+", chunk))
        if not om:
            continue
        stem = chunk[: om[0].start()].strip(" :")
        opts = {}
        for j, o in enumerate(om):
            oend = om[j + 1].start() if j + 1 < len(om) else len(chunk)
            opts[o.group(1)] = clean(chunk[o.end():oend])
        items.append({"no": int(m.group(1)), "stem": clean(stem), "opts": opts, "expl": clean(expl)})
    return items


def parse_theory_source(path):
    """Trích xuất các chuyên đề lý thuyết từ tài liệu CK KTCT 3."""
    t = open(path, encoding="utf-8").read()
    ms = list(re.finditer(r"(?i)Câu\s*hỏi\s*(\d+)", t))
    items = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(t)
        block = t[m.end():end]
        lm = re.search(r"(?i)LỜI\s+GIẢI", block)
        if not lm:
            continue
        head = block[: lm.start()].strip()
        solution = block[lm.end():].strip()
        # head: 'Nội dung câu hỏi' có thể kèm số thứ tự; lấy đoạn đầu không quá 400 ký tự
        parts = [p.strip() for p in re.split(r"\n+", head) if p.strip()]
        title = parts[0] if parts else ""
        # bỏ các dòng mã nguồn/header nếu lọt vào
        title = re.sub(r"^(Câu\s*hỏi\s*\d+\s*)", "", title).strip()
        items.append({"no": int(m.group(1)), "stem": clean(title)[:600], "solution": clean(solution), "opts": {}})
    return items


def difficulty_for(stem: str) -> str:
    s = len(stem)
    if re.search(r"\b(tính|bằng|bao nhiêu|phân biệt)\b", stem, flags=re.I) and s > 140:
        return "vận dụng"
    if s > 160:
        return "thông hiểu"
    return "nhận biết"


def make_question(src_id, source_name, chapter, chapter_label, topic, item, qtype="single", page=None, url=None, code=None):
    opts = [item["opts"].get(k) or item["opts"].get(k.upper()) or "" for k in "abcd"]
    # giữ đúng 4 lựa chọn; nếu thiếu thì loại bỏ nhưng đánh dấu cần kiểm tra
    opts = [o for o in opts if o]
    answer = None
    if qtype == "single" and len(opts) >= 2:
        # quiz online có sẵn answer; hàm này chỉ dùng cho PDF
        answer = None
    return {
        "id": "",
        "sourceId": src_id,
        "chapter": str(chapter),
        "chapterLabel": chapter_label,
        "topic": topic,
        "type": qtype,
        "difficulty": difficulty_for(item["stem"]),
        "question": item["stem"],
        "options": opts,
        "answer": answer,
        "explanation": clean(item.get("expl", "")),
        "solution": None,
        "source": {"name": source_name, "page": page, "url": url},
        "verified": False,
        "requiresReview": True,
        "answerStatus": "chua_co_dap_an",
        "code": code,
    }


def main():
    questions = []
    sources = []

    # ---------- Quiz online chương 2-6 ----------
    quiz_files = [
        ("SRC-Q2", "KTCT - Chương 2 (Wayground)", "2", "Chương 2", "quiz_ch2.json", None, "https://wayground.com/quiz/6816ffda324109c993f94a0b"),
        ("SRC-Q3", "KTCT - Chương 3 (Quizizz)", "3", "Chương 3", "quiz_ch3.json", None, "https://quizizz.com/quiz/681704119872c97be7b7dcaf"),
        ("SRC-Q4", "KTCT - Chương 4 (Quizizz)", "4", "Chương 4", "quiz_ch4.json", None, "https://quizizz.com/quiz/681704823b372a4b68f800f2"),
        ("SRC-Q5", "KTCT - Chương 5 (Quizizz)", "5", "Chương 5", "quiz_ch5.json", None, "https://quizizz.com/quiz/681704e84671b89916156599"),
        ("SRC-Q6", "KTCT - Chương 6 (Quizizz)", "6", "Chương 6", "quiz_ch6.json", None, "https://quizizz.com/quiz/68170534254a3a1b54a64a17"),
    ]
    for src_id, name, ch, label, fname, _, url in quiz_files:
        path = os.path.join(EXTRACTED, fname)
        if not os.path.exists(path):
            continue
        raw = json.load(open(path, encoding="utf-8"))
        for i, q in enumerate(raw, 1):
            s = q.get("structure", {})
            stem = clean(s.get("query", {}).get("text", ""))
            code = None
            cm = re.match(r"^\(C(\d)/(\d+)\)\s*", stem)
            if cm:
                code = cm.group(0)
                stem = clean(stem[cm.end():])
            opts = [clean(o.get("text", "")) for o in s.get("options", [])]
            ans = s.get("answer")
            if not stem or len(opts) < 2:
                continue
            if ans is not None and (ans < 0 or ans >= len(opts)):
                ans = None
            questions.append({
                "id": f"QT-CH{ch}-{i:03d}",
                "sourceId": src_id,
                "chapter": ch,
                "chapterLabel": label,
                "topic": f"Chương {ch}",
                "type": "single",
                "difficulty": difficulty_for(stem),
                "question": stem,
                "options": opts,
                "answer": ans,
                "explanation": clean(s.get("explain", {}).get("text", "")),
                "solution": None,
                "source": {"name": name, "page": None, "url": url},
                "verified": ans is not None,
                "requiresReview": ans is None,
                "answerStatus": "co_dap_an" if ans is not None else "chua_co_dap_an",
                "code": code,
            })
        sources.append({
            "id": src_id, "name": name, "type": "Quiz online",
            "path": url, "pages": None, "questions": len(raw),
            "status": "Đã trích xuất", "notes": "Công khai, không cần đăng nhập; có đáp án, phần lớn chưa có giải thích.",
            "url": url,
        })

    # ---------- PDF CK KTCT 1 ----------
    p1 = parse_file1(os.path.join(EXTRACTED, "CK_KTCT_1.txt"))
    for i, it in enumerate(p1, 1):
        q = make_question("SRC-PDF1", "CK KTCT 1.pdf", it["chapter"], f"Chương {it['chapter']}", f"Chương {it['chapter']}", it, page=it["no"])
        q["id"] = f"PDF-CH1-{i:03d}"
        questions.append(q)
    sources.append({"id": "SRC-PDF1", "name": "CK KTCT 1.pdf", "type": "PDF", "path": r"C:\Users\admin\Downloads\CK KTCT 1.pdf", "pages": 13, "questions": len(p1), "status": "Đã trích xuất", "notes": "60 câu, các chương 1-6; chưa có đáp án/giải thích.", "url": None})

    # ---------- PDF CK KTCT 2 ----------
    p2 = parse_file2(os.path.join(EXTRACTED, "CK_KTCT_2.txt"))
    for i, it in enumerate(p2, 1):
        q = make_question("SRC-PDF2", "CK KTCT 2.pdf", "Chưa phân loại", "Chưa phân loại", "Giá trị - tiền tệ", it, page=it["no"])
        q["id"] = f"PDF-CH2-{i:03d}"
        questions.append(q)
    sources.append({"id": "SRC-PDF2", "name": "CK KTCT 2.pdf", "type": "PDF", "path": r"C:\Users\admin\Downloads\CK KTCT 2.pdf", "pages": 27, "questions": len(p2), "status": "Đã trích xuất", "notes": "150 câu về sản xuất hàng hóa, giá trị, giá trị thặng dư, tiền tệ; chưa có đáp án.", "url": None})

    # ---------- PDF CK KTCT 3 (chỉ dùng làm tài liệu lý thuyết) ----------
    p3 = parse_theory_source(os.path.join(EXTRACTED, "CK_KTCT_3.txt"))
    chapter_map = {1: "1", 2: "2", 3: "3", 4: "4", 5: "6"}
    sources.append({"id": "SRC-PDF3", "name": "CK KTCT 3.pdf", "type": "PDF", "path": "CK KTCT 3.pdf", "pages": 24, "questions": 0, "status": "Tài liệu tham khảo lý thuyết", "notes": "Không nhập 5 câu tự luận vào ngân hàng trắc nghiệm; nội dung vẫn được dùng cho phần lý thuyết.", "url": None})

    # ---------- PDF CK KTCT 5 ----------
    p5 = parse_file5(os.path.join(EXTRACTED, "CK_KTCT_5.txt"))
    for i, it in enumerate(p5, 1):
        q = make_question("SRC-PDF5", "CK KTCT 5.pdf", "1", "Chương 1", "Bài tập nhỏ", it, page=i)
        q["id"] = f"PDF-P5-{i:03d}"
        questions.append(q)
    sources.append({"id": "SRC-PDF5", "name": "CK KTCT 5.pdf", "type": "PDF", "path": r"C:\Users\admin\Downloads\CK KTCT 5.pdf", "pages": 18, "questions": len(p5), "status": "Đã trích xuất", "notes": "50 câu bài tập nhỏ; 12 câu có giải thích; chưa có đáp án.", "url": None})

    # ---------- PDF CK KTCT 6-11 ----------
    for i, ch in zip(range(6, 12), range(1, 7)):
        items = parse_uk(os.path.join(EXTRACTED, f"CK_KTCT_{i}.txt"))
        for j, it in enumerate(items, 1):
            q = make_question(f"SRC-PDF{i}", f"CK KTCT {i}.pdf", ch, f"Chương {ch}", f"Bài tập Chương {ch}", it, page=j)
            q["id"] = f"PDF-CH{ch}-{j:03d}"
            questions.append(q)
        sources.append({
            "id": f"SRC-PDF{i}", "name": f"CK KTCT {i}.pdf", "type": "PDF",
            "path": rf"C:\Users\admin\Downloads\CK KTCT {i}.pdf", "pages": {6: 4, 7: 9, 8: 8, 9: 5, 10: 4, 11: 5}[i],
            "questions": len(items), "status": "Đã trích xuất",
            "notes": f"{len(items)} câu bài tập Chương {ch}; có giải thích 'Mở Rộng' ở phần lớn câu; chưa có đáp án.",
            "url": None,
        })

    # ---------- gán ID cho câu còn thiếu ----------
    used = set()
    for q in questions:
        if not q["id"] or q["id"] in used:
            q["id"] = "QT-" + q["sourceId"] + "-" + str(len(used) + 1).zfill(4)
        used.add(q["id"])

    # ---------- loại bỏ trùng lặp chính xác (nếu có) ----------
    seen, unique = {}, []
    dup = []
    for q in questions:
        k = norm_key(q["question"])
        if k in seen:
            dup.append({"id": q["id"], "kept": seen[k], "reason": "nội dung trùng"})
        else:
            seen[k] = q["id"]
            unique.append(q)
    questions = unique

    # ---------- loại bỏ toàn bộ câu hỏi thuộc chủ đề địa tô ----------
    def normalized_text(value):
        import unicodedata
        text = unicodedata.normalize("NFD", str(value or "").lower())
        text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
        return re.sub(r"[^a-z0-9]", "", text)

    def contains_land_rent(value):
        if isinstance(value, dict):
            return any(contains_land_rent(v) for v in value.values())
        if isinstance(value, (list, tuple)):
            return any(contains_land_rent(v) for v in value)
        return "diato" in normalized_text(value)

    before_land_rent_filter = len(questions)
    questions = [q for q in questions if not contains_land_rent(q)]
    print(f"Removed {before_land_rent_filter - len(questions)} land-rent questions.")

    # ---------- preserve manually reasoned answers ----------
    # Keep reviewed-by-reasoning answer keys when rebuilding from unchanged source text.
    questions_path = os.path.join(DATA, "questions.json")
    if os.path.exists(questions_path):
        try:
            previous = json.load(open(questions_path, encoding="utf-8")).get("questions", [])
            previous_by_id = {q.get("id"): q for q in previous}
            preserved = 0
            for q in questions:
                old = previous_by_id.get(q.get("id"))
                if (
                    old
                    and q.get("answer") is None
                    and old.get("answer") is not None
                    and old.get("answerStatus") == "suy_luyen"
                    and q.get("question") == old.get("question")
                ):
                    # Preserve manually corrected options together with the inferred answer.
                    q["options"] = old.get("options", q.get("options", []))
                    q["answer"] = old["answer"]
                    q["explanation"] = old.get("explanation", "")
                    q["answerStatus"] = "suy_luyen"
                    q["verified"] = False
                    q["requiresReview"] = old.get("requiresReview", False)
                    preserved += 1
            if preserved:
                print(f"Preserved {preserved} manually reasoned answers.")
        except (OSError, json.JSONDecodeError, AttributeError):
            print("Warning: could not read previous question bank; inferred answers were not merged.")

    # ---------- thống kê ----------
    by_chapter = Counter(q["chapter"] for q in questions)
    by_type = Counter(q["type"] for q in questions)
    by_answer = Counter(q["answerStatus"] for q in questions)
    with_options = sum(1 for q in questions if len(q["options"]) >= 2)

    # ---------- theory: 5 chuyên đề từ CK KTCT 3 ----------
    theory = []
    for i, it in enumerate(p3, 1):
        theory.append({
            "id": f"TH-CH{chapter_map.get(i, '1')}",
            "chapter": chapter_map.get(i, "1"),
            "title": it["stem"][:300],
            "summary": clean(it["solution"])[:600],
            "content": [clean(it["solution"])],
            "source": {"name": "CK KTCT 3.pdf", "page": None, "url": None},
            "questionIds": [],
        })

    # ---------- sources ----------
    sources.append({
        "id": "SRC-PDF4", "name": "CK KTCT 4.pdf", "type": "PDF (bản xuất Google Forms)",
        "path": r"C:\Users\admin\Downloads\CK KTCT 4.pdf", "pages": 19, "questions": 0,
        "status": "Không đưa vào ngân hàng",
        "notes": "Khảo sát: là log phản hồi form (19 bản ghi), có câu hỏi/phương án nhưng không có đáp án và nội dung trùng với bộ câu hỏi khác; không nhập để tránh trùng lặp.",
        "url": None,
    })

    sources.append({
        "id": "SRC-LINK", "name": "Quiz ôn tập KTCT Cuối kì.pdf", "type": "PDF (danh sách link)",
        "path": r"C:\Users\admin\Downloads\Quiz ôn tập KTCT Cuối kì.pdf", "pages": 1, "questions": 0,
        "status": "Đã khảo sát", "notes": "Chứa 5 link quiz Chương 2-6; đã truy cập và tải dữ liệu qua từng link.",
        "url": None,
    })

    # ---------- write ----------
    questions_path = os.path.join(DATA, "questions.json")
    if os.path.exists(questions_path):
        stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        shutil.copy2(questions_path, os.path.join(BACKUPS, f"questions-{stamp}.json"))
    json.dump({"questions": questions, "meta": {
        "total": len(questions),
        "byChapter": dict(by_chapter),
        "byType": dict(by_type),
        "answerStatus": dict(by_answer),
        "withOptions": with_options,
        "duplicates": len(dup),
    }}, open(os.path.join(DATA, "questions.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(theory, open(os.path.join(DATA, "theory.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(sources, open(os.path.join(DATA, "sources.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---------- reports ----------
    lines = ["# Danh mục nguồn", "", "| ID | Tên | Loại | Số câu | Trạng thái | Ghi chú |", "|---|---|---|---|---|---|"]
    for s in sources:
        lines.append(f"| {s['id']} | {s['name']} | {s['type']} | {s['questions']} | {s['status']} | {s['notes']} |")
    lines += ["", f"Tổng câu hợp lệ: **{len(questions)}**", f"Trùng lặp: **{len(dup)}**"]
    open(os.path.join(REPORTS, "source_inventory.md"), "w", encoding="utf-8").write("\n".join(lines))

    audit = ["# Kết toán ngân hàng câu hỏi", "", f"- Tổng câu: {len(questions)}",
             f"- Có 2+ lựa chọn: {with_options}", f"- Trùng lặp bị loại: {len(dup)}",
             f"- Theo chương: {dict(by_chapter)}", f"- Theo dạng: {dict(by_type)}",
             f"- Trạng thái đáp án: {dict(by_answer)}", ""]
    audit += ["| ID | Chương | Dạng | Đáp án | Cần kiểm tra |", "|---|---|---|---|---|"]
    for q in questions[:20]:
        audit.append(f"| {q['id']} | {q['chapter']} | {q['type']} | {q['answer']} | {q['requiresReview']} |")
    open(os.path.join(REPORTS, "question_audit.md"), "w", encoding="utf-8").write("\n".join(audit))

    print(json.dumps({"total": len(questions), "byChapter": dict(by_chapter), "byType": dict(by_type), "answerStatus": dict(by_answer), "duplicates": len(dup)}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
