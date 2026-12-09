# -*- coding: utf-8 -*-
import sqlite3
import re
import os
import sys

# Connect to the live VPS SQLite database
DB_PATH = "/home/hello/voteraction/prisma/dev.db" if os.path.exists("/home/hello/voteraction/prisma/dev.db") else "prisma/dev.db"
conn = sqlite3.connect(DB_PATH, timeout=60.0)
cursor = conn.cursor()

# Get assembly ID for 166
cursor.execute("SELECT id FROM Assembly WHERE number = 166 LIMIT 1")
row = cursor.fetchone()
if not row:
    print("Assembly 166 not found!")
    sys.exit(1)
assembly_id = row[0]
print(f"Target Assembly: 166 (ID: {assembly_id})")

# Comprehensive English -> Hindi Dictionary for UP Booths & Villages
CUSTOM_DICT = {
    'P.V.': 'प्राथमिक विद्यालय',
    'P.S.': 'प्राथमिक विद्यालय',
    'PV': 'प्राथमिक विद्यालय',
    'PS': 'प्राथमिक विद्यालय',
    'U.P.V.': 'उच्च प्राथमिक विद्यालय',
    'U.P.S.': 'उच्च प्राथमिक विद्यालय',
    'UPV': 'उच्च प्राथमिक विद्यालय',
    'UPS': 'उच्च प्राथमिक विद्यालय',
    'S.V.M.': 'सरस्वती विद्या मंदिर',
    'SVM': 'सरस्वती विद्या मंदिर',
    'S.S.M.': 'सरस्वती शिशु मंदिर',
    'SSM': 'सरस्वती शिशु मंदिर',
    'H.S.S.': 'हायर सेकेंडरी स्कूल',
    'H. S. SCHOOL': 'हायर सेकेंडरी स्कूल',
    'H.S. SCHOOL': 'हायर सेकेंडरी स्कूल',
    'HSS': 'हायर सेकेंडरी स्कूल',
    'INTER COLLEGE': 'इण्टर कॉलेज',
    'I.C.': 'इण्टर कॉलेज',
    'IC': 'इण्टर कॉलेज',
    'J.H.S.': 'जूनियर हाई स्कूल',
    'JHS': 'जूनियर हाई स्कूल',
    'PANCHAYAT GHAR': 'पंचायत घर',
    'VIKAS KHAND': 'विकास खंड',
    'NAGAR PANCHAYAT': 'नगर पंचायत',
    'KANYA': 'कन्या',
    'BALIKA': 'बालिका',
    'SAMUDAIK BHAWAN': 'सामुदायिक भवन',
    'M.': 'मजरा',
    
    # Specific Places & Localities in Bhagwantnagar / Unnao
    'GANGA': 'गंगा', 'PRASAD': 'प्रसाद', 'MAHTO': 'महतो', 'KATARI': 'कटरी', 'KATRI': 'कटरी',
    'PIPAR': 'पीपर', 'KHERA': 'खेड़ा', 'KHERI': 'खेड़ी', 'RAVIDAS': 'रविदास', 'NAGAR': 'नगर',
    'LOHIYA': 'लोहिया', 'DR': 'डॉ.', 'DR.': 'डॉ.', 'JURAKHAN': 'जुराखन', 'RAMCHARAMAU': 'रामचरमऊ',
    'RAJVA': 'रजवा', 'LAKHAPUR': 'लखापुर', 'ALUHAPUR': 'अलुहापुर', 'SERSA': 'सेरसा',
    'BANTHAR': 'बंथरा', 'POTARIHA': 'पोतरीहा', 'POTRIHA': 'पोतरीहा', 'BABA': 'बाबा',
    'KORARI': 'कोरारी', 'KALA': 'कलां', 'KHURD': 'खुर्द', 'MALAUNA': 'मलौना', 'MADAUNA': 'मदौना',
    'MAGARWARA': 'मगरवारा', 'HADHA': 'हड़हा', 'HADH': 'हड़हा', 'BRHAMNAGAR': 'बृम्हनगर',
    'BRAHMNAGAR': 'बृम्हनगर', 'SAWAIN': 'सवाइन', 'GANESH': 'गणेश', 'HARPUR': 'हरपुर',
    'KALYANPUR': 'कल्याणपुर', 'SHIVPURI': 'शिवपुरी', 'RAMPUR': 'रामपुर', 'BHAGWANTNAGAR': 'भगवंतनगर',
    'BIHAR': 'बिहार', 'PATAN': 'पाटन', 'SUMERPUR': 'सुमेरपुर', 'BIGHAPUR': 'बीघापुर',
    'KHAJURHA': 'खजुरहा', 'ACHALGANJ': 'अचलगंज', 'PUR': 'पुर', 'GAON': 'गांव',
    'SARVAGAR': 'सरवागर', 'SATAN': 'सातन', 'ASAREKHERA': 'असरेखेड़ा', 'ASREKHERA': 'असरेखेड़ा',
    'KALUA': 'कलुआ', 'KISAKHERA': 'कीसाखेड़ा', 'SWAMI': 'स्वामी', 'SAIDPUR': 'सैदपुर',
    'RADHAGANJ': 'राधागंज', 'SHASTRI': 'शास्त्री', 'RAWATPUR': 'रावतपुर', 'MURATPUR': 'मूरतपुर',
    'UDWATPUR': 'उदवतपुर', 'AKOHARI': 'अकोहरी', 'GURBAKSHGANJ': 'गुरबक्शगंज', 'PARAW': 'पड़ाव',
    'DULHAPUR': 'दुल्हापुर', 'CHANDPUR': 'चांदपुर', 'DHANNA': 'धन्ना', 'TIWARI': 'तिवारी',
    'SHUKLA': 'शुक्ला', 'MISHRA': 'मिश्रा', 'PANDEY': 'पांडेय', 'DUBEY': 'दुबे',
    'SINGH': 'सिंह', 'THAKUR': 'ठाकुर', 'LALA': 'लाला', 'CHAUDHARY': 'चौधरी',
    'JAGATNAGAR': 'जगतनगर', 'MAHESHPUR': 'महेशपुर', 'NANDPUR': 'नंदपुर', 'SUKHAPUR': 'सुखापुर',
    'CHAK': 'चक', 'UTTAR': 'उत्तर', 'DAKSHIN': 'दक्षिण', 'PURV': 'पूर्व', 'PASCHIM': 'पश्चिम',
    'MADHYA': 'मध्य', 'BHAG': 'भाग', 'STHIT': 'स्थित', 'BHAWAN': 'भवन', 'VILLAGE': 'गांव'
}

