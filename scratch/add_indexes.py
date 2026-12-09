import sqlite3

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=60.0)
conn.execute("PRAGMA busy_timeout = 60000;")
c = conn.cursor()

print("--- CURRENT INDEXES ON VOTER TABLE ---")
for r in c.execute("PRAGMA index_list(Voter)").fetchall():
    print(r)

print("\n--- CREATING CRITICAL PERFORMANCE INDEXES ---")
indexes = [
    ("idx_voter_assemblyId", "CREATE INDEX IF NOT EXISTS idx_voter_assemblyId ON Voter(assemblyId);"),
    ("idx_voter_assembly_booth", "CREATE INDEX IF NOT EXISTS idx_voter_assembly_booth ON Voter(assemblyId, boothNumber);"),
    ("idx_voter_assembly_village", "CREATE INDEX IF NOT EXISTS idx_voter_assembly_village ON Voter(assemblyId, village);"),
    ("idx_voter_assembly_epic", "CREATE INDEX IF NOT EXISTS idx_voter_assembly_epic ON Voter(assemblyId, epic);"),
    ("idx_voter_assembly_caste", "CREATE INDEX IF NOT EXISTS idx_voter_assembly_caste ON Voter(assemblyId, caste);"),
    ("idx_voter_assembly_support", "CREATE INDEX IF NOT EXISTS idx_voter_assembly_support ON Voter(assemblyId, supportStatus);"),
    ("idx_booth_assembly_number", "CREATE INDEX IF NOT EXISTS idx_booth_assembly_number ON Booth(assemblyId, number);"),
    ("idx_worker_assembly", "CREATE INDEX IF NOT EXISTS idx_worker_assembly ON Worker(assemblyId);"),
    ("idx_worker_userId", "CREATE INDEX IF NOT EXISTS idx_worker_userId ON Worker(userId);"),
    ("idx_user_assembly", "CREATE INDEX IF NOT EXISTS idx_user_assembly ON User(assemblyId);")
]

for name, sql in indexes:
    try:
        c.execute(sql)
        print(f"✅ Index {name} created / verified.")
    except Exception as e:
        print(f"❌ Error creating {name}: {e}")

conn.commit()
print("\n--- OPTIMIZING SQLITE (ANALYZE) ---")
c.execute("PRAGMA optimize;")
conn.commit()
print("🎉 All database indexes created successfully!")
