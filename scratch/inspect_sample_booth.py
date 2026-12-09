import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

c.execute("SELECT id, assemblyId, number, name, historicalResults FROM Booth WHERE historicalResults IS NOT NULL LIMIT 5")
for r in c.fetchall():
    print(f"Booth {r[2]} ({r[3]}):")
    try:
        data = json.loads(r[4])
        print(json.dumps(data, indent=2, ensure_ascii=False)[:500])
    except Exception as e:
        print("Raw:", r[4][:200])
    print("-" * 50)
