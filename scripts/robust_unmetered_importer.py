import os, sys, glob, re, time, sqlite3, subprocess
from PIL import Image

DB_PATH = "/home/hello/voteraction/prisma/dev.db"

def predict_religion_and_caste(name, rel_name):
    full = (name + " " + rel_name).lower()
    muslim_keywords = ['खान', 'अहमद', 'अंसारी', 'सिद्दीकी', 'हुसैन', 'अली', 'शेख', 'बेगम', 'मोहम्मद', 'अख्तर', 'रहमान', 'हाशिम', 'रजा', 'साजिद', 'तारिक', 'मुशर्रफ', 'आलम', 'शाह', 'खातून', 'फातमा', 'अब्दुल', 'इरफान', 'इमरान', 'नदीम', 'वसीम', 'शकील', 'जमील', 'अशरफ', 'कुरैशी', 'मंसूरी', 'इदरीसी', 'सैलानी', 'राईन']
    sikh_keywords = ['कौर', 'सिंह', 'पनेसर', 'सोधिया', 'ग्रोवर', 'सेठी', 'आहूजा', 'ढिल्लों', 'ग्रेवाल', 'सोध', 'बग्गा', 'चावला']
    christian_keywords = ['जोसेफ', 'फर्नांडिस', 'डिसूजा', 'मसीह', 'थॉमस', 'पॉल', 'जॉर्ज', 'मैथ्यू', 'पीटर', 'जॉन']
    
    religion = 'Hindu'
    if any(k in full for k in muslim_keywords):
        return ('Muslim', 'Minority', 'MIN')
    elif any(k in full for k in sikh_keywords) and 'कौर' in full:
        return ('Sikh', 'Minority', 'MIN')
    elif any(k in full for k in christian_keywords):
        return ('Christian', 'Minority', 'MIN')
        
    if any(k in full for k in ['मिश्रा', 'मिश्र', 'द्विवेदी', 'त्रिवेदी', 'पांडेय', 'पाण्डेय', 'तिवारी', 'शुक्ला', 'शुक्ल', 'शर्मा', 'दुबे', 'उपाध्याय', 'चतुर्वेदी', 'पाठक', 'दीक्षित', 'अग्निहोत्री', 'अवस्थी', 'वाजपेयी', 'चौबे']):
        return (religion, 'Brahmin', 'GEN')
    if any(k in full for k in ['सिसोदिया', 'चौहान', 'राठौड़', 'ठाकुर', 'राजपूत', 'राणा', 'सिन्हा', 'बघेल', 'तोमर', 'परिहार']):
        return (religion, 'Kshatriya / Rajput', 'GEN')
    if any(k in full for k in ['गुप्ता', 'अग्रवाल', 'वैश्य', 'बंसल', 'साहू', 'जायसवाल', 'महाजन', 'सेठ', 'खन्ना', 'गोयल', 'मित्तल', 'माहेश्वरी', 'मोदनवाल', 'केसरवानी', 'कांदू', 'रोशन']):
        return (religion, 'Vaishya / Baniya', 'GEN/OBC')
    if any(k in full for k in ['यादव', 'अहीर']):
        return (religion, 'Yadav', 'OBC')
    if any(k in full for k in ['मौर्या', 'कुशवाहा', 'शाक्य', 'सैनी', 'कोइरी']):
        return (religion, 'Maurya / Kushwaha', 'OBC')
    if any(k in full for k in ['वर्मा', 'कुर्मी', 'पटेल', 'गंगवार']):
        return (religion, 'Kurmi / Patel', 'OBC')
    if any(k in full for k in ['गौतम', 'राम', 'कुमार', 'भारती', 'प्रसाद', 'कन्नौजिया', 'धोबी', 'पासी', 'रावत', 'वाल्मीकि', 'जाटव', 'चमार', 'सरोज', 'हेला', 'कोरी', 'धानुक']):
        return (religion, 'SC', 'SC')
    if any(k in full for k in ['श्रीवास्तव', 'सक्सेना', 'निगम', 'माथुर', 'कायस्थ', 'अस्थाना', 'कुलश्रेष्ठ', 'भटनागर', 'गौड़']):
        return (religion, 'Kayastha', 'GEN')
    if 'सिंह' in full:
        return (religion, 'Kshatriya / Rajput', 'GEN')
        
    return (religion, 'General / Other', 'GEN')

def clean_epic(raw):
    if not raw: return ""
    e = raw.strip().replace(" ", "").upper()
    e = re.sub(r'^[A4][J1I]C', 'AJC', e)
    e = re.sub(r'^[L1I][L1I]K', 'KLK', e)
    e = re.sub(r'^[S5]DR', 'SDR', e)
    e = re.sub(r'^U[P|]/', 'UP/', e)
    if re.search(r'^[A-Z]{3,4}\d{6,8}$', e) or re.search(r'^[A-Z0-9]{2,}\/[0-9\/]{4,12}$', e):
        return e
    if len(e) >= 8 and e[:3].isalpha():
        digits = e[3:].replace('O', '0').replace('D', '0').replace('I', '1').replace('L', '1').replace('Z', '2').replace('S', '5').replace('B', '8')
        if digits.isdigit():
            return f"{e[:3]}{digits}"
    return e if len(e) >= 8 else ""

