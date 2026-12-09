import sqlite3
import time
import os

DB_PATH = "/home/hello/voteraction/prisma/dev.db"

def main():
    print(f"[PYTHON FAST RECLUSTERING] Connecting to {DB_PATH}...")
    t0 = time.time()

    conn = sqlite3.connect(DB_PATH, timeout=120.0)
    conn.execute("PRAGMA busy_timeout = 120000;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    cur = conn.cursor()

    # 1. Create Index on Voter grouping fields
    print("1. Creating indexes on Voter table...")
    cur.execute('CREATE INDEX IF NOT EXISTS "idx_voter_familyId" ON "Voter"("familyId");')
    cur.execute('CREATE INDEX IF NOT EXISTS "idx_voter_bth_rel" ON "Voter"("assemblyId", "boothNumber", "religion", "casteCategory");')
    conn.commit()

    # 2. Set intelligent family IDs
    # Combining: Assembly + Booth + Cleaned Village + Cleaned HouseNo + Religion + CasteCategory + Cleaned RelativeName
    print("2. Generating intelligent family IDs by Booth + House + Religion + Caste + Relative...")
    cur.execute('''
        UPDATE "Voter"
        SET "familyId" = 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_' || 
            LOWER(REPLACE(REPLACE(COALESCE("village", 'v'), ' ', ''), '.', '')) || '_H' || 
            LOWER(REPLACE(REPLACE(REPLACE(COALESCE("houseNumber", '0'), ' ', ''), '-', ''), '/', '')) || '_' ||
            COALESCE("religion", 'Unk') || '_' ||
            COALESCE("casteCategory", 'Gen') || '_' ||
            LOWER(REPLACE(REPLACE(REPLACE(COALESCE("relativeName", "relativeNameHi", "relativeNameEn", 'x'), ' ', ''), '.', ''), '-', ''))
    ''')
    conn.commit()
    print("   Family IDs generated!")

    # 3. Create temp table for counts
    print("3. Calculating family sizes via temporary aggregation table...")
    cur.execute('DROP TABLE IF EXISTS "temp_fam_counts";')
    cur.execute('''
        CREATE TEMP TABLE "temp_fam_counts" AS
        SELECT "familyId", COUNT(*) as cnt
        FROM "Voter"
        WHERE "familyId" IS NOT NULL AND "familyId" != ''
        GROUP BY "familyId";
    ''')
    cur.execute('CREATE INDEX IF NOT EXISTS "idx_temp_fam_counts" ON "temp_fam_counts"("familyId");')

    cur.execute('''
        UPDATE "Voter"
        SET "familySize" = COALESCE((
            SELECT cnt FROM "temp_fam_counts" WHERE "temp_fam_counts"."familyId" = "Voter"."familyId"
        ), 1);
    ''')
    cur.execute('DROP TABLE IF EXISTS "temp_fam_counts";')
    conn.commit()
    print("   Family sizes updated!")

    # 4. Assign Head of Family (isHead = 1 for oldest voter)
    print("4. Assigning family heads (isHead = 1)...")
    cur.execute('UPDATE "Voter" SET "isHead" = 0;')
    cur.execute('DROP TABLE IF EXISTS "temp_fam_heads";')
    cur.execute('''
        CREATE TEMP TABLE "temp_fam_heads" AS
        SELECT v.id as head_id
        FROM "Voter" v
        INNER JOIN (
            SELECT "familyId", MAX(COALESCE(age, 0)) as max_age
            FROM "Voter"
            WHERE "familyId" IS NOT NULL AND "familyId" != ''
            GROUP BY "familyId"
        ) fmax ON v."familyId" = fmax."familyId" AND COALESCE(v.age, 0) = fmax.max_age
        GROUP BY v."familyId";
    ''')
    cur.execute('CREATE INDEX IF NOT EXISTS "idx_temp_fam_heads" ON "temp_fam_heads"("head_id");')

    cur.execute('''
        UPDATE "Voter"
        SET "isHead" = 1
        WHERE id IN (SELECT head_id FROM "temp_fam_heads");
    ''')
    cur.execute('DROP TABLE IF EXISTS "temp_fam_heads";')
    conn.commit()
    print("   Family heads assigned!")

    # 5. Summary Stats
    print("\n--- Summary Stats Across All Assemblies ---")
    cur.execute('''
        SELECT "assemblyId", COUNT(DISTINCT "familyId"), ROUND(AVG("familySize"), 2), MAX("familySize"), COUNT(*)
        FROM "Voter"
        GROUP BY "assemblyId";
    ''')
    for row in cur.fetchall():
        print(f"Assembly ID {row[0]}: Total Families={row[1]}, Avg Family Size={row[2]}, Max Family Size={row[3]}, Total Voters={row[4]}")

    print("\n--- Booth 5 (AC 166) Sample Families ---")
    cur.execute('''
        SELECT "village", "houseNumber", "religion", "casteCategory", "relativeName", "familySize", COUNT(*)
        FROM "Voter"
        WHERE "boothNumber" = 5
        GROUP BY "familyId"
        ORDER BY "familySize" DESC
        LIMIT 5;
    ''')
    for row in cur.fetchall():
        print(f"Village={row[0]}, House={row[1]}, Rel={row[2]}, Cat={row[3]}, RelativeName={row[4]}, FamilySize={row[5]}")

    conn.close()
    print(f"\n[DONE] Completed in {time.time() - t0:.2f} seconds!")

if __name__ == "__main__":
    main()
