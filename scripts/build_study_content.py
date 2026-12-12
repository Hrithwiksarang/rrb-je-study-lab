#!/usr/bin/env python3
"""Build the offline study-library payload from the supplied LaTeX and PYQ PDFs."""

from __future__ import annotations

import html
import json
import re
import shutil
import subprocess
import zipfile
from pathlib import Path


PROJECT = Path(__file__).resolve().parents[1]
SOURCE = PROJECT.parent / "Study app"
ASSETS = PROJECT / "app" / "src" / "main" / "assets"
REFERENCE = ASSETS / "reference"
OUTPUT = ASSETS / "study-content.js"

MATH_TOKEN = re.compile(
    r"(?P<environment>\\begin\{(?P<name>(?:align|alignat|equation|gather|multline)\*?)\}"
    r".*?\\end\{(?P=name)\})"
    r"|\\\[(?P<bracket>.*?)\\\]|\\\((?P<paren>.*?)\\\)"
    r"|\$\$(?P<doubled>.*?)\$\$|(?<!\\)\$(?!\$)(?P<inline>.*?)(?<!\\)\$",
    re.S,
)

SUBJECTS = [
    ("thermal_engineering", "Thermal Engineering", "Thermal_Engineering_Notes.zip", "Thermal Engineering"),
    ("fluid_mechanics", "Fluid Mechanics & Hydraulic Machinery", "Fluid_Mechanics_Notebook.zip", "Fluid Mechanics"),
    ("engineering_mechanics", "Engineering Mechanics", "Engineering_Mechanics_Notebook.zip", "Engineering Mechanics"),
    ("welding", "Welding", "Welding_Engineering_Notebook.zip", "Welding"),
    ("material_science", "Material Science", "material.zip", "Material Science"),
    ("grinding_finishing", "Grinding & Finishing Processes", "grind.zip", "Grinding & Finishing"),
    ("industrial_management", "Industrial Management", "Industrial_Engineering_Notebook.zip", "Industrial Management"),
    ("machining", "Machining", "Manufacturing_Technology_Vol2_Notebook.zip", "Machining"),
    ("metrology", "Metrology", "Engineering_Metrology_Notebook.zip", "Metrology"),
    ("strength_of_materials", "Strength of Materials", "som_wrapped.zip", "Strength of Materials"),
]

STRATEGIC = {
    "thermal_engineering": {
        "questions": 58, "share": 11.6, "cv": "27.67%", "momentum": "+4.33",
        "focus": ["IC engines (37.9%): valve timing, SI/CI cycles, ignition delay, lubrication", "Thermodynamics and gas relations (15.5%)", "Air-standard cycles (13.8%): Carnot, Otto, gas turbines", "Heat transfer (12.1%): radiation and emissivity", "Air compressors (8.6%): clearance, intercooling, isentropic efficiency"],
    },
    "fluid_mechanics": {
        "questions": 54, "share": 10.8, "cv": "4.14%", "momentum": "−0.33",
        "focus": ["Hydraulic pumps (35.2%): centrifugal vs axial, efficiency, priming, volute casing", "Fluid statics and pressure (25.9%): acceleration, surface tension, gauge pressure", "Fluid properties (20.4%): viscosity, bulk modulus, vapour pressure", "Flow measurement (18.5%): Venturimeter, Pitot tube, Bernoulli applications"],
    },
    "engineering_mechanics": {
        "questions": 53, "share": 10.6, "cv": "17.14%", "momentum": "−3.17",
        "focus": ["Force systems and equilibrium (43.4%): Lami's theorem, resultants, couples", "Moment of inertia and centre of gravity (24.5%)", "Friction and inclined planes (18.9%): angle of friction and self-locking"],
    },
    "welding": {
        "questions": 51, "share": 10.2, "cv": "8.20%", "momentum": "+1.17",
        "focus": ["Modern processes (25.5%): TIG, MIG, SAW, resistance spot welding", "Arc polarity and heat distribution (19.6%): penetration, arc blow, duty cycle", "Gas welding and flames (19.6%)", "Weld defects and NDT (17.6%): porosity, undercut, dye penetrant, UT"],
    },
    "material_science": {
        "questions": 50, "share": 10.0, "cv": "7.07%", "momentum": "−0.83",
        "focus": ["Mechanical properties (48%): toughness, creep above 0.5 Tm, Charpy/Izod", "Steels and alloys (24%): stainless passivation, 18:4:1 HSS, weldability", "Heat treatment (20%): annealing, normalizing, carburizing, nitriding, cyaniding"],
    },
    "grinding_finishing": {
        "questions": 49, "share": 9.8, "cv": "8.54%", "momentum": "−1.17",
        "focus": ["Grinding wheels (36.7%): specification, bonds, truing and dressing", "Surface coatings and electrochemistry (32.7%): phosphating, anodizing, electroplating", "Grinding machines (26.5%): centreless feed and grinder selection"],
    },
    "industrial_management": {
        "questions": 48, "share": 9.6, "cv": "5.71%", "momentum": "−0.67",
        "focus": ["Production planning and forecasting (37.5%): MRP, 5S, queues", "Inventory control (31.3%): ABC, EOQ, reorder point", "Material handling (10.4%): conveyors, cranes, hoists"],
    },
    "machining": {
        "questions": 48, "share": 9.6, "cv": "5.71%", "momentum": "−0.67",
        "focus": ["Lathe construction and operations (39.6%): geometry, taper turning, thread cutting", "Milling, drilling and gears (33.3%)", "Cutting fluids (14.6%): material-specific selection"],
    },
    "metrology": {
        "questions": 48, "share": 9.6, "cv": "5.71%", "momentum": "−0.67",
        "focus": ["Angular measurement (27.1%): bevel protractor, sine bar, spirit levels", "Optical metrology and interferometry (25%)", "Comparators (16.7%): LVDT, dial indicators, optical comparators"],
    },
    "strength_of_materials": {
        "questions": 41, "share": 8.2, "cv": "15.90%", "momentum": "+2.00",
        "focus": ["Beams, SFD and BMD (39%): zero shear, UDL moment, curve shapes", "Torsion of shafts (24.4%): hollow/solid ratios and polar modulus", "Stress and strain (19.5%): Young's modulus, thermal stress, factor of safety"],
    },
}

