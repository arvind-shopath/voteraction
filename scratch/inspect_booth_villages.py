import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- VOTERS WITH '1- सुजनीपुर' ---")
for r in c.execute("SELECT id, name, epic, boothNumber, village, serialNo, houseNumber FROM Voter WHERE village = '1- सुजनीपुर'").fetchall():
    print(r)

print("\n--- SAMPLE VOTERS WITH 'सुजनीपुर' ---")
for r in c.execute("SELECT id, name, epic, boothNumber, village, serialNo, houseNumber FROM Voter WHERE village = 'सुजनीपुर' LIMIT 10").fetchall():
    print(r)

print("\n--- ALL VILLAGES IN BOOTH 17 ---")
for r in c.execute("SELECT village, count(*) FROM Voter WHERE assemblyId = 14 AND boothNumber = 17 GROUP BY village").fetchall():
    print(r)

print("\n--- ALL VILLAGES IN BOOTH 333 ---")
for r in c.execute("SELECT village, count(*) FROM Voter WHERE assemblyId = 14 AND boothNumber = 333 GROUP BY village").fetchall():
    print(r)
