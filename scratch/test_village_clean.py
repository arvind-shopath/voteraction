import sqlite3
import re

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

def clean_village_name(v):
    if not v:
        return 'अन्य'
    v = v.strip()
    # Strip leading digits and separators like "1- ", "2 - ", "3.", "4/ "
    cleaned = re.sub(r'^[0-9०-९]+[-.\s/]+\s*', '', v).strip()
    return cleaned if cleaned else v

print("--- TESTING VILLAGE CLEANING ON PREFIXED VILLAGES ---")
for r in c.execute("SELECT DISTINCT village FROM Voter WHERE village GLOB '[0-9]*' LIMIT 20").fetchall():
    raw = r[0]
    cleaned = clean_village_name(raw)
    print(f"Raw: '{raw}' -> Cleaned: '{cleaned}'")