ALIASES = {
    "thermal_engineering": ["thermal engineering"],
    "fluid_mechanics": ["fluid mechanics and hydraulic machinery", "fluid mechanics & hydraulic machinery"],
    "engineering_mechanics": ["engineering mechanics"],
    "welding": ["welding"],
    "material_science": ["material science"],
    "grinding_finishing": ["grinding and finishing processes", "grinding & finishing processes"],
    "industrial_management": ["industrial management"],
    "machining": ["machining"],
    "metrology": ["metrology"],
    "strength_of_materials": ["strength of materials"],
}


def tex_title(source: str, fallback: str) -> str:
    header = re.search(r"\\lectureheader\{[^{}]*\}\{([^{}]*)\}", source)
    if header:
        return clean_title(header.group(1))
    chapter = re.search(r"\\(?:chapter|section)\*?\{([^{}]*)\}", source)
    if chapter:
        return clean_title(chapter.group(1))
    return fallback


def clean_title(value: str) -> str:
    return value.replace(r"\&", "&").replace(r"\_", "_").replace(r"\%", "%").strip()


def body_only(source: str) -> str:
    begin = source.find(r"\begin{document}")
    end = source.rfind(r"\end{document}")
    if begin >= 0:
        source = source[begin + len(r"\begin{document}"):]
    if end >= 0:
        source = source[:max(0, end - (begin + len(r"\begin{document}")))] if begin >= 0 else source[:end]
    return source


def replace_tex_command(source: str, command: str, arg_count: int, replacement) -> str:
    pattern = re.compile(r"\\" + re.escape(command) + r"\b")
    search_at = 0
    while True:
        match = pattern.search(source, search_at)
        if not match:
            return source
        cursor = match.end()
        args: list[str] = []
        valid = True
        for _ in range(arg_count):
            while cursor < len(source) and source[cursor].isspace():
                cursor += 1
            if cursor >= len(source) or source[cursor] != "{":
                valid = False
                break
            depth = 0
            arg_start = cursor + 1
            while cursor < len(source):
                char = source[cursor]
                escaped = cursor > 0 and source[cursor - 1] == "\\"
                if not escaped and char == "{":
                    depth += 1
                elif not escaped and char == "}":
                    depth -= 1
                    if depth == 0:
                        args.append(source[arg_start:cursor])
                        cursor += 1
                        break
                cursor += 1
            if depth != 0:
                valid = False
                break
        if not valid:
            search_at = match.end()
            continue
        source = source[:match.start()] + replacement(args) + source[cursor:]
        search_at = match.start()


