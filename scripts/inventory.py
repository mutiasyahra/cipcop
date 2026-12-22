import re

with open('dashboard-cip-cop.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

total_lines = len(lines)
css_start = 21
css_end = 1283
css_lines = css_end - css_start + 1

js_start = 3278
js_end = 6004
js_lines = js_end - js_start + 1

markup_lines = total_lines - css_lines - js_lines

# Extract IDs
id_pattern = re.compile(r'\bid=["\']([^"\']+)["\']')
ids = []
for i, line in enumerate(lines, 1):
    for match in id_pattern.findall(line):
        ids.append((match, i))

# Extract functions
fn_pattern = re.compile(r'\bfunction\s+([a-zA-Z0-9_$]+)\s*\(')
functions = []
for i, line in enumerate(lines, 1):
    if i >= js_start and i <= js_end:
        for match in fn_pattern.findall(line):
            functions.append((match, i))

# Extract inline event listeners
event_pattern = re.compile(r'\b(on[a-z]+)=["\']([^"\']+)["\']')
events = []
for i, line in enumerate(lines, 1):
    for match in event_pattern.findall(line):
        events.append((match[0], match[1], i))

# Script event listeners
add_event_pattern = re.compile(r'addEventListener\s*\(\s*["\']([^"\']+)["\']')
for i, line in enumerate(lines, 1):
    if i >= js_start and i <= js_end:
        for match in add_event_pattern.findall(line):
            events.append(('addEventListener: ' + match, line.strip(), i))

# UI Sections (comments or major tags)
section_headers = [
    ("1. Top Navbar", 1287),
    ("Secondary Tab Ribbon", 1344),
    ("Main Workspace Canvas", 1363),
    ("Slicer Filter Utama Ribbon", 1367),
    ("Executive KPI Row", 1549),
    ("Middle Visual Row (Pie Chart, Timeline, Top 10, Early Warning)", 1596),
    ("Grafik Evaluasi Tren & Efektivitas", 1783),
    ("Tabel Matriks Kontrol Sanitasi 14 Alat", 1937),
    ("Master Lampiran (CIP, COP, SOP 4T, Verifikasi Station)", 2080),
    ("Modal Input Form", 2841),
]

md = []
md.append("# INVENTARISASI ELEMEN & LOGIKA DASHBOARD CIP/COP")
md.append("")
md.append("## Ringkasan Pengukuran File Asli (`dashboard-cip-cop.html`)")
md.append(f"- **Total Baris**: {total_lines}")
md.append(f"- **Baris CSS**: {css_lines} (baris {css_start} - {css_end})")
md.append(f"- **Baris JS**: {js_lines} (baris {js_start} - {js_end})")
md.append(f"- **Baris Markup HTML**: {markup_lines}")
md.append(f"- **Jumlah Elemen dengan ID**: {len(ids)} (Unik: {len(set(x[0] for x in ids))})")
md.append(f"- **Jumlah Fungsi JS**: {len(functions)}")
md.append(f"- **Jumlah Event Listeners**: {len(events)}")
md.append("- **Dependensi Eksternal**:")
md.append("  - Google Fonts: Inter & JetBrains Mono")
md.append("  - Chart.js 4.4.1 (CDN: `https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js`)")
md.append("  - SheetJS xlsx 0.18.5 (CDN: `https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js`)")
md.append("")
md.append("---")
md.append("")
md.append("## Daftar Section UI")
md.append("| Section UI | Baris HTML Asli | Status Migrasi |")
md.append("| --- | --- | --- |")
for sec, line_num in section_headers:
    md.append(f"| {sec} | {line_num} | [ ] |")
md.append("")
md.append("---")
md.append("")
md.append("## Daftar ID Elemen HTML")
md.append("| No | ID Elemen | Baris HTML Asli | Keterangan / Penggunaan | Status Migrasi |")
md.append("| --- | --- | --- | --- | --- |")
for idx, (el_id, line_num) in enumerate(ids, 1):
    md.append(f"| {idx} | `{el_id}` | {line_num} | Elemen DOM | [ ] |")
md.append("")
md.append("---")
md.append("")
md.append("## Daftar Fungsi JavaScript")
md.append("| No | Nama Fungsi | Baris HTML Asli | Deskripsi Logika | Status Migrasi |")
md.append("| --- | --- | --- | --- | --- |")
for idx, (fn_name, line_num) in enumerate(functions, 1):
    md.append(f"| {idx} | `{fn_name}` | {line_num} | Fungsi logika | [ ] |")
md.append("")
md.append("---")
md.append("")
md.append("## Daftar Event Listener & Handler")
md.append("| No | Event | Handler / Aksi | Baris HTML Asli | Status Migrasi |")
md.append("| --- | --- | --- | --- | --- |")
for idx, (ev_name, ev_action, line_num) in enumerate(events, 1):
    # Escape pipe characters for markdown table
    action_clean = ev_action.replace('|', '\\|')
    md.append(f"| {idx} | `{ev_name}` | `{action_clean}` | {line_num} | [ ] |")
md.append("")

with open('INVENTARIS.md', 'w', encoding='utf-8') as f:
    f.write('\n'.join(md))

print('INVENTARIS.md created successfully')
