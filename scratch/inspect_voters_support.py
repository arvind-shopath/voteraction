import sqlite3

# Open with immutable / read-only uri to avoid any locks
conn = sqlite3.connect("file:/home/hello/voteraction/prisma/dev.db?mode=ro", uri=True)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- TOTAL VOTERS PER ASSEMBLY ---")
for row in c.execute("SELECT assemblyId, count(*) FROM Voter GROUP BY assemblyId").fetchall():
    print(row)

print("\n--- SUPPORT STATUS VALUES IN VOTER TABLE ---")
for row in c.execute("SELECT supportStatus, count(*) FROM Voter GROUP BY supportStatus").fetchall():
    print(row)

print("\n--- SAMPLE VILLAGES WITH VOTER COUNTS ---")
for row in c.execute("SELECT assemblyId, village, count(*), sum(case when supportStatus = 'Support' then 1 else 0 end) as support, sum(case when supportStatus = 'Against' then 1 else 0 end) as against, sum(case when supportStatus is null or supportStatus not in ('Support', 'Against') then 1 else 0 end) as neutral FROM Voter GROUP BY assemblyId, village ORDER BY count(*) DESC LIMIT 20").fetchall():
    print(row)

print("\n--- CHECKING DHAKMUBARAK / SUJANIPUR SPECIFICALLY ---")
for row in c.execute("SELECT assemblyId, village, boothNumber, count(*), supportStatus FROM Voter WHERE village LIKE '%धकमुबारक%' OR village LIKE '%सुजनीपुर%' GROUP BY assemblyId, village, boothNumber, supportStatus").fetchall():
    print(row)

print("\n--- CHECKING TABLES IN DB ---")
for row in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall():
    print(row[0])