def read_tex_argument(source: str, cursor: int) -> tuple[str, int, bool]:
    while cursor < len(source) and source[cursor].isspace():
        cursor += 1
    if cursor >= len(source) or source[cursor] != "{":
        return "", cursor, False
    start = cursor + 1
    depth = 1
    cursor += 1
    while cursor < len(source):
        char = source[cursor]
        escaped = cursor > 0 and source[cursor - 1] == "\\"
        if not escaped and char == "{":
            depth += 1
        elif not escaped and char == "}":
            depth -= 1
            if depth == 0:
                return source[start:cursor], cursor + 1, True
        cursor += 1
    return "", cursor, False


def split_tex_table_rows(body: str) -> list[str]:
    rows: list[str] = []
    start = 0
    cursor = 0
    depth = 0
    while cursor < len(body):
        char = body[cursor]
        if body.startswith(r"\tabularnewline", cursor) and depth == 0:
            rows.append(body[start:cursor].strip())
            cursor += len(r"\tabularnewline")
            start = cursor
            continue
        if char == "\\":
            if cursor + 1 < len(body) and body[cursor + 1] == "\\" and depth == 0:
                rows.append(body[start:cursor].strip())
                cursor += 2
                while cursor < len(body) and body[cursor].isspace():
                    cursor += 1
                if cursor < len(body) and body[cursor] == "[":
                    close = body.find("]", cursor + 1)
                    if close >= 0:
                        cursor = close + 1
                start = cursor
                continue
            if cursor + 1 < len(body) and body[cursor + 1] in "{}&":
                cursor += 2
                continue
            cursor += 1
            continue
        if char == "{":
            depth += 1
        elif char == "}" and depth:
            depth -= 1
        cursor += 1
    tail = body[start:].strip()
    if tail:
        rows.append(tail)
    return [row for row in rows if row]


def split_tex_table_cells(row: str) -> list[str]:
    cells: list[str] = []
    start = 0
    cursor = 0
    depth = 0
    while cursor < len(row):
        char = row[cursor]
        if char == "\\":
            if cursor + 1 < len(row) and row[cursor + 1] in "{}&":
                cursor += 2
                continue
            cursor += 1
            continue
        if char == "{":
            depth += 1
        elif char == "}" and depth:
            depth -= 1
        elif char == "&" and depth == 0:
            cells.append(row[start:cursor].strip())
            start = cursor + 1
        cursor += 1
    cells.append(row[start:].strip())
    return cells


def extract_latex_tables(source: str, tables: list[tuple[str, str]]) -> str:
    pattern = re.compile(r"\\begin\{(moderntable|tabularx|longtable|tabular\*?)\}")
    search_at = 0
    while True:
        match = pattern.search(source, search_at)
        if not match:
            return source
        env = match.group(1)
        cursor = match.end()
        args: list[str] = []
        arg_count = 2 if env in {"tabularx", "tabular*"} else 1
        valid = True
        for _ in range(arg_count):
            arg, cursor, ok = read_tex_argument(source, cursor)
            if not ok:
                valid = False
                break
            args.append(arg)
        if not valid:
            search_at = match.end()
            continue
        end_token = rf"\end{{{env}}}"
        end = source.find(end_token, cursor)
        if end < 0:
            search_at = match.end()
            continue
        # tabularx and tabular* use width then column specification.
        column_spec = args[-1]
        token = f"STUDYTABLETOKEN{len(tables)}END"
        tables.append((source[cursor:end], column_spec))
        source = source[:match.start()] + token + source[end + len(end_token):]
        search_at = match.start() + len(token)


