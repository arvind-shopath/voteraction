import sqlite3
import os

DB_PATH = '/home/hello/voteraction/prisma/dev.db' if os.path.exists('/home/hello/voteraction/prisma/dev.db') else 'prisma/dev.db'

def main():
    print(f"Connecting to live SQLite database at {DB_PATH}...")
    con = sqlite3.connect(DB_PATH, timeout=120.0)
    cur = con.cursor()

    statements = [
        ("Muslim General", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = CASE WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN 'मुस्लिम' ELSE subCaste END WHERE caste IN ('मुस्लिम समुदाय', 'मुस्लिम')"),
        ("Khan", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'खान' WHERE caste = 'खान'"),
        ("Ansari", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'अंसारी' WHERE caste = 'अंसारी'"),
        ("Sheikh", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'शेख' WHERE caste = 'शेख'"),
        ("Qureshi", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'कुरैशी' WHERE caste = 'कुरैशी'"),
        ("Syed", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'सैय्यद' WHERE caste IN ('सैयद', 'सैय्यद')"),
        ("Siddiqui", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'सिद्दीकी' WHERE caste = 'सिद्दीकी'"),
        ("Shah/Fakir", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'शाह' WHERE caste IN ('शाह/फकीर', 'शाह', 'फकीर')"),
        ("Mansuri", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'मंसूरी' WHERE caste = 'मंसूरी'"),
        ("Malik", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = 'मलिक' WHERE caste = 'मलिक'"),
        ("Muslim others", "UPDATE Voter SET caste = 'मुस्लिम', religion = 'मुस्लिम', casteCategory = 'Minority', subCaste = caste WHERE caste IN ('सलमानी', 'उस्मानी', 'पठान', 'फारूकी')"),
        
        ("Panchal", "UPDATE Voter SET caste = 'पंचाल', religion = 'हिन्दू', casteCategory = 'OBC', subCaste = CASE WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN 'विश्वकर्मा' ELSE subCaste END WHERE caste IN ('विश्वकर्मा', 'बढ़ई', 'लोहार')"),
        ("Tyagi", "UPDATE Voter SET caste = 'ब्राह्मण', subCaste = 'त्यागी', religion = 'हिन्दू', casteCategory = 'General' WHERE caste = 'त्यागी' OR subCaste = 'त्यागी'"),
        ("Kshatriya", "UPDATE Voter SET caste = 'क्षत्रिय', religion = 'हिन्दू', casteCategory = 'General' WHERE caste IN ('क्षत्रिय/राजपूत', 'राजपूत', 'ठाकुर')"),
        ("Lala", "UPDATE Voter SET caste = 'लाला', religion = 'हिन्दू', casteCategory = 'General' WHERE caste IN ('कायस्थ/लाला', 'कायस्थ')"),
        ("Ahir", "UPDATE Voter SET caste = 'अहीर', religion = 'हिन्दू', casteCategory = 'OBC', subCaste = CASE WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN 'यादव' ELSE subCaste END WHERE caste = 'यादव'"),
        ("Kurmi", "UPDATE Voter SET caste = 'कुर्मी', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('कुर्मी/पटेल', 'पटेल')"),
        ("Vaishya", "UPDATE Voter SET caste = 'वैश्य', religion = 'हिन्दू', casteCategory = 'General' WHERE caste IN ('वैश्य/बनिया', 'बनिया')"),
        ("Pal", "UPDATE Voter SET caste = 'पाल', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('पाल/बघेल', 'बघेल')"),
        ("Nai", "UPDATE Voter SET caste = 'नाई', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('नाई/सैनी', 'नाई/सेन', 'सेन')"),
        ("Kushwaha", "UPDATE Voter SET caste = 'कुशवाहा', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('मौर्य/कुशवाहा', 'मौर्य')"),
        ("Lodh", "UPDATE Voter SET caste = 'लोध', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('लोध/लोधी', 'लोधी')"),
        ("Nishad", "UPDATE Voter SET caste = 'निषाद', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste IN ('कश्यप/निषाद', 'बिंद')"),
        ("Dhobi", "UPDATE Voter SET caste = 'धोबी', religion = 'हिन्दू', casteCategory = 'SC' WHERE caste = 'धोबी/कनौजिया'"),
        ("Jatav", "UPDATE Voter SET caste = 'जाटव', religion = 'हिन्दू', casteCategory = 'SC' WHERE caste = 'जाटव/रविदास'"),
        ("Kumhar", "UPDATE Voter SET caste = 'कुम्हार', religion = 'हिन्दू', casteCategory = 'OBC' WHERE caste = 'प्रजापति/कुम्हार'"),
        ("Khatik", "UPDATE Voter SET caste = 'खटीक', religion = 'हिन्दू', casteCategory = 'SC' WHERE caste = 'सोनकर/खटीक'"),
        ("Valmiki", "UPDATE Voter SET caste = 'वाल्मीकि', religion = 'हिन्दू', casteCategory = 'SC' WHERE caste = 'बाल्मीकि'"),
        ("Hindu Spelling", "UPDATE Voter SET religion = 'हिन्दू' WHERE religion IN ('हिंदू', 'Hindu')")
    ]

    for label, sql in statements:
        cur.execute(sql)
        print(f"  [{label}] Rows affected: {cur.rowcount}")

    con.commit()
    con.close()
    print("\n=== All updates committed successfully to live database! ===")

if __name__ == '__main__':
    main()
