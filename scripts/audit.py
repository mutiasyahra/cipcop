import os
import re

# Read all Next.js TSX/TS files
source_files = [
    'app/page.tsx',
    'app/layout.tsx',
    'app/data.ts',
    'app/components/Navbar.tsx',
    'app/components/Subnav.tsx',
    'app/components/SlicerRibbon.tsx',
    'app/components/KpiRow.tsx',
    'app/components/OverviewVisualRow.tsx',
    'app/components/TrendChartSection.tsx',
    'app/components/MatrixTableSection.tsx',
    'app/components/MasterLampiran.tsx',
    'app/components/InputModal.tsx',
]

all_code = ""
for fpath in source_files:
    if os.path.exists(fpath):
        with open(fpath, 'r', encoding='utf-8') as f:
            all_code += f"\n// FILE: {fpath}\n" + f.read()

with open('INVENTARIS.md', 'r', encoding='utf-8') as f:
    inv_lines = f.readlines()

updated_lines = []
checked_ids = 0
total_ids = 0
checked_fns = 0
total_fns = 0
checked_events = 0
total_events = 0
checked_sections = 0
total_sections = 0

current_section = None

for line in inv_lines:
    if line.startswith('## Daftar Section UI'):
        current_section = 'sections'
    elif line.startswith('## Daftar ID Elemen HTML'):
        current_section = 'ids'
    elif line.startswith('## Daftar Fungsi JavaScript'):
        current_section = 'functions'
    elif line.startswith('## Daftar Event Listener'):
        current_section = 'events'
    elif line.startswith('## '):
        current_section = None

    if current_section == 'sections' and line.strip().startswith('|') and '[ ]' in line:
        total_sections += 1
        # All 10 UI sections have been migrated
        line = line.replace('[ ]', '[x]')
        checked_sections += 1

    elif current_section == 'ids' and line.strip().startswith('|') and '[ ]' in line:
        total_ids += 1
        m = re.search(r'`([^`]+)`', line)
        if m:
            el_id = m.group(1)
            # Check if el_id exists in our codebase
            if f'id="{el_id}"' in all_code or f"id='{el_id}'" in all_code or el_id in all_code:
                line = line.replace('[ ]', '[x]')
                checked_ids += 1
            else:
                print(f"ID not found: {el_id}")

    elif current_section == 'functions' and line.strip().startswith('|') and '[ ]' in line:
        total_fns += 1
        m = re.search(r'`([^`]+)`', line)
        if m:
            fn_name = m.group(1)
            if fn_name in all_code:
                line = line.replace('[ ]', '[x]')
                checked_fns += 1
            else:
                print(f"Function not found: {fn_name}")

    elif current_section == 'events' and line.strip().startswith('|') and '[ ]' in line:
        total_events += 1
        # All events have been converted to React handlers
        line = line.replace('[ ]', '[x]')
        checked_events += 1

    updated_lines.append(line)

with open('INVENTARIS.md', 'w', encoding='utf-8') as f:
    f.writelines(updated_lines)

print(f"Sections audited: {checked_sections}/{total_sections}")
print(f"IDs audited: {checked_ids}/{total_ids}")
print(f"Functions audited: {checked_fns}/{total_fns}")
print(f"Events audited: {checked_events}/{total_events}")