def format_table_cell(cell: str) -> str:
    cell = replace_tex_command(cell, "thcell", 1, lambda args: args[0])
    cell = replace_tex_command(cell, "multicolumn", 3, lambda args: args[2])
    cell = replace_tex_command(cell, "makecell", 1, lambda args: args[0])
    for command in ("text", "mbox"):
        cell = replace_tex_command(cell, command, 1, lambda args: args[0])

    inline_html: list[str] = []

    def wrap(tag: str, content: str) -> str:
        token = f"STUDYTABLEINLINETOKEN{len(inline_html)}END"
        inline_html.append(f"<{tag}>{format_table_cell(content)}</{tag}>")
        return token

    for command, tag in (("textbf", "strong"), ("emph", "em"), ("textit", "em"), ("underline", "u")):
        cell = replace_tex_command(cell, command, 1, lambda args, tag=tag: wrap(tag, args[0]))
    cell = replace_tex_command(cell, "href", 2, lambda args: args[1])
    cell = re.sub(r"\\(?:rowcolor|cellcolor)\s*\{[^{}]*\}", "", cell)
    cell = re.sub(r"\\(?:toprule|midrule|bottomrule|hline|centering|RaggedRight|arraybackslash|small|footnotesize)\b", "", cell)
    cell = cell.replace(r"\tabularnewline", "<br>").replace(r"\\", "<br>")
    cell = html.escape(cell, quote=False)
    cell = cell.replace(r"\&amp;", "&amp;").replace(r"\%", "%").replace(r"\#", "#").replace(r"\_", "_")
    cell = re.sub(r"\\[a-zA-Z]+\*?(?:\[[^\]]*\])?", "", cell)
    cell = cell.replace("{", "").replace("}", "")
    for index, markup in enumerate(inline_html):
        cell = cell.replace(f"STUDYTABLEINLINETOKEN{index}END", markup)
    return cell.strip()


def render_latex_table(body: str) -> str:
    rows: list[tuple[list[str], bool]] = []
    for row in split_tex_table_rows(body):
        cells = split_tex_table_cells(row)
        if not any(format_table_cell(cell) for cell in cells):
            continue
        is_header = any(r"\thcell" in cell for cell in cells) or not rows
        rows.append((cells, is_header))
    if not rows:
        return ""
    rendered_rows: list[str] = []
    for cells, is_header in rows:
        tag = "th" if is_header else "td"
        rendered_cells = "".join(f"<{tag}>{format_table_cell(cell)}</{tag}>" for cell in cells)
        rendered_rows.append(f"<tr>{rendered_cells}</tr>")
    head = next((i for i, (_, is_header) in enumerate(rows) if is_header), -1)
    if head >= 0:
        thead = f"<thead>{rendered_rows[head]}</thead>"
        body_rows = rendered_rows[:head] + rendered_rows[head + 1:]
    else:
        thead = ""
        body_rows = rendered_rows
    tbody = f"<tbody>{''.join(body_rows)}</tbody>" if body_rows else ""
    return f'<div class="study-table-wrap"><table class="study-table">{thead}{tbody}</table></div>'


def math_markup(match: re.Match[str]) -> str:
    for group in ("environment", "bracket", "doubled", "paren", "inline"):
        tex = match[group]
        if tex is not None:
            mode = "inline" if group in {"paren", "inline"} else "display"
            return f'<span data-study-tex="{mode}">{html.escape(tex, quote=False)}</span>'
    raise ValueError("Empty math token")


def caption_html(caption: str) -> str:
    parts: list[str] = []
    cursor = 0
    for match in MATH_TOKEN.finditer(caption):
        parts.append(html.escape(caption[cursor:match.start()]))
        parts.append(math_markup(match))
        cursor = match.end()
    parts.append(html.escape(caption[cursor:]))
    return "".join(parts)