# Phonetic char rules
MULTI_CHARS = [
    ('ksh', 'क्ष'), ('gy', 'ज्ञ'), ('tr', 'त्र'), ('sh', 'श'), ('ch', 'च'),
    ('kh', 'ख'), ('gh', 'घ'), ('th', 'थ'), ('dh', 'ध'), ('ph', 'फ'),
    ('bh', 'भ'), ('ee', 'ई'), ('oo', 'ऊ'), ('aa', 'आ'), ('ai', 'ऐ'), ('au', 'औ'),
    ('an', 'न'), ('am', 'म')
]

SINGLE_CHARS = {
    'a': 'ा', 'b': 'ब', 'c': 'क', 'd': 'द', 'e': 'े', 'f': 'फ', 'g': 'ग',
    'h': 'ह', 'i': 'ि', 'j': 'ज', 'k': 'क', 'l': 'ल', 'm': 'म', 'n': 'न',
    'o': 'ो', 'p': 'प', 'q': 'क', 'r': 'र', 's': 'स', 't': 'त', 'u': 'ु',
    'v': 'व', 'w': 'व', 'x': 'क्स', 'y': 'य', 'z': 'ज़'
}

def transliterate_word(w):
    clean = re.sub(r'[^a-zA-Z]', '', w).upper()
    if not clean:
        return w
    if clean in CUSTOM_DICT:
        return CUSTOM_DICT[clean]
    
    # Fallback phonetic
    res = clean.lower()
    for p, r in MULTI_CHARS:
        res = res.replace(p, r)
    out = ""
    for ch in res:
        out += SINGLE_CHARS.get(ch, ch)
    # Fix starting matras
    if out.startswith('ा'): out = 'आ' + out[1:]
    elif out.startswith('ि'): out = 'इ' + out[1:]
    elif out.startswith('े'): out = 'ए' + out[1:]
    elif out.startswith('ो'): out = 'ओ' + out[1:]
    elif out.startswith('ु'): out = 'उ' + out[1:]
    return out

