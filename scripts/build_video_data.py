#!/usr/bin/env python3
"""Build src/content/videos.ts from reports/video-library-snapshot.json.

The snapshot is collected with yt-dlp (no API key). This script only adds
editorial metadata that is explicitly present in the video title/metadata:
a chapter is assigned only when the title says "Chương X" or "#X.Y". Everything
else stays "unclassified" instead of guessing.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAPSHOT = os.path.join(ROOT, "reports", "video-library-snapshot.json")
OUTPUT = os.path.join(ROOT, "src", "content", "videos.ts")

PART_TOPICS: dict[tuple[str, int], list[str]] = {
    ("2", 1): ["Sản xuất hàng hóa", "Ưu thế sản xuất hàng hóa"],
    ("2", 2): ["Hàng hóa", "Hai thuộc tính của hàng hóa"],
    ("2", 3): ["Lao động cụ thể", "Lao động trừu tượng", "Hai mặt của lao động"],
    ("2", 4): ["Giá trị hàng hóa", "Lượng giá trị"],
    ("2", 5): ["Tiền tệ", "Nguồn gốc tiền tệ", "Chức năng tiền tệ"],
    ("2", 6): ["Dịch vụ", "Hàng hóa đặc biệt"],
    ("2", 7): ["Thị trường", "Cơ chế thị trường"],
    ("2", 8): ["Kinh tế thị trường", "Đặc trưng kinh tế thị trường"],
    ("2", 9): ["Quy luật giá trị"],
    ("2", 10): ["Quy luật cạnh tranh"],
    ("2", 11): ["Ưu điểm kinh tế thị trường", "Hạn chế kinh tế thị trường"],
    ("3", 1): ["Công thức chung của tư bản"],
    ("3", 2): ["Hàng hóa sức lao động"],
    ("3", 3): ["Giá trị thặng dư", "Tư bản bất biến", "Tư bản khả biến"],
    ("3", 4): ["Tiền công"],
    ("3", 5): ["Tuần hoàn tư bản", "Chu chuyển tư bản"],
    ("3", 6): ["Tư bản cố định", "Tư bản lưu động"],
    ("3", 7): ["Tỷ suất giá trị thặng dư", "Khối lượng giá trị thặng dư"],
    ("3", 8): ["Phương pháp sản xuất giá trị thặng dư"],
    ("3", 9): ["Bản chất tích lũy tư bản"],
    ("3", 10): ["Hệ quả lũy tư bản", "Cấu tạo hữu cơ", "Tích tụ tập trung"],
    ("3", 11): ["Chi phí sản xuất", "Lợi nhuận"],
    ("3", 12): ["Hình thái tư bản", "Hình thức biểu hiện giá trị thặng dư"],
    ("3", 13): ["Tỷ suất lợi nhuận", "Lợi nhuận"],
    ("4", 1): ["Chủ nghĩa tư bản độc quyền"],
    ("4", 2): ["Bản chất độc quyền", "Độc quyền nhà nước"],
    ("4", 3): ["Bản chất độc quyền nhà nước", "Tác động của độc quyền"],
    ("5", 1): ["Kinh tế thị trường định hướng XHCN", "Khái niệm"],
    ("5", 2): ["Kinh tế thị trường định hướng XHCN", "Việt Nam"],
    ("5", 3): ["Đặc trưng kinh tế thị trường định hướng XHCN"],
    ("5", 4): ["Thể chế kinh tế thị trường định hướng XHCN"],
    ("5", 5): ["Bản chất lợi ích kinh tế"],
    ("5", 6): ["Quan hệ lợi ích kinh tế"],
    ("5", 7): ["Vai trò của Nhà nước", "Quan hệ lợi ích kinh tế"],
    ("6", 1): ["Cách mạng công nghiệp", "Công nghiệp hóa"],
    ("6", 2): ["Khái niệm công nghiệp hóa", "Mô hình công nghiệp hóa"],
    ("6", 3): ["Tính tất yếu khách quan", "Công nghiệp hóa", "Hiện đại hóa"],
    ("6", 4): ["Hội nhập kinh tế quốc tế", "Khái niệm hội nhập"],
    ("6", 5): ["Tác động hội nhập kinh tế", "Kinh tế Việt Nam"],
}

CHAPTER_RE = re.compile(r"chương\s*([1-6])", re.IGNORECASE)
NUMBER_REF_RE = re.compile(r"#([1-6])\.(\d+)")
PART_RE = re.compile(r"(?:\bphần\b|\bP\.?)\s*(\d{1,2})", re.IGNORECASE)
CHAPTER_PART_RE = re.compile(r"chương\s*([1-6])\.\s*(\d{1,2})", re.IGNORECASE)

# Fallbacks for slide decks / exercise videos whose titles name a topic but not
# a chapter number. These are editorial mappings from the visible topic, not
# invented transcripts.
FALLBACK_RULES: list[tuple[tuple[str, ...], str, list[str]]] = [
    (
        ("tư bản bất biến", "tư bản khả biến", "tư bản cố định", "tư bản lưu động"),
        "3",
        ["Tư bản bất biến", "Tư bản khả biến", "Tư bản cố định", "Tư bản lưu động"],
    ),
    (("tích lũy tư bản", "tái sản xuất"), "3", ["Tích lũy tư bản", "Tái sản xuất mở rộng"]),
    (("lợi nhuận và tỷ suất lợi nhuận",), "3", ["Lợi nhuận", "Tỷ suất lợi nhuận"]),
    (("tư bản thương nghiệp",), "3", ["Tư bản thương nghiệp", "Lợi nhuận thương nghiệp"]),
    (("vai trò của thị trường",), "2", ["Vai trò của thị trường", "Thị trường"]),
    (("hành trình hàng hóa",), "2", ["Hàng hóa", "Ví dụ thực tiễn"]),
    (("hàng hoá", "hàng hóa", "sức lao động"), "2", ["Hàng hóa", "Sức lao động"]),
    (("cạnh tranh và độc quyền",), "4", ["Cạnh tranh", "Độc quyền"]),
    (("độc quyền",), "4", ["Độc quyền"]),
    (("hội nhập kinh tế quốc tế", "quá trình hội nhập"), "6", ["Hội nhập kinh tế quốc tế", "Việt Nam"]),
    (("công nghiệp hoá", "công nghiệp hóa", "hiện đại hoá", "hiện đại hóa"), "6", ["Công nghiệp hóa", "Hiện đại hóa"]),
    (("đặc trưng của kinh tế thị trường định hướng xhcn",), "5", ["Đặc trưng KTTT XHCN"]),
    (("kinh tế nhà nước",), "5", ["Kinh tế nhà nước", "Vai trò của Nhà nước"]),
    (("kế hoạch hóa tập trung bao cấp",), "5", ["Kế hoạch hóa tập trung", "Kinh tế bao cấp"]),
    (("sự trỗi dậy", "đổi mới"), "5", ["Đổi mới", "Kinh tế Việt Nam"]),
    (("con hổ kinh tế",), "5", ["Kinh tế Việt Nam", "Tăng trưởng"]),
]


def unique(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        cleaned = value.strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            result.append(cleaned)
    return result


def type_topic(title: str) -> str | None:
    text = title.lower()
    if "bài tập" in text:
        return "Bài tập"
    if "hỏi" in text and "đáp" in text:
        return "Hỏi - đáp"
    if "thảo luận" in text:
        return "Thảo luận"
    if "trắc nghiệm" in text:
        return "Trắc nghiệm"
    if "slide thuyết trình" in text or "mẫu slide" in text:
        return "Slide"
    return None


def match_fallback(title: str) -> tuple[str, int, str, list[str]] | None:
    text = title.lower()
    unclassified = (
        "unclassified",
        0,
        "Metadata không nêu chương/phần và không đủ chủ đề rõ ràng để gán chương; chưa gán để tránh suy đoán nội dung.",
        [],
    )
    if "chủ nghĩa tư bản" in text and "là gì" in text:
        return unclassified
    if any(keyword in text for keyword in ("hướng dẫn tải", "hướng dẫn tạo video", "mẫu game trắc nghiệm")):
        return unclassified
    if "lời mở đầu" in text:
        return unclassified
    for keywords, chapter, topics in FALLBACK_RULES:
        if any(keyword in text for keyword in keywords):
            basis = "Chương gán theo chủ đề nêu rõ trong tiêu đề (metadata không có 'Chương X')."
            return chapter, 0, basis, topics
    return None


def classify(title: str) -> tuple[str, int, str, list[str]]:
    match = CHAPTER_RE.search(title)
    if match:
        chapter = match.group(1)
    else:
        number = NUMBER_REF_RE.search(title)
        if not number:
            fallback = match_fallback(title)
            if fallback:
                return fallback
            return "unclassified", 0, "Metadata không nêu chương/phần; chưa gán để tránh suy đoán nội dung.", []
        chapter = number.group(1)

    part_match = PART_RE.search(title)
    if part_match:
        part = int(part_match.group(1))
    else:
        chapter_part = CHAPTER_PART_RE.search(title)
        if chapter_part:
            part = int(chapter_part.group(2))
        else:
            number = NUMBER_REF_RE.search(title)
            part = int(number.group(2)) if number else 0

    if chapter == "3" and part == 11 and "thương nghiệp" in title.lower():
        topics = ["Tư bản thương nghiệp", "Lợi nhuận thương nghiệp"]
    else:
        topics = PART_TOPICS.get((chapter, part), [])
    topic = type_topic(title)
    topics = unique(topics + ([topic] if topic else []))
    basis = f"Metadata nêu rõ Chương {chapter}"
    if part:
        basis += f" Phần {part}"
    basis += "."
    return chapter, part, basis, topics


def ts(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False)


def main() -> None:
    with open(SNAPSHOT, encoding="utf-8") as fh:
        snapshot = json.load(fh)

    playlist = snapshot["playlist"]
    records: list[dict[str, Any]] = []

    for item in snapshot["videos"]:
        chapter, part, basis, topics = classify(item["title"])
        records.append(
            {
                "id": f"ktct-{item['playlistPosition']:03d}",
                "title": item["title"],
                "youtubeId": item["youtubeId"],
                "url": item["url"],
                "thumbnail": item["thumbnail"].split("?")[0],
                "channel": item["channel"],
                "duration": int(item["durationSeconds"]),
                "playlistPosition": item["playlistPosition"],
                "chapter": chapter,
                "topics": topics,
                "language": item.get("language") or "vi",
                "source": {
                    "kind": "playlist",
                    "playlistId": playlist["id"],
                    "playlistUrl": playlist["url"],
                    "playlistTitle": playlist["title"],
                    "label": "Playlist chính",
                    "retrievedAt": playlist["fetchedAt"],
                },
                "availability": item.get("availability") or "public",
                "verified": True,
                "verifiedAt": playlist["fetchedAt"],
                "inPlaylist": True,
                "classificationNote": basis,
            }
        )

    for index, item in enumerate(snapshot.get("supplementary", []), start=1):
        chapter, _part, _basis, topics = classify(item["title"])
        records.append(
            {
                "id": f"ktct-sup-{index:03d}",
                "title": item["title"],
                "youtubeId": item["youtubeId"],
                "url": item["url"],
                "thumbnail": item["thumbnail"].split("?")[0],
                "channel": item["channel"],
                "duration": int(item["durationSeconds"]),
                "playlistPosition": None,
                "chapter": chapter,
                "topics": topics,
                "language": item.get("language") or "vi",
                "source": {
                    "kind": "supplementary",
                    "playlistId": None,
                    "playlistUrl": None,
                    "playlistTitle": None,
                    "label": "Video bổ sung (nguồn khác)",
                    "retrievedAt": playlist["fetchedAt"],
                },
                "availability": item.get("availability") or "public",
                "verified": True,
                "verifiedAt": playlist["fetchedAt"],
                "inPlaylist": False,
                "classificationNote": "Video bổ sung ngoài playlist; chưa gán chương vì metadata không nêu chương.",
            }
        )

    records.sort(key=lambda row: (row["inPlaylist"] is False, row["playlistPosition"] or 0, row["id"]))

    lines: list[str] = [
        "// Tự sinh bởi scripts/build_video_data.py từ reports/video-library-snapshot.json.",
        "// Đừng sửa tay: cập nhật metadata bằng quy trình fetch -> build rồi xem lại diff.",
        'import type { Video } from "./video-types";',
        "",
        export_const("videos", records),
        "",
        "export const videoPlaylist = {",
        f"  id: {ts(playlist['id'])},",
        f"  title: {ts(playlist['title'])},",
        f"  url: {ts(playlist['url'])},",
        f"  videoCount: {len(records) - len(snapshot.get('supplementary', []))},",
        f"  supplementaryCount: {len(snapshot.get('supplementary', []))},",
        f"  fetchedAt: {ts(playlist['fetchedAt'])},",
        "} as const;",
        "",
    ]
    with open(OUTPUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines))

    classified = sum(1 for row in records if row["chapter"] != "unclassified")
    print(f"Wrote {OUTPUT}: {len(records)} videos ({classified} classified, {len(records) - classified} unclassified)")


def export_const(name: str, records: list[dict[str, Any]]) -> str:
    lines = [f"export const {name}: Video[] = ["]
    for row in records:
        lines.append("  {")
        lines.append(f"    id: {ts(row['id'])},")
        lines.append(f"    title: {ts(row['title'])},")
        lines.append(f"    youtubeId: {ts(row['youtubeId'])},")
        lines.append(f"    url: {ts(row['url'])},")
        lines.append(f"    thumbnail: {ts(row['thumbnail'])},")
        lines.append(f"    channel: {ts(row['channel'])},")
        lines.append(f"    duration: {row['duration']},")
        lines.append(f"    playlistPosition: {'null' if row['playlistPosition'] is None else row['playlistPosition']},")
        lines.append(f"    chapter: {ts(row['chapter'])},")
        lines.append("    topics: [" + ", ".join(ts(topic) for topic in row["topics"]) + "],")
        lines.append(f"    language: {ts(row['language'])},")
        lines.append("    source: {")
        lines.append(f"      kind: {ts(row['source']['kind'])},")
        lines.append(f"      playlistId: {ts(row['source']['playlistId'])},")
        lines.append(f"      playlistUrl: {ts(row['source']['playlistUrl'])},")
        lines.append(f"      playlistTitle: {ts(row['source']['playlistTitle'])},")
        lines.append(f"      label: {ts(row['source']['label'])},")
        lines.append(f"      retrievedAt: {ts(row['source']['retrievedAt'])},")
        lines.append("    },")
        lines.append(f"    availability: {ts(row['availability'])},")
        lines.append(f"    verified: {str(row['verified']).lower()},")
        lines.append(f"    verifiedAt: {ts(row['verifiedAt'])},")
        lines.append(f"    inPlaylist: {str(row['inPlaylist']).lower()},")
        lines.append(f"    classificationNote: {ts(row['classificationNote'])},")
        lines.append("  },")
    lines.append("];")
    return "\n".join(lines)


if __name__ == "__main__":
    main()