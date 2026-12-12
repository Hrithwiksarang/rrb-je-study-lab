"""Convert the supplied two-column PYQ text into selectable answer options.
Preserve the complete source in study-content.js for archive browsing.
"""
import json
import re
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
LABEL = re.compile(r"(?<!\S)([A-D1-4])[).](?=\s|$)")
DIVIDER = re.compile(r"^\s*(?:\d+ extracted questions|20\d{2}_S\d+\s*\||(?:RRB JE CBT|Page\s+\d+\s+of\s+\d))", re.I)
FIGURE = re.compile(r"\b(?:shown|illustrated|pictured|depicted|figure below|given (?:figure|diagram)|in (?:the|this) (?:figure|diagram)|in figure|following (?:diagram|figure)|from the (?:figure|diagram))\b", re.I)

def parse(row):
    lines = []
    for line in row["stem"].splitlines():
        if DIVIDER.match(line):
            break
        lines.append(line.expandtabs())
    expected = "1234" if str(row.get("answer", "")).isdigit() or any(re.match(r"^\s*1[).]\s", line) for line in lines) else "ABCD"
    # Find the final complete set, since some stems contain numbered statements.
    candidates = [(i, m) for i, line in enumerate(lines) for m in LABEL.finditer(line)]
    start = next((i for i in range(len(candidates) - 4, -1, -1)
                  if "".join(m[1] for _, m in candidates[i:i+4]) == expected), None)
    if start is None:
        return None
    marks = candidates[start:start+4]
    first_line, first = marks[0]
    stem = " ".join(s.strip() for s in [*lines[:first_line], lines[first_line][:first.start()]] if s.strip())
    if not stem:
        return None
    options = [""] * 4
    last_columns = []
    for lineno, line in enumerate(lines[first_line:], first_line):
        found = [(m.start(), m.end(), k) for k, (i, m) in enumerate(marks) if i == lineno]
        if found:
            last_columns = [(pos, k) for pos, _, k in found]
            for n, (pos, end, k) in enumerate(found):
                options[k] += " " + line[end:found[n+1][0] if n+1 < len(found) else len(line)].strip()
        elif last_columns:
            if len(last_columns) == 2:
                split = last_columns[1][0]
                # Wrapped source lines preserve column alignment, except for an occasional
                # left-only continuation. Split on the widest gap near the column boundary.
                gaps = [m for m in re.finditer(r"\s{2,}", line) if abs(m.end()-split) <= 14]
                cut = min(gaps, key=lambda m:abs(m.end()-split)).end() if gaps else split
                chunks = (line[:cut],line[cut:])
            else:
                chunks = (line,)
            for (_, k), chunk in zip(last_columns, chunks):
                if chunk.strip():
                    options[k] += " " + chunk.strip()
    options = [" ".join(o.split()) for o in options]
    answer = str(row.get("answer", ""))
    if not all(options) or answer not in tuple(expected):
        return None
    if row["id"] in {"2019_S1-Q010", "2019_S1-Q008", "2019_S1-Q076"}:
        return None  # Subscripts or superscripts were lost in the supplied PDF extraction.
    if row.get("answerConflict") or row.get("answerKeyCaution") or FIGURE.search(stem):
        return None
    return {"id":row["id"], "section":"technical", "subject":row["moduleId"],
            "title":stem, "options":options, "key":expected.index(answer),
            "note":row.get("answerText",""), "source":row["paper"].replace("_"," ")}

def main():
    source = (ASSETS/"study-content.js").read_text(encoding="utf-8").strip()
    data = json.loads(source.removeprefix("window.STUDY_CONTENT = ").removesuffix(";"))
    questions = [item for row in data["questions"] if (item := parse(row))]
    assert len({q["id"] for q in questions}) == len(questions) >= 100
    (ASSETS/"technical-bank.js").write_text("window.TECHNICAL_BANK = "+json.dumps(questions,ensure_ascii=False,separators=(",",":"))+";\n", encoding="utf-8")
    print(f"{len(questions)} selectable technical questions from {len(data['questions'])} archived PYQs.")

if __name__ == "__main__":
    main()

