import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- VILLAGE NAMES WITH PREFIXES (e.g. '1-', '2-') ---")
for r in c.execute("SELECT assemblyId, village, count(*) FROM Voter WHERE village GLOB '[0-9]*' GROUP BY assemblyId, village LIMIT 25").fetchall():
    print(r)

print("\n--- CHECKING CANDIDATE / USER IN ASSEMBLY 14 / 20 / 22 ---")
for r in c.execute("SELECT id, name, username, role, party, assemblyId FROM User WHERE role IN ('CANDIDATE', 'ELECTION_MANAGER', 'SUPERADMIN')").fetchall():
    print(r)

print("\n--- CHECKING CAMPAIGN TABLE ---")
for r in c.execute("SELECT * FROM Campaign LIMIT 5").fetchall():
    print(r)

print("\n--- CHECKING ASSEMBLY TABLE (PARTY / DETAILS) ---")
for r in c.execute("SELECT id, number, name, nameHindi, party FROM Assembly").fetchall():
    print(r)
