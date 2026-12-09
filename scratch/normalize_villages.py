import sqlite3
import re

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=60.0)
conn.execute("PRAGMA busy_timeout = 60000;")
c = conn.cursor()

def clean_village_name(v):
    if not v:
        return 'अन्य'
    v = v.strip()
    # Strip leading section numbers like "1- ", "2- ", "01-", etc.
    cleaned = re.sub(r'^[0-9०-९]+[-.\s/]+\s*', '', v).strip()
    # OCR fix for Ghazipur assembly
    if 'धकमुबारक मोहिउद्दीन' in cleaned:
        cleaned = 'चकमुबारक मोहिउद्दीन उर्फ जंजीरपुर'
    return cleaned if cleaned else v

print("Starting village name normalization across all voters...")

# Find all distinct villages that have prefixes
c.execute("SELECT DISTINCT village FROM Voter WHERE village GLOB '[0-9]*' OR village LIKE '%धकमुबारक मोहिउद्दीन%'")
prefixed = c.fetchall()
print(f"Found {len(prefixed)} distinct prefixed village strings to update.")

updated_count = 0
for r in prefixed:
    old_val = r[0]
    new_val = clean_village_name(old_val)
    if old_val != new_val:
        res = c.execute("UPDATE Voter SET village = ? WHERE village = ?", (new_val, old_val))
        updated_count += res.rowcount
        print(f"Updated: '{old_val}' -> '{new_val}' ({res.rowcount} voters)")

conn.commit()
print(f"✅ Finished! Total {updated_count} voter rows updated with clean village names.")