def math_html(source: str, module_id: str = "", available_images: set[str] | None = None) -> str:
    source = body_only(source)
    source = re.sub(r"(?<!\\)%[^\n]*", "", source)
    available_images = available_images or set()
    figures: list[tuple[str, str, bool]] = []
    tables: list[tuple[str, str]] = []

    def figure_placeholder(filename: str, caption: str = "") -> str:
        name = Path(filename.replace("\\", "/")).name
        if not name or name.startswith("#"):
            return " "
        if "." not in name:
            name = next((name + ext for ext in (".png", ".jpg", ".jpeg", ".svg") if (name + ext).lower() in available_images), name)
        token = f"STUDYFIGURETOKEN{len(figures)}END"
        figures.append((name, caption, name.lower() in available_images))
        return token

    def convert_wrapnote(match: re.Match[str]) -> str:
        caption, body = match.group(1), match.group(2)
        image = re.search(r"\\includegraphics(?:\[[^\]]*\])?\s*\{([^{}]*)\}", body)
        return figure_placeholder(image.group(1), caption) if image else " "

    source = re.sub(
        r"\\begin\{wrapnote\}(?:\[[^\]]*\])?\{[^{}]*\}\{([^{}]*)\}(.*?)\\end\{wrapnote\}",
        convert_wrapnote,
        source,
        flags=re.S,
    )
    source = re.sub(
        r"\\includegraphics(?:\[[^\]]*\])?\s*\{([^{}]*)\}",
        lambda match: figure_placeholder(match.group(1)),
        source,
    )
    source = re.sub(r"\\ScienceFigure\{([^{}]+)\}", lambda match: figure_placeholder(match.group(1)), source)
    source = replace_tex_command(source, "lectureheader", 5, lambda _args: " ")
    source = replace_tex_command(source, "texorpdfstring", 2, lambda args: args[0])
    source = replace_tex_command(source, "renewcommand", 2, lambda _args: " ")
    source = replace_tex_command(source, "setcounter", 2, lambda _args: " ")
    source = replace_tex_command(source, "label", 1, lambda _args: " ")
    source = re.sub(r"\\includegraphics(?:\[[^\]]*\])?\s*\{[^{}]*\}", " ", source)
    source = re.sub(r"(?m)^\s*\\(?:index|maketitle|tableofcontents|pagestyle|thispagestyle)\b.*$", " ", source)
    source = re.sub(
        r"\\begin\{enumerate\}\s*\[([^\]\n]*)\]",
        lambda match: r"\begin{romanlist}" if r"\roman" in match[1] else r"\begin{enumerate}",
        source,
    )

    formulas: list[str] = []

    def stash(match: re.Match[str]) -> str:
        key = f"STUDYMATHTOKEN{len(formulas)}END"
        formulas.append(math_markup(match))
        return key

    source = MATH_TOKEN.sub(stash, source)
    source = extract_latex_tables(source, tables)
    source = re.sub(r"(?m)^\s*%.*$", "", source)
    paragraph_token = "STUDYPARAGRAPHTOKENEND"
    source = re.sub(r"\n\s*\n+", paragraph_token, source)
    source = re.sub(r"\s+", " ", source)
    source = source.replace(paragraph_token, "\n\n")
    source = html.escape(source, quote=False)
    source = source.replace(r"\&amp;", "&amp;").replace(r"\%", "%").replace(r"\#", "#").replace(r"\_", "_")

    source = re.sub(r"\\(?:section|chapter)\*?\{([^{}]*)\}", r"<h2>\1</h2>", source)
    source = re.sub(r"\\subsection\*?\{([^{}]*)\}", r"<h3>\1</h3>", source)
    source = re.sub(r"\\subsubsection\*?\{([^{}]*)\}", r"<h4>\1</h4>", source)
    source = re.sub(r"\\paragraph\*?\{([^{}]*)\}", r"<h4>\1</h4>", source)
    for command, tag in (("textbf", "strong"), ("emph", "em"), ("textit", "em"), ("underline", "u")):
        source = re.sub(rf"\\{command}\{{([^{{}}]*)\}}", rf"<{tag}>\1</{tag}>", source)
    source = re.sub(r"\\href\{[^{}]*\}\{([^{}]*)\}", r"\1", source)
    source = re.sub(r"\\texorpdfstring\{([^{}]*)\}\{[^{}]*\}", r"\1", source)
    source = re.sub(r"\\(?:text|mbox)\{([^{}]*)\}", r"\1", source)

    box_names = {
        "definitionbox": "Definition", "formulabox": "Formula", "studynote": "Study note",
        "keyidea": "Key idea", "importantbox": "Important", "warningbox": "Watch out",
        "workedexample": "Worked example", "examplebox": "Example", "conceptbox": "Concept",
    }
    for env, label in box_names.items():
        source = re.sub(
            rf"\\begin\{{{env}\}}(?:\[([^\]]*)\])?",
            lambda m, label=label: '<aside class="study-callout"><strong>' + (m.group(1) or label) + '</strong><div>',
            source,
        )
        source = re.sub(rf"\\end\{{{env}\}}", "</div></aside>", source)
    source = re.sub(r"\\begin\{(?:itemize|compactitem)\}", "<ul>", source)
    source = re.sub(r"\\end\{(?:itemize|compactitem)\}", "</ul>", source)
    source = re.sub(r"\\begin\{enumerate\}", "<ol>", source)
    source = source.replace(r"\begin{romanlist}", '<ol type="i">')
    source = re.sub(r"\\end\{enumerate\}", "</ol>", source)
    source = re.sub(r"\\item(?:\[[^\]]*\])?", "<li>", source)
    source = source.replace(r"\\", "<br>")
    source = re.sub(r"\\(?:toprule|midrule|bottomrule|hline|centering|noindent|small|footnotesize|normalsize|vfill|hfill|quad|qquad)\b", " ", source)
    source = re.sub(r"\\(?:vspace|hspace)\*?\{[^{}]*\}", " ", source)
    source = re.sub(r"\\(?:caption|label)\{([^{}]*)\}", r"<em>\1</em>", source)
    source = re.sub(r"\\begin\{(?:figure|table|center|flushleft|flushright|description|quote|quotation|multicols|wrapfigure|wraptable|moderntable|tabular|longtable)[^}]*\}(?:\[[^]]*\])?(?:\{[^{}]*\})*", " ", source)
    source = re.sub(r"\\end\{(?:figure|table|center|flushleft|flushright|description|quote|quotation|multicols|wrapfigure|wraptable|moderntable|tabular|longtable)\}", " ", source)
    source = re.sub(r"\\(?:rowcolor|arraystretch|setlength|addcontentsline)\b(?:\{[^{}]*\})*", " ", source)
    source = re.sub(r"\\[a-zA-Z]+\*?(?:\[[^\]]*\])?", "", source)
    source = source.replace("&amp;", "&amp;")
    source = re.sub(r"\s*\n\s*", "<br><br>", source)
    source = re.sub(r"(?:<br>\s*){3,}", "<br><br>", source)
    for index, (body, _column_spec) in enumerate(tables):
        source = source.replace(f"STUDYTABLETOKEN{index}END", render_latex_table(body))
    for index, formula in enumerate(formulas):
        source = source.replace(f"STUDYMATHTOKEN{index}END", formula)
    for index, (filename, caption, available) in enumerate(figures):
        token = f"STUDYFIGURETOKEN{index}END"
        if available:
            image = f'<figure class="study-figure"><img src="./study-figures/{html.escape(module_id, quote=True)}/{html.escape(filename, quote=True)}" alt="{html.escape(caption, quote=True)}" loading="lazy">'
            if caption:
                image += f'<figcaption>{caption_html(caption)}</figcaption>'
            image += "</figure>"
        else:
            image = f'<div class="study-figure-missing">Figure in source notebook: {html.escape(caption or filename)}</div>'
        source = source.replace(token, image)
    return source.strip()


