import re
from html_to_jsx import convert_html_to_jsx

with open('dashboard-cip-cop.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Line 2080 to 2835 (0-indexed: 2079 to 2835)
lampiran_lines = lines[2079:2835]
lampiran_html = "".join(lampiran_lines)

jsx_body = convert_html_to_jsx(lampiran_html)

# Wrap in React component
component_code = f"""import React from "react";

export function MasterLampiran() {{
  return (
{jsx_body}
  );
}}
"""

with open('app/components/MasterLampiran.tsx', 'w', encoding='utf-8') as f:
    f.write(component_code)

print("MasterLampiran.tsx generated successfully")
