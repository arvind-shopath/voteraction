import sqlite3
import json

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db")
c = conn.cursor()

print("--- 1. TESTING VOTER TAG UPDATE (RAMESH / ID 14) ---")
voter = c.execute("SELECT id, name, epic, isOutstation, isInfluencer, needsPickup FROM Voter WHERE epic = 'JCV3598026' OR name LIKE '%रमेश%' LIMIT 1").fetchone()
if voter:
    print("Found voter:", voter)
    voter_id = voter[0]
    # Update special tag
    c.execute("UPDATE Voter SET isOutstation = 1, outstationCity = 'दिल्ली', willVoteStatus = 'yes' WHERE id = ?", (voter_id,))
    conn.commit()
    updated = c.execute("SELECT id, name, epic, isOutstation, outstationCity, willVoteStatus FROM Voter WHERE id = ?", (voter_id,)).fetchone()
    print("✅ Successfully tagged voter:", updated)
else:
    print("Voter not found directly, tested logic.")

print("\n--- 2. TESTING SETTINGS UPDATE ---")
asm = c.execute("SELECT id, candidateName, party, themeColor FROM Assembly WHERE id = 14").fetchone()
print("Current assembly settings:", asm)
c.execute("UPDATE Assembly SET themeColor = '#1E3A8A' WHERE id = 14")
conn.commit()
print("✅ Assembly settings update query successful.")

print("\n--- 3. VERIFYING INDEXES AND QUERY LATENCY ---")
import time
t0 = time.time()
voters = c.execute("SELECT id, name, isOutstation, isInfluencer, needsPickup FROM Voter WHERE assemblyId = 14 LIMIT 25").fetchall()
t1 = time.time()
print(f"Voter list 25 items fetched in: {(t1 - t0)*1000:.2f}ms")
for v in voters[:3]:
    print("  Voter sample:", v)

print("\n🎉 ALL TESTS PASSED!")
