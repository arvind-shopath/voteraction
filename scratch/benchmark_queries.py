import sqlite3
import time

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

# 1. Voters pagination query
t0 = time.time()
voters = c.execute("SELECT id, name, epic, village, boothNumber, caste FROM Voter WHERE assemblyId = 14 LIMIT 25 OFFSET 0").fetchall()
t1 = time.time()
print(f"Voters page 1 query: {(t1 - t0)*1000:.2f}ms (Rows: {len(voters)})")

# 2. Voters count query
t0 = time.time()
cnt = c.execute("SELECT count(*) FROM Voter WHERE assemblyId = 14").fetchone()[0]
t1 = time.time()
print(f"Voters count query: {(t1 - t0)*1000:.2f}ms (Total: {cnt})")

# 3. Booths query
t0 = time.time()
booths = c.execute("SELECT id, number, name, totalVoters FROM Booth WHERE assemblyId = 14").fetchall()
t1 = time.time()
print(f"Booths query: {(t1 - t0)*1000:.2f}ms (Booths: {len(booths)})")

# 4. Workers query
t0 = time.time()
workers = c.execute("SELECT id, name, mobile, type, boothId FROM Worker WHERE assemblyId = 14").fetchall()
t1 = time.time()
print(f"Workers query: {(t1 - t0)*1000:.2f}ms (Workers: {len(workers)})")

# 5. Village analytics aggregation
t0 = time.time()
village_agg = c.execute("SELECT village, boothNumber, supportStatus, count(*) FROM Voter WHERE assemblyId = 14 GROUP BY village, boothNumber, supportStatus").fetchall()
t1 = time.time()
print(f"Village aggregation query: {(t1 - t0)*1000:.2f}ms (Groups: {len(village_agg)})")
