import re

def style_str_to_jsx(style_str):
    # Parse CSS declarations
    declarations = [d.strip() for d in style_str.split(';') if d.strip()]
    obj_props = []
    for d in declarations:
        if ':' not in d:
            continue
        key, val = d.split(':', 1)
        key = key.strip()
        val = val.strip()
        # Convert kebab-case key to camelCase, unless it's a CSS variable (--...)
        if key.startswith('--'):
            prop_name = f'"{key}"'
        else:
            parts = key.split('-')
            prop_name = parts[0] + ''.join(p.capitalize() for p in parts[1:])
        
        # Escape quotes in val
        val_clean = val.replace('"', '\\"')
        obj_props.append(f'{prop_name}: "{val_clean}"')
    
    return '{{ ' + ', '.join(obj_props) + ' }}'

def convert_html_to_jsx(html_str):
    # 1. Convert comments
    html_str = re.sub(r'<!--(.*?)-->', r'{/* \1 */}', html_str, flags=re.DOTALL)
    
    # 2. Convert class to className
    html_str = re.sub(r'\bclass=', 'className=', html_str)
    
    # 3. Convert for to htmlFor
    html_str = re.sub(r'\bfor=', 'htmlFor=', html_str)
    
    # 4. Convert inline styles
    def replace_style(match):
        raw_style = match.group(1)
        return 'style=' + style_str_to_jsx(raw_style)
    
    html_str = re.sub(r'\bstyle="([^"]*)"', replace_style, html_str)
    html_str = re.sub(r"\bstyle='([^']*)'", replace_style, html_str)
    
    # 5. Convert self-closing tags
    # input, br, hr, img
    html_str = re.sub(r'<input([^>]*?[^/])>', r'<input\1 />', html_str)
    html_str = re.sub(r'<br\s*>', '<br />', html_str)
    html_str = re.sub(r'<hr\s*>', '<hr />', html_str)
    
    # 6. Entity replacements
    entities = {
        '&le;': '≤',
        '&ge;': '≥',
        '&rarr;': '→',
        '&bull;': '•',
        '&times;': '×',
        '&nbsp;': ' ',
    }
    for ent, char in entities.items():
        html_str = html_str.replace(ent, char)
    
    # Preserve &amp; as & in text, or &amp; inside JSX text
    # In JSX, raw & can cause errors if unescaped in text, or &amp; can be used.
    # React accepts &amp; or direct string.
    
    return html_str

if __name__ == '__main__':
    test_html = '<div class="test" style="font-size: 11px; margin-top: 4px; --bg: #fff"><input type="text"><br>Test &le; 200<!-- comment --></div>'
    print(convert_html_to_jsx(test_html))
