import sqlite3
import time

DB_PATH = "/home/hello/voteraction/prisma/dev.db"

def main():
    print(f"Creating performance indexes on {DB_PATH}...")
    t0 = time.time()
    conn = sqlite3.connect(DB_PATH, timeout=60.0)
    conn.execute("PRAGMA busy_timeout = 60000;")
    cur = conn.cursor()

    indexes = [
        "CREATE INDEX IF NOT EXISTS idx_voter_bth_cat ON Voter(assemblyId, boothNumber, casteCategory);",
        "CREATE INDEX IF NOT EXISTS idx_voter_bth_caste ON Voter(assemblyId, boothNumber, caste);",
        "CREATE INDEX IF NOT EXISTS idx_worker_asm_type ON Worker(assemblyId, type);",
        "CREATE INDEX IF NOT EXISTS idx_voter_village_asm ON Voter(assemblyId, village);",
        "CREATE INDEX IF NOT EXISTS idx_voter_support_status ON Voter(assemblyId, supportStatus);"
    ]

    for idx_sql in indexes:
        cur.execute(idx_sql)
        print("Done:", idx_sql)

    conn.commit()
    conn.close()
    print(f"All performance indexes created in {time.time() - t0:.2f}s!")

if __name__ == "__main__":
    main()