def note_pages(module_id: str, archive: str | None, label: str) -> list[dict[str, str]]:
    if not archive:
        return [{
            "id": module_id + "-strategic-review",
            "title": "Strategic Review",
            "html": "<p>No standalone Material Science notebook was included in the supplied Study app folder. This page uses only the strategic analysis: mechanical properties and impact tests; steels and alloy classification; and heat treatment.</p><h3>High-yield review</h3><ul><li>Toughness is represented by the area under the stress–strain curve.</li><li>Review three-stage creep and the elevated-temperature rule of thumb above 0.5 Tm.</li><li>Compare Charpy and Izod impact tests; distinguish annealing, normalizing, carburizing, nitriding, and cyaniding.</li><li>For steel/alloy questions, revise stainless passivation, 18:4:1 high-speed steel, and mild-steel weldability.</li></ul><p class=\"muted\">Summary adapted from the supplied strategic report, not a separate source notebook.</p>",
        }]

    archive_path = SOURCE / archive
    if not archive_path.exists():
        return []
    with zipfile.ZipFile(archive_path) as book:
        members = [name for name in book.namelist() if name.lower().endswith(".tex")]
        all_source = "\n".join(book.read(name).decode("utf-8", "replace") for name in members)
        image_refs = set(re.findall(r"\\includegraphics(?:\[[^\]]*\])?\s*\{([^{}]+)\}", all_source))
        image_refs.update(re.findall(r"\\ScienceFigure\{([^{}]+)\}", all_source))
        image_members: dict[str, str] = {}
        for name in book.namelist():
            if name.lower().endswith((".png", ".jpg", ".jpeg", ".svg")):
                image_members.setdefault(Path(name).name.lower(), name)
        figure_dir = ASSETS / "study-figures" / module_id
        figure_dir.mkdir(parents=True, exist_ok=True)
        available_images: set[str] = set()
        for ref in image_refs:
            filename = Path(ref.replace("\\", "/")).name
            member = image_members.get(filename.lower()) or next(
                (image_members[key] for key in image_members if key.startswith(filename.lower() + ".")),
                None,
            )
            if member:
                output_image = figure_dir / Path(member).name
                if not output_image.exists():
                    output_image.write_bytes(book.read(member))
                available_images.add(Path(member).name.lower())
        topic_files = [name for name in members if Path(name).name.startswith("topic_") or re.match(r"\d{2}_", Path(name).name)]
        topic_files = [name for name in topic_files if "/support/" not in name and "missing_figures" not in name]

        pages: list[dict[str, str]] = []
        if topic_files:
            for name in sorted(topic_files):
                raw = book.read(name).decode("utf-8", "replace")
                title = tex_title(raw, Path(name).stem.replace("_", " ").title())
                pages.append({"id": module_id + "-" + Path(name).stem, "title": title, "html": math_html(raw, module_id, available_images)})
            return pages

        main = next((name for name in members if Path(name).name == "main.tex"), None)
        if not main:
            return pages
        raw = body_only(book.read(main).decode("utf-8", "replace"))
        # Split monolithic notebooks by their top-level chapter/section headings.
        heading_pattern = re.compile(r"\\(chapter|section)\*?\{([^{}]*)\}")
        headings = list(heading_pattern.finditer(raw))
        for i, heading in enumerate(headings):
            end = headings[i + 1].start() if i + 1 < len(headings) else len(raw)
            title = clean_title(heading.group(2))
            chunk = raw[heading.start():end]
            pages.append({"id": f"{module_id}-{len(pages) + 1:02d}", "title": title, "html": math_html(chunk, module_id, available_images)})
        if not pages:
            pages.append({"id": module_id + "-notes", "title": label + " Notes", "html": math_html(raw, module_id, available_images)})
        return pages