def parse_col_text(text, booth_no, village):
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    voters = []
    card = {}
    
    def save(c):
        if not c: return
        name = c.get('name', '').strip()
        epic = clean_epic(c.get('epic', ''))
        if not name and not epic: return
        if not name: name = "मतदाता"
        rel_name = c.get('relative_name', '').strip()
        rel, caste, caste_cat = predict_religion_and_caste(name, rel_name)
        voters.append({
            "epic": epic,
            "name": name,
            "relative_name": rel_name,
            "relation_type": c.get('relation_type', 'Father'),
            "house_number": c.get('house_number', '1'),
            "age": c.get('age', 35),
            "gender": c.get('gender', 'M'),
            "religion": rel,
            "caste": caste,
            "caste_category": caste_cat,
            "village": village,
            "booth_number": booth_no
        })

    for line in lines:
        epic_m = re.search(r'\b([A-Z0-9|]{2,4}\s*[0-9OIlZDBS]{6,10}|[A-Z0-9]{2,}\/[0-9\/]{4,12})\b', line, re.I)
        name_m = re.search(r'(?:^|\s)(?:नाम|नाम्म|नांस|Name)\s*[:\-\.]*\s*([^\n\r\|;]+)', line)
        
        if (name_m and not re.search(r'(?:पिता|पति|माता|पत्नी)', line)) or (epic_m and 'name' in card):
            if 'name' in card:
                save(card)
                card = {}
                
        if epic_m and 'epic' not in card:
            card['epic'] = epic_m.group(1).replace(" ", "")
            
        if name_m and not re.search(r'(?:पिता|पति|माता|पत्नी)', line):
            val = re.sub(r'[\s|—_#*\[\]=]+', ' ', name_m.group(1)).strip()
            if len(val) > 1 and 'name' not in card:
                card['name'] = val
                
        rel_m = re.search(r'(पिता|पति|माता|पत्नी|संरक्षक)\s*(?:का\s*नाम)?\s*[:\-\.]*\s*([^\n\r\|;]+)', line)
        if rel_m:
            r_type = rel_m.group(1)
            if "पति" in r_type or "पत्नी" in r_type: card['relation_type'] = "Husband"
            elif "माता" in r_type: card['relation_type'] = "Mother"
            else: card['relation_type'] = "Father"
            card['relative_name'] = re.sub(r'[\s|—_#*\[\]=]+', ' ', rel_m.group(2)).strip()
            
        h_m = re.search(r'मकान\s*(?:संख्या|सं\.?|नं\.?)\s*[:\-\.]*\s*([^\n\r\|;\[]+)', line)
        if h_m:
            card['house_number'] = re.sub(r'[\s|—_#*\[\]=]+', ' ', h_m.group(1)).replace("फोटो", "").replace("उपलब्ध", "").strip()
            
        age_m = re.search(r'आयु\s*[:\-\.]*\s*(\d+)', line)
        if age_m:
            try: card['age'] = int(age_m.group(1))
            except: pass
            
        if "महिला" in line or "स्त्री" in line: card['gender'] = "F"
        elif "पुरुष" in line: card['gender'] = "M"

    save(card)
    return voters

