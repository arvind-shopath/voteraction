import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- VOTER TABLE COLUMNS ---")
c.execute("PRAGMA table_info(Voter)")
cols = [r[1] for r in c.fetchall()]
print(cols)

print("\n--- NON-NULL / INTERESTING VALUES IN VOTER TABLE ---")
for field in ['supportStatus', 'favour', 'votedParty', 'isContacted', 'opinion', 'targetParty', 'politicalLeaning']:
    if field in cols:
        print(f"\nChecking field: {field}")
        for r in c.execute(f"SELECT {field}, count(*) FROM Voter WHERE {field} IS NOT NULL GROUP BY {field}").fetchall():
            print(" ", r)

print("\n--- ELECTION HISTORY TABLE (BOOTH RESULTS) ---")
c.execute("PRAGMA table_info(ElectionHistory)")
print([r[1] for r in c.fetchall()])
for r in c.execute("SELECT * FROM ElectionHistory LIMIT 5").fetchall():
    print(" ", r)

print("\n--- BOOTH TABLE COLUMNS & SAMPLE ---")
c.execute("PRAGMA table_info(Booth)")
print([r[1] for r in c.fetchall()])
for r in c.execute("SELECT id, assemblyId, number, name, totalVoters FROM Booth LIMIT 5").fetchall():
    print(" ", r)

print("\n--- VOTER FEEDBACK TABLE ---")
c.execute("PRAGMA table_info(VoterFeedback)")
print([r[1] for r in c.fetchall()])
for r in c.execute("SELECT * FROM VoterFeedback LIMIT 5").fetchall():
    print(" ", r)

print("\n--- POLL SURVEY VOTE TABLE ---")
c.execute("PRAGMA table_info(PollSurveyVote)")
print([r[1] for r in c.fetchall()])
for r in c.execute("SELECT * FROM PollSurveyVote LIMIT 5").fetchall():
    print(" ", r)
