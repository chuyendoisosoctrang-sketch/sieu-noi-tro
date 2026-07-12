import json
import re

log_path = r"C:\Users\HP\.gemini\antigravity-ide\brain\a3b436c5-0cb0-4d18-877f-48eb101083a7\.system_generated\logs\transcript_full.jsonl"

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        if 'multi_replace_file_content' in line and '@@ -76,635' in line:
            try:
                entry = json.loads(line)
                content = entry.get('content', '')
                if '[diff_block_start]' in content:
                    diff_lines = content.split('\n')
                    inside_diff = False
                    original_lines = []
                    for dl in diff_lines:
                        if dl == '[diff_block_start]':
                            inside_diff = True
                            continue
                        if dl == '[diff_block_end]':
                            break
                        if inside_diff:
                            if dl.startswith('@@'): continue
                            
                            # Remove \r from the end of the JSON string line
                            clean_line = dl.replace('\r', '')
                            
                            if clean_line.startswith('-') or clean_line.startswith(' '):
                                original_lines.append(clean_line[1:])
                                
                    with open('d:\\Project\\sieu-noi-tro\\recovered_deleted_code.tsx', 'w', encoding='utf-8') as out:
                        out.write('\n'.join(original_lines))
                    print("SUCCESSFULLY RECOVERED")
                    exit(0)
            except Exception as e:
                print("Error parsing line", e)

print("NOT FOUND")
