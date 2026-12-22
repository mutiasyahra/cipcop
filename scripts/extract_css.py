with open('dashboard-cip-cop.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Extract from line 22 (index 21) up to line 1283 (index 1282) inclusive
css_lines = lines[21:1283]

# Dedent by 6 spaces if lines start with that indentation
cleaned_css_lines = []
for line in css_lines:
    if line.startswith('      '):
        cleaned_css_lines.append(line[6:])
    elif line.startswith('    '):
        cleaned_css_lines.append(line[4:])
    else:
        cleaned_css_lines.append(line)

css_content = '@import "tailwindcss";\n\n' + ''.join(cleaned_css_lines)

with open('app/globals.css', 'w', encoding='utf-8') as f:
    f.write(css_content)

print(f'Successfully wrote {len(cleaned_css_lines)} CSS lines to app/globals.css')
