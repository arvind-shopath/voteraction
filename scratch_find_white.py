with open('src/app/(app)/booths/page.tsx', 'r', encoding='utf-8') as f:
    for idx, line in enumerate(f):
        if 'className="card"' in line or ('background:' in line and 'white' in line and not any(k in line for k in ['button', 'input', 'select', 'color:'])):
            print(idx + 1, line.strip()[:120])
