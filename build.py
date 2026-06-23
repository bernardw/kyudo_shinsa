#!/usr/bin/env python3
"""Build data.js for the kyudo shinsa site from files/ja and files/en."""
import os, re, json, glob

ROOT = os.path.dirname(os.path.abspath(__file__))
JA = os.path.join(ROOT, "files", "ja")
EN = os.path.join(ROOT, "files", "en")

DAN_ORDER = ["初段", "二段", "三段", "四段", "五段", "六段", "錬士", "教士", "共通"]
DAN_LABELS = {
    "ja": {d: d for d in DAN_ORDER},
    "en": {"初段": "1st Dan", "二段": "2nd Dan", "三段": "3rd Dan", "四段": "4th Dan",
           "五段": "5th Dan", "六段": "6th Dan", "錬士": "Renshi", "教士": "Kyoshi",
           "共通": "General"},
}

# tag_id -> {ja, en, keywords (matched against Japanese title+body)}
TAGS = [
    ("technique",   "射技",        "Technique",          ["射法", "射技", "大三", "引分", "離れ", "矢束", "弓構", "打起", "手の内", "目づかい", "射を行う", "巻藁", "巻き藁", "足踏み"]),
    ("hassetsu",    "射法八節",     "Eight Stages",       ["射法八節", "八節"]),
    ("kai",         "会",          "Kai (Full Draw)",    ["詰合", "伸合", "詰め合", "伸び合", "会の要", "「会」"]),
    ("posture",     "姿勢・体",     "Posture & Body",     ["胴造", "胴づくり", "執弓", "執り弓", "姿勢", "基本体", "十文字", "基本体型", "五胴"]),
    ("taihai",      "体配",        "Deportment",         ["体配", "基本の動作", "基本動作", "動作", "坐礼", "入退場", "歩き", "歩き方", "矢番え", "取り矢", "介添", "射礼", "肌ぬぎ", "肌脱ぎ", "襷"]),
    ("spirit",      "精神・理念",   "Philosophy & Spirit", ["心構", "理念", "最高目標", "立禅", "真善美", "真・善・美", "眼目", "射即人生", "修練", "至誠", "要諦", "三位一体", "残心", "残身", "心を澄", "心・気", "生気体", "死気体", "間について", "押引一如", "感じたこと"]),
    ("breathing",   "呼吸",        "Breathing",          ["呼吸", "息合"]),
    ("safety",      "安全",        "Safety",             ["危険防止", "安全"]),
    ("mistakes",    "失の処理",     "Mistakes (Shitsu)",  ["失の処理", "弦切れ", "筈こぼれ"]),
    ("equipment",   "用具",        "Equipment",          ["竹弓", "合成", "弓の特性"]),
    ("instruction", "指導",        "Instruction",        ["指導"]),
    ("exam",        "審査",        "Examination",        ["審査", "位取り"]),
    ("classics",    "古典・教典",   "Classical Texts",    ["射法訓", "礼記", "射義"]),
    ("ethics",      "倫理・社会",   "Ethics & Society",   ["ハラスメント", "環境", "憲章", "伝統文化", "日本の伝統"]),
]

TAG_LABELS = {"ja": {}, "en": {}}
for tid, ja, en, kw in TAGS:
    TAG_LABELS["ja"][tid] = ja
    TAG_LABELS["en"][tid] = en

SOURCE_LABELS = {
    "kyudomemo": "kyudomemo", "rkyudo": "rkyudo-riron", "rkyudo-riron": "rkyudo-riron",
    "ameblo": "ameblo", "hajiyumi": "hajiyumi", "chiebukuro": "chiebukuro",
}

def norm_source(s):
    s = s.strip().lower()
    for key in SOURCE_LABELS:
        if s.startswith(key):
            return "rkyudo" if key.startswith("rkyudo") else key
    return s

def strip_title_tag(title):
    # remove a leading 【...】 or [...] bracket segment
    return re.sub(r'^\s*[【\[][^】\]]*[】\]]\s*', '', title).strip()

def parse(path):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    lines = text.split("\n")
    title = ""
    body_start = 0
    for i, ln in enumerate(lines):
        if ln.startswith("# "):
            title = ln[2:].strip()
            body_start = i + 1
            break
    body = "\n".join(lines[body_start:]).strip()
    sources = []
    for m in re.finditer(r'^###\s*(?:出典|Source)\s*[:：]\s*(.+)$', text, re.M):
        sources.append(norm_source(m.group(1)))
    links = re.findall(r'https?://[^\s)>\]]+', text)
    return title, body, sources, links

records = []
for rel in sorted(glob.glob(os.path.join(JA, "*", "*.md"))):
    relpath = os.path.relpath(rel, JA)              # e.g. 初段/01-執弓の姿勢.md
    dan = relpath.split(os.sep)[0]
    enpath = os.path.join(EN, relpath)
    ja_title, ja_body, ja_sources, ja_links = parse(rel)
    if os.path.exists(enpath):
        en_title, en_body, en_sources, en_links = parse(enpath)
    else:
        en_title, en_body, en_sources, en_links = ja_title, ja_body, ja_sources, ja_links
    sources = []
    for s in (ja_sources or en_sources):
        if s not in sources:
            sources.append(s)
    if not sources:
        # singletons: infer from links
        for u in ja_links:
            if "kyudomemo" in u: sources.append("kyudomemo")
            elif "rkyudo" in u: sources.append("rkyudo")
            elif "ameblo" in u: sources.append("ameblo")
            elif "hajiyumi" in u: sources.append("hajiyumi")
            elif "chiebukuro" in u: sources.append("chiebukuro")
        sources = list(dict.fromkeys(sources))
    haystack = strip_title_tag(ja_title)   # tag by topic (title), not full answer body
    tags = [tid for (tid, ja, en, kw) in TAGS if any(k in haystack for k in kw)]
    num = re.match(r'(\d+)', os.path.basename(relpath))
    records.append({
        "id": relpath[:-3],                          # drop .md
        "dan": dan,
        "num": int(num.group(1)) if num else 0,
        "tags": tags,
        "sources": sources,
        "ja": {"title": strip_title_tag(ja_title), "body": ja_body},
        "en": {"title": strip_title_tag(en_title), "body": en_body},
    })

# sort by dan order then num
records.sort(key=lambda r: (DAN_ORDER.index(r["dan"]) if r["dan"] in DAN_ORDER else 99, r["num"]))

meta = {
    "danOrder": DAN_ORDER,
    "danLabels": DAN_LABELS,
    "tagOrder": [t[0] for t in TAGS],
    "tagLabels": TAG_LABELS,
    "sourceLabels": SOURCE_LABELS,
}

out = "window.KYUDO_META = " + json.dumps(meta, ensure_ascii=False) + ";\n" \
    + "window.KYUDO_DATA = " + json.dumps(records, ensure_ascii=False) + ";\n"
with open(os.path.join(ROOT, "data.js"), "w", encoding="utf-8") as f:
    f.write(out)

print(f"Wrote data.js: {len(records)} records")
from collections import Counter
print("per dan:", dict(Counter(r["dan"] for r in records)))
print("tags used:", dict(Counter(t for r in records for t in r["tags"])))
print("no-tag records:", [r["id"] for r in records if not r["tags"]])
