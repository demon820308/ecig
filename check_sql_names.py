import re

with open('import_history.sql', 'r', encoding='utf-8') as f:
    lines = f.readlines()

names_len4 = set()
for l in lines:
    m = re.search(r"VALUES \('([^']+)', '([^']+)'", l)
    if m:
        name = m.group(2)
        if len(name) >= 4:
            names_len4.add(name)

print(f"4-character names found in import_history.sql: {names_len4}")
