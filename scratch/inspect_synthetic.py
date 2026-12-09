import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- SYNTHETIC VOTERS (epic LIKE 'SYN_%') PER ASSEMBLY ---")
for r in c.execute("SELECT assemblyId, count(*) FROM Voter WHERE epic LIKE 'SYN_%' GROUP BY assemblyId").fetchall():
    print(r)

print("\n--- SAMPLE SYNTHETIC VOTERS ---")
for r in c.execute("SELECT id, assemblyId, name, epic, village FROM Voter WHERE epic LIKE 'SYN_%' LIMIT 15").fetchall():
    print(r)

print("\n--- VILLAGES WITH SECTION PREFIXES (like '1-', '2-', '3-') ---")
for r in c.execute("SELECT assemblyId, count(distinct village) FROM Voter WHERE village GLOB '[0-9]*' GROUP BY assemblyId").fetchall():
    print(r)