def to_hindi_booth(raw):
    if not raw:
        return ""
    t = raw.strip()
    
    # Standard prefix normalization
    t = re.sub(r'\bU\.?P\.?S\.?\b|\bU\.?P\.?V\.?\b', 'उच्च प्राथमिक विद्यालय', t, flags=re.IGNORECASE)
    t = re.sub(r'\bP\.?S\.?\b|\bP\.?V\.?\b', 'प्राथमिक विद्यालय', t, flags=re.IGNORECASE)
    t = re.sub(r'\bS\.?V\.?M\.?\b', 'सरस्वती विद्या मंदिर', t, flags=re.IGNORECASE)
    t = re.sub(r'\bS\.?S\.?M\.?\b', 'सरस्वती शिशु मंदिर', t, flags=re.IGNORECASE)
    t = re.sub(r'\bH\.?\s*S\.?\s*SCHOOL\b|\bH\.?S\.?S\.?\b', 'हायर सेकेंडरी स्कूल', t, flags=re.IGNORECASE)
    t = re.sub(r'\bINTER\s+COLLEGE\b|\bI\.?C\.?\b', 'इण्टर कॉलेज', t, flags=re.IGNORECASE)
    t = re.sub(r'\bPANCHAYAT\s+GHAR\b', 'पंचायत घर', t, flags=re.IGNORECASE)
    t = re.sub(r'\bSAMUDAIK\s+BHAWAN\b', 'सामुदायिक भवन', t, flags=re.IGNORECASE)
    t = re.sub(r'\bKANYA\b', 'कन्या', t, flags=re.IGNORECASE)
    t = re.sub(r'\bBALIKA\b', 'बालिका', t, flags=re.IGNORECASE)
    t = re.sub(r'\bR\.?\s*N\.?\s*([0-9]+)|\bROOM\s+NO\.?\s*([0-9]+)|\bK\.?\s*S\.?\s*([0-9]+)', r'क०सं० \1\2\3', t, flags=re.IGNORECASE)
    t = re.sub(r'\bM\.\s*', 'मजरा ', t, flags=re.IGNORECASE)
    
    tokens = re.split(r'([\s,\.\/\-_]+)', t)
    out_tokens = []
    for tok in tokens:
        if re.search(r'[a-zA-Z]', tok):
            out_tokens.append(transliterate_word(tok))
        else:
            out_tokens.append(tok)
    
    res = "".join(out_tokens)
    res = re.sub(r'\s+', ' ', res).strip()
    return res

def extract_village(raw, hi_booth):
    # Remove institution words and room numbers to get locality
    clean = hi_booth
    clean = re.sub(r'(प्राथमिक विद्यालय|उच्च प्राथमिक विद्यालय|सरस्वती विद्या मंदिर|सरस्वती शिशु मंदिर|हायर सेकेंडरी स्कूल|इण्टर कॉलेज|जूनियर हाई स्कूल|पंचायत घर|सामुदायिक भवन|अतिरिक्त कक्ष|क०सं०|[0-9०-९]+)', '', clean)
    clean = re.sub(r'[.,\-_/]', ' ', clean)
    clean = re.sub(r'\s+', ' ', clean).strip()
    return clean or hi_booth

print("Processing all 517 booths of Bhagwantnagar...")

cursor.execute("SELECT id, number, name, nameHi FROM Booth WHERE assemblyId = ? ORDER BY number ASC", (assembly_id,))
booths = cursor.fetchall()

updated_booths = 0
updated_voters = 0

for b_id, b_num, b_name, b_hi in booths:
    new_hi = to_hindi_booth(b_name)
    village = extract_village(b_name, new_hi)
    
    # Update Booth table
    cursor.execute("""
        UPDATE Booth 
        SET nameHi = ?, villageNameHi = ?, name = ?
        WHERE id = ?
    """, (new_hi, village, new_hi, b_id))
    updated_booths += 1
    
    # Update Voters of this booth who currently have village = 'वार्ड' or numeric/blank
    cursor.execute("""
        UPDATE Voter
        SET village = ?, villageHi = ?, villageEn = ?
        WHERE assemblyId = ? AND boothNumber = ? AND (village = 'वार्ड' OR village = 'वार्ड नं.' OR village = 'संख्या :' OR village IS NULL OR village = '')
    """, (village, village, village, assembly_id, b_num))
    updated_voters += cursor.rowcount

conn.commit()
print(f"Successfully updated {updated_booths} booths in Booth table!")
print(f"Successfully assigned real village names to {updated_voters} voters!")

# Verify distinct villages count now
cursor.execute("SELECT COUNT(DISTINCT village) FROM Voter WHERE assemblyId = ?", (assembly_id,))
distinct_v = cursor.fetchone()[0]
print(f"Total distinct villages now in Bhagwantnagar: {distinct_v}")

conn.close()