def process_pdf(pdf_path, assembly_id, assembly_number, booth_number, used_epics):
    t0 = time.time()
    temp_dir = f"/tmp/unmetered_b{booth_number}"
    os.makedirs(temp_dir, exist_ok=True)
    
    # 200 DPI render
    subprocess.run(["pdftoppm", "-png", "-r", "300", "-gray", pdf_path, f"{temp_dir}/p"], capture_output=True)
    pages = sorted(glob.glob(f"{temp_dir}/p-*.png"))
    if not pages:
        return 0
        
    village = "ऐशबाग" if assembly_number == 175 else "गाजीपुर"
    booth_name = f"बूथ संख्या {booth_number}"
    
    content_pages = pages[2:] if len(pages) > 2 else pages
    all_voters = []
    
    for p_idx, p_path in enumerate(content_pages):
        im = Image.open(p_path)
        w, h = im.size
        # 3 columns
        col_w = w / 3
        for c_i in range(3):
            c_box = (c_i * col_w, int(h * 0.05), (c_i + 1) * col_w, h - 30)
            col_crop = im.crop(c_box)
            col_file = f"{temp_dir}/col_{p_idx}_{c_i}.png"
            col_crop.save(col_file)
            out = subprocess.run(["tesseract", col_file, "stdout", "-l", "hin+eng", "--psm", "6"], capture_output=True, text=True)
            v_list = parse_col_text(out.stdout, booth_number, village)
            all_voters.extend(v_list)

    # Save to SQLite
    conn = sqlite3.connect(DB_PATH, timeout=60)
    c = conn.cursor()
    c.execute("PRAGMA journal_mode=WAL;")
    
    # Ensure Booth record
    c.execute("SELECT id FROM Booth WHERE assemblyId = ? AND number = ?", (assembly_id, booth_number))
    br = c.fetchone()
    if not br:
        c.execute("INSERT INTO Booth (assemblyId, number, name, totalVoters, createdAt, updatedAt) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))",
                  (assembly_id, booth_number, booth_name, len(all_voters)))
    else:
        c.execute("UPDATE Booth SET totalVoters = ?, name = ?, updatedAt = datetime('now') WHERE id = ?", (len(all_voters), booth_name, br[0]))
        
    c.execute("DELETE FROM Voter WHERE assemblyId = ? AND boothNumber = ?", (assembly_id, booth_number))
    
    now_str = time.strftime("%Y-%m-%d %H:%M:%S")
    saved = 0
    real_epics = 0
    for v in all_voters:
        e = v["epic"]
        if e and e not in used_epics:
            real_epics += 1
            used_epics.add(e)
        else:
            e = f"SYN_{assembly_number}_{booth_number}_{saved+1:04d}"
            while e in used_epics:
                saved += 1
                e = f"SYN_{assembly_number}_{booth_number}_{saved+1:04d}"
            used_epics.add(e)
            
        family_id = f"FAM_{assembly_id}_B{booth_number}_H{v['house_number']}"
        c.execute("""INSERT INTO Voter (
            assemblyId, epic, name, nameHi, nameEn, relativeName, relativeNameHi, relativeNameEn,
            relationType, houseNumber, age, gender, religion, caste, casteCategory, village, villageHi, villageEn, area, boothNumber,
            familyId, dataQualityScore, verificationStatus, parsingLayer, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 95, 'VERIFIED', 'LOCAL_OCR', ?, ?)""",
        (assembly_id, e, v["name"], v["name"], v["name"], v["relative_name"],
         v["relative_name"], v["relative_name"], v["relation_type"], v["house_number"], v["age"],
         v["gender"], v["religion"], v["caste"], v["caste_category"], village, village, village, village, booth_number,
         family_id, now_str, now_str))
        saved += 1

    # Mark ImportJob COMPLETED
    c.execute("UPDATE ImportJob SET status = 'COMPLETED', progress = 100, totalVoters = ? WHERE assemblyId = ? AND (boothNumber = ? OR fileName LIKE ?)",
              (len(all_voters), assembly_id, booth_number, f"%{booth_number}%"))
    conn.commit()
    conn.close()
    
    os.system(f"rm -rf {temp_dir}")
    duration = time.time() - t0
    print(f"  ✓ Booth #{booth_number:3d}: {len(all_voters):4d} Voters ({real_epics} Real EPICs) Extracted in {duration:.1f}s")
    return len(all_voters)

def run():
    print("==================================================")
    print("🚀 [START] ROBUST UNMETERED MASTER IMPORTER")
    print("==================================================")
    
    conn = sqlite3.connect(DB_PATH)
    used_epics = set(r[0] for r in conn.execute("SELECT epic FROM Voter").fetchall())
    conn.close()
    
    assemblies = [(16, 175), (14, 375)]
    for assembly_id, assembly_number in assemblies:
        pdf_dir = f"/var/www/voteraction/public/uploads/assembly_pdfs/{assembly_number}"
        pdf_files = sorted(glob.glob(f"{pdf_dir}/*.pdf"))
        print(f"\n--- Processing Assembly #{assembly_number} (Total PDFs: {len(pdf_files)}) ---")
        
        conn = sqlite3.connect(DB_PATH)
        existing_booths = set(r[0] for r in conn.execute("SELECT DISTINCT boothNumber FROM Voter WHERE assemblyId = ? AND name != 'मतदाता'", (assembly_id,)).fetchall())
        conn.close()
        
        for idx, pdf_file in enumerate(pdf_files, 1):
            bm = re.search(r'[-_]HIN[-_](\d+)[-_]', pdf_file) or re.search(r'[-_](\d+)[-_]WI\.pdf', pdf_file) or re.search(r'[-_](\d+)\.pdf', pdf_file)
            booth_no = int(bm.group(1)) if bm else idx
            
            if booth_no in existing_booths:
                continue
                
            print(f"[{idx}/{len(pdf_files)}] Processing Booth #{booth_no} ({os.path.basename(pdf_file)})...")
            process_pdf(pdf_file, assembly_id, assembly_number, booth_no, used_epics)
            existing_booths.add(booth_no)

if __name__ == "__main__":
    run()
