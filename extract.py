import re
lines = open('final_clean.tsx', encoding='utf-8').read().splitlines()
code = []
for line in lines:
    m = re.match(r'^\d+:\s?(.*)$', line)
    if m:
        code.append(m.group(1))
print(len(code), 'lines extracted')
open('src/app/page.tsx', 'w', encoding='utf-8').write('\n'.join(code))
