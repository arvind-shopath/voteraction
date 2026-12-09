import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- BOOTH 17 (सुजनीपुर) ---")
b17 = c.execute("SELECT id, number, name, totalVoters, historicalResults FROM Booth WHERE assemblyId = 14 AND number = 17").fetchone()
print(b17[0], b17[1], b17[2], b17[3])
if b17[4]:
    print(json.dumps(json.loads(b17[4]), indent=2, ensure_ascii=False))

print("\n--- BOOTH 333 (चकमुबारक) ---")
b333 = c.execute("SELECT id, number, name, totalVoters, historicalResults FROM Booth WHERE assemblyId = 14 AND number = 333").fetchone()
print(b333[0], b333[1], b333[2], b333[3])
if b333[4]:
    print(json.dumps(json.loads(b333[4]), indent=2, ensure_ascii=False))
