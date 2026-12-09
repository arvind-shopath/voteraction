import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- CHECKING SYNTHETIC VOTER NAMES ACROSS ALL ASSEMBLIES ---")
for r in c.execute("SELECT name, count(*) FROM Voter WHERE epic LIKE 'SYN_%' GROUP BY name ORDER BY count(*) DESC LIMIT 20").fetchall():
    print(r)

print("\n--- CHECKING IF ANY REAL EPIC STARTS WITH 'SYN_' ---")
for r in c.execute("SELECT name, epic, village, age, gender FROM Voter WHERE epic LIKE 'SYN_%' AND name NOT LIKE '%सूची%' AND name NOT LIKE '%संशोधन%' AND name NOT LIKE '%सुरु%' AND name NOT LIKE '%सुलु%' AND name NOT LIKE '%अतिन%' LIMIT 10").fetchall():
    print(r)
