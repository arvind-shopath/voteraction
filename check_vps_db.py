import sqlite3

conn = sqlite3.connect('/home/hello/voteraction/prisma/dev.db')
cursor = conn.cursor()

cursor.execute("PRAGMA table_info(ImportJob);")
cols = [c[1] for c in cursor.fetchall()]
print("ImportJob columns:", cols)

cursor.execute(f"SELECT * FROM ImportJob WHERE assemblyId = 18 ORDER BY id DESC LIMIT 10;")
for r in cursor.fetchall():
    print(r)

cursor.execute("SELECT status, count(1) FROM ImportJob GROUP BY status;")
print("Status counts:", cursor.fetchall())

conn.close()
