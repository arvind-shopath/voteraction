import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

print("--- USERS ---")
c.execute("PRAGMA table_info(User)")
user_cols = [r[1] for r in c.fetchall()]
print(user_cols)

print("\n--- SAMPLE USERS ---")
select_cols = [col for col in ['id', 'name', 'username', 'role', 'assemblyId', 'campaignId', 'party'] if col in user_cols]
for r in c.execute(f"SELECT {', '.join(select_cols)} FROM User LIMIT 10").fetchall():
    print(r)

print("\n--- CAMPAIGNS ---")
c.execute("PRAGMA table_info(Campaign)")
camp_cols = [r[1] for r in c.fetchall()]
print(camp_cols)
for r in c.execute("SELECT * FROM Campaign LIMIT 5").fetchall():
    print(r)

print("\n--- ASSEMBLIES ---")
c.execute("PRAGMA table_info(Assembly)")
asm_cols = [r[1] for r in c.fetchall()]
print(asm_cols)
for r in c.execute("SELECT * FROM Assembly LIMIT 10").fetchall():
    print(r)
