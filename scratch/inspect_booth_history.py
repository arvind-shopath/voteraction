import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- VOTER FEEDBACK COUNT ---")
for r in c.execute("SELECT count(*) FROM VoterFeedback").fetchall():
    print(r)

print("\n--- SAMPLE VOTER FEEDBACK ---")
for r in c.execute("SELECT * FROM VoterFeedback LIMIT 10").fetchall():
    print(r)

print("\n--- BOOTHS WITH HISTORICAL RESULTS ---")
for r in c.execute("SELECT assemblyId, count(*) FROM Booth WHERE historicalResults IS NOT NULL GROUP BY assemblyId").fetchall():
    print(r)

print("\n--- SAMPLE BOOTH HISTORICAL RESULTS ---")
for r in c.execute("SELECT id, assemblyId, number, name, historicalResults FROM Booth WHERE historicalResults IS NOT NULL LIMIT 3").fetchall():
    print(r[0], r[1], r[2], r[3], str(r[4])[:200])

print("\n--- FORM 20 OR HISTORICAL BOOTH DATA ---")
for r in c.execute("SELECT assemblyId, count(distinct number) FROM Booth GROUP BY assemblyId").fetchall():
    print("Assembly:", r[0], "Booth count:", r[1])

print("\n--- HOW VOTERS ARE LINKED TO VILLAGES ---")
for r in c.execute("SELECT assemblyId, village, count(distinct boothNumber), count(*) FROM Voter WHERE assemblyId = 14 GROUP BY village ORDER BY count(*) DESC LIMIT 15").fetchall():
    print(r)
