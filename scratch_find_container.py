import os, re

for root, dirs, files in os.walk('src'):
    for f in files:
        if f.endswith(('.css', '.tsx', '.ts')):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8', errors='ignore') as fp:
                content = fp.read()
                if 'main-container' in content or 'content' in content:
                    for line_idx, line in enumerate(content.split('\n')):
                        if ('main-container' in line or '.content' in line) and ('background' in line or 'style' in line or '{' in line):
                            print(f'{path}:{line_idx+1}: {line.strip()[:100]}')