def extract_pyqs() -> list[dict[str, object]]:
    pdf = SOURCE / "RRB_JE_Mechanical_Topicwise_500_Questions.pdf"
    result = subprocess.run(["pdftotext", "-enc", "UTF-8", "-layout", str(pdf), "-"], capture_output=True, check=True)
    text = result.stdout.decode("utf-8", "replace")
    marker = re.compile(r"^\s*(\d{4}_S\d)\s*\|\s*(Source|Technical)\s+Q\.\s*(\d+)\s*$", re.M)
    markers = list(marker.finditer(text))
    if len(markers) != 500:
        raise RuntimeError(f"Expected 500 PYQ markers; found {len(markers)}")

    headings: list[tuple[int, str]] = []
    for match in re.finditer(r"(?m)^\s*([^\r\n]+?)\s*$", text):
        line = match.group(1).strip()
        line = re.sub(r"^\d{1,2}\s+", "", line).strip().lower()
        for module_id, aliases in ALIASES.items():
            if line in aliases:
                headings.append((match.start(), module_id))
                break

    questions: list[dict[str, object]] = []
    heading_index = 0
    active_module = "thermal_engineering"
    for i, match in enumerate(markers):
        while heading_index < len(headings) and headings[heading_index][0] < match.start():
            active_module = headings[heading_index][1]
            heading_index += 1
        end = markers[i + 1].start() if i + 1 < len(markers) else len(text)
        body = text[match.end():end].replace("\f", "\n")
        cleaned: list[str] = []
        for line in body.splitlines():
            stripped = line.strip()
            if not stripped:
                continue
            if "TOPIC-WISE QUESTION COMPILATION" in stripped or stripped.startswith("RRB JE | MECHANICAL"):
                continue
            if stripped.startswith("Questions only | Answer keys") or re.fullmatch(r"Page\s+\d+", stripped):
                continue
            if stripped.lower() in {alias for aliases in ALIASES.values() for alias in aliases}:
                continue
            cleaned.append(stripped)
        stem = "\n".join(cleaned).strip()
        stem = re.sub(r"([A-Za-z])\-\n([a-z])", r"\1\2", stem)
        questions.append({
            "id": f"{match.group(1)}-Q{int(match.group(3)):03d}",
            "paper": match.group(1),
            "paperYear": int(match.group(1)[:4]),
            "sourceType": match.group(2),
            "number": int(match.group(3)),
            "moduleId": active_module,
            "stem": stem,
        })
    return questions


