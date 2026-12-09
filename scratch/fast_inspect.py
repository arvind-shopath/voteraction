import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA busy_timeout = 30000;")
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- TOTAL VOTERS PER ASSEMBLY ---")
for row in c.execute("SELECT assemblyId, count(*) FROM Voter GROUP BY assemblyId").fetchall():
    print(row)

print("\n--- SUPPORT STATUS VALUES IN VOTER TABLE ---")
for row in c.execute("SELECT assemblyId, supportStatus, count(*) FROM Voter GROUP BY assemblyId, supportStatus").fetchall():
    print(row)

print("\n--- CHECKING VILLAGE COUNTS ---")
for row in c.execute("SELECT assemblyId, village, count(*), sum(case when supportStatus = 'Support' then 1 else 0 end) as support, sum(case when supportStatus = 'Against' then 1 else 0 end) as against, sum(case when supportStatus is null or supportStatus not in ('Support', 'Against') then 1 else 0 end) as neutral FROM Voter WHERE assemblyId = 22 GROUP BY village LIMIT 10").fetchall():
    print(row)

print("\n--- CHECKING DHAKMUBARAK / SUJANIPUR SPECIFICALLY IN MALIKABAD (assemblyId=22) ---")
for row in c.execute("SELECT assemblyId, village, boothNumber, count(*), supportStatus FROM Voter WHERE village LIKE '%धकमुबारक%' OR village LIKE '%सुजनीपुर%' GROUP BY assemblyId, village, boothNumber, supportStatus").fetchall():
    print(row)

print("\n--- CHECKING BOOTH FORM 20 / BOOTH RESULTS TABLE ---")
for row in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '%Booth%' OR name LIKE '%Result%' OR name LIKE '%Form20%' OR name LIKE '%Election%' OR name LIKE '%Vote%')").fetchall():
    print(row)
