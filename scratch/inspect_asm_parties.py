import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- ASSEMBLIES & CANDIDATE PARTIES ---")
for r in c.execute("SELECT id, number, name, party, candidateName FROM Assembly").fetchall():
    print(r)

print("\n--- SAMPLE BOOTH HISTORICAL RESULTS PER ASSEMBLY ---")
for asm_id in [14, 16, 17, 18, 19, 20, 21, 22, 23]:
    r = c.execute("SELECT number, historicalResults FROM Booth WHERE assemblyId = ? AND historicalResults IS NOT NULL LIMIT 1", (asm_id,)).fetchone()
    if r:
        try:
            hist = json.loads(r[1])
            parties = [p.get('partyCode') or p.get('party') for p in hist.get('parties', [])]
            print(f"Assembly {asm_id}: Booth {r[0]} -> Parties: {parties}")
        except Exception as e:
            print(f"Assembly {asm_id}: parse error")