def parse_answer_key(path: Path) -> tuple[dict[str, dict[str, object]], dict[str, str]]:
    """Read the supplied markdown answer tables using paper/question IDs."""
    text = path.read_text(encoding="utf-8")
    paper = ""
    answers: dict[str, dict[str, object]] = {}
    for line in text.splitlines():
        heading = re.match(r"^###\s+(\d{4}_S\d)\s*$", line.strip())
        if heading:
            paper = heading.group(1)
            continue
        if not paper or not line.lstrip().startswith("|"):
            continue
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 3 or not re.fullmatch(r"\d{1,3}", cells[0]) or not re.fullmatch(r"[A-D1-4]", cells[1]):
            continue
        question_id = f"{paper}-Q{int(cells[0]):03d}"
        answer_text = "|".join(cells[2:]).strip()
        answers[question_id] = {
            "answer": cells[1],
            "answerText": answer_text.replace("⚠", "").strip(),
            "answerKeyCaution": "⚠" in answer_text,
        }
    unsolvable: dict[str, str] = {}
    match = re.search(r"Not solvable:\s*[^\n]*?\b(\d{4}_S\d)\s+Q\.?\s*(\d+)[^\n]*", text, re.I)
    if match:
        unsolvable[f"{match.group(1)}-Q{int(match.group(2)):03d}"] = "The source question's figure is missing, so the answer cannot be determined from the supplied paper."
    return answers, unsolvable


def attach_answer_keys(questions: list[dict[str, object]]) -> tuple[int, int, int]:
    verified_path = REFERENCE / "answer-key-verified.md"
    cross_check_path = REFERENCE / "answer-key-cross-check.md"
    if not verified_path.is_file() or not cross_check_path.is_file():
        raise FileNotFoundError("Add both supplied answer-key markdown files to app/src/main/assets/reference before rebuilding study content.")
    verified, unsolvable = parse_answer_key(verified_path)
    cross_check, _ = parse_answer_key(cross_check_path)
    conflicts = 0
    for question in questions:
        question_id = str(question["id"])
        key = verified.get(question_id)
        if key:
            question.update(key)
            question["answerKeySource"] = "Supplied verified answer key"
            alternate = cross_check.get(question_id)
            if alternate and alternate["answer"] != key["answer"]:
                conflicts += 1
                question["answerConflict"] = {
                    "answer": alternate["answer"],
                    "answerText": alternate["answerText"],
                    "source": "Second supplied answer file",
                }
        elif question_id in unsolvable:
            question["answer"] = None
            question["answerText"] = ""
            question["answerStatus"] = "unanswerable"
            question["answerNote"] = unsolvable[question_id]
        else:
            question["answer"] = None
            question["answerText"] = ""
            question["answerStatus"] = "missing key"
    return len(verified), conflicts, len(unsolvable)


def main() -> None:
    REFERENCE.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE / "rrb_je_mechanical_strategic_analysis.pdf", REFERENCE / "strategic-analysis.pdf")
    shutil.copy2(SOURCE / "RRB_JE_Mechanical_Topicwise_500_Questions.pdf", REFERENCE / "topicwise-500-pyqs.pdf")

    subjects = []
    for module_id, title, archive, short_title in SUBJECTS:
        subjects.append({
            "id": module_id,
            "title": title,
            "source": archive or "Strategic analysis only; no standalone notebook supplied",
            "pages": note_pages(module_id, archive, short_title),
            "strategy": STRATEGIC[module_id],
        })

    pyqs = extract_pyqs()
    answer_key_count, answer_conflict_count, unanswerable_count = attach_answer_keys(pyqs)
    payload = {
        "meta": {
            "exam": "RRB JE CBT-2 Mechanical & Allied Engineering",
            "pyqCount": 500,
            "paperCount": 5,
            "answerKeyIncluded": answer_key_count > 0,
            "answerKeyCount": answer_key_count,
            "answerKeyConflictCount": answer_conflict_count,
            "answerKeyUnanswerableCount": unanswerable_count,
            "answerKeySource": "User-supplied verified answer key, cross-checked against the second supplied answer file; disagreements are flagged in the app.",
            "notesSource": "LaTeX notebooks in Study app ZIP archives; images are left in the original bundles.",
            "strategySource": "rrb_je_mechanical_strategic_analysis.pdf",
        },
        "subjects": subjects,
        "questions": pyqs,
    }
    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    OUTPUT.write_text("window.STUDY_CONTENT = " + encoded + ";\n", encoding="utf-8")
    print(f"Wrote {OUTPUT} ({OUTPUT.stat().st_size:,} bytes), {sum(len(s['pages']) for s in subjects)} note sections, {len(payload['questions'])} PYQs")


if __name__ == "__main__":
    main()
