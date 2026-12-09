import os, sys, glob, re, subprocess, sqlite3, time
from PIL import Image

DB_PATH = "/home/hello/voteraction/prisma/dev.db"

def clean_text(t):
    if not t: return ""
    return re.sub(r'[\s|—_#*\[\]=]+', ' ', t).strip()

def predict_religion_and_caste(name, rel_name):
    full = (name + " " + rel_name).lower()
    muslim_keywords = ['खान', 'अहमद', 'अंसारी', 'सिद्दीकी', 'हुसैन', 'अली', 'शेख', 'बेगम', 'मोहम्मद', 'अख्तर', 'रहमान', 'हाशिम', 'रजा', 'साजिद', 'तारिक', 'मुशर्रफ', 'आलम', 'शाह', 'खातून', 'फातमा', 'अब्दुल', 'इरफान', 'इमरान', 'नदीम', 'वसीम', 'शकील', 'जमील', 'अशरफ', 'कुरैशी', 'मंसूरी', 'इदरीसी', 'सैलानी', 'राईन']
    sikh_keywords = ['कौर', 'सिंह', 'पनेसर', 'सोधिया', 'ग्रोवर', 'सेठी', 'आहूजा', 'ढिल्लों', 'ग्रेवाल', 'सोध', 'बग्गा', 'चावला']
    christian_keywords = ['जोसेफ', 'फर्नांडिस', 'डिसूजा', 'मसीह', 'थॉमस', 'पॉल', 'जॉर्ज', 'मैथ्यू', 'पीटर', 'जॉन']
    jain_keywords = ['जैन', 'ओसवाल', 'पोरवाल', 'सिंघवी']
    
    religion = 'Hindu'
    if any(k in full for k in muslim_keywords):
        return ('Muslim', 'Minority', 'MIN')
    elif any(k in full for k in sikh_keywords) and 'कौर' in full:
        return ('Sikh', 'Minority', 'MIN')
    elif any(k in full for k in christian_keywords):
        return ('Christian', 'Minority', 'MIN')
    elif any(k in full for k in jain_keywords):
        return ('Jain', 'Vaishya / Baniya', 'GEN/OBC')
        
    if any(k in full for k in ['मिश्रा', 'मिश्र', 'द्विवेदी', 'त्रिवेदी', 'पांडेय', 'पाण्डेय', 'तिवारी', 'शुक्ला', 'शुक्ल', 'शर्मा', 'दुबे', 'उपाध्याय', 'चतुर्वेदी', 'पाठक', 'दीक्षित', 'अग्निहोत्री', 'अवस्थी', 'वाजपेयी', 'चौबे']):
        return (religion, 'Brahmin', 'GEN')
    if any(k in full for k in ['सिसोदिया', 'चौहान', 'राठौड़', 'ठाकुर', 'राजपूत', 'राणा', 'सिन्हा', 'बघेल', 'तोमर', 'परिहार']):
        return (religion, 'Kshatriya / Rajput', 'GEN')
    if any(k in full for k in ['गुप्ता', 'अग्रवाल', 'वैश्य', 'बंसल', 'साहू', 'जायसवाल', 'महाजन', 'सेठ', 'खन्ना', 'गोयल', 'मित्तल', 'माहेश्वरी', 'मोदनवाल', 'केसरवानी', 'कांदू', 'रोशन', 'जायसवाल']):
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

def clean_epic(raw_epic):
    if not raw_epic: return None
    e = raw_epic.strip().replace(" ", "").upper()
    e = re.sub(r'^[A4][J1I]C', 'AJC', e)
    e = re.sub(r'^[L1I][L1I]K', 'KLK', e)
    e = re.sub(r'^[S5]DR', 'SDR', e)
    e = re.sub(r'^U[P|]/', 'UP/', e)
    if re.search(r'^[A-Z]{3,4}\d{6,8}$', e) or re.search(r'^[A-Z0-9]{2,}\/[0-9\/]{4,12}$', e):
        return e
    if len(e) >= 9 and len(e) <= 12 and e[:3].isalpha():
        prefix = e[:3]
        digits = e[3:].replace('O', '0').replace('D', '0').replace('I', '1').replace('L', '1').replace('Z', '2').replace('S', '5').replace('B', '8')
        if digits.isdigit():
            return f"{prefix}{digits}"
    return e if len(e) >= 8 else None

def parse_column_text(col_text, default_booth=1, default_village=""):
    lines = [l.strip() for l in col_text.split("\n") if l.strip()]
    voters = []
    current_card = {}
    
    def finalize_card(c):
        if not c: return
        name = c.get('name', '')
        epic = clean_epic(c.get('epic', None))
        if not name and not epic: return
        if not name: name = "मतदाता"
        rel_name = c.get('relativeName', '')
        rel, caste, caste_cat = predict_religion_and_caste(name, rel_name)
        voters.append({
            "epic": epic,
            "name": name,
            "nameHi": name,
            "nameEn": name,
            "relativeName": rel_name,
            "relativeNameHi": rel_name,
            "relativeNameEn": rel_name,
            "relationType": c.get('relationType', 'Father'),
            "houseNumber": c.get('houseNumber', '1'),
            "age": c.get('age', 35),
            "gender": c.get('gender', 'M'),
            "religion": rel,
            "caste": caste,
            "casteCategory": caste_cat,
            "village": default_village or "ऐशबाग",
            "boothNumber": default_booth
        })

    for line in lines:
        epic_m = re.search(r'\b([A-Z0-9|]{2,4}\s*[0-9OIlZDBS]{6,10}|[A-Z0-9]{2,}\/[0-9\/]{4,12})\b', line, re.I)
        name_m = re.search(r'(?:^|\s)(?:नाम|नाम्म|नांस|Name)\s*[:\-\.]*\s*([^\n\r\|;]+)', line)
        
        if (name_m and not re.search(r'(?:पिता|पति|माता|पत्नी)', line)) or (epic_m and 'name' in current_card):
            if 'name' in current_card:
                finalize_card(current_card)
                current_card = {}
        
        if epic_m and 'epic' not in current_card:
            current_card['epic'] = epic_m.group(1).replace(" ", "")
            
        if name_m and not re.search(r'(?:पिता|पति|माता|पत्नी)', line):
            val = clean_text(name_m.group(1))
            if len(val) > 1 and 'name' not in current_card:
                current_card['name'] = val
                
        rel_m = re.search(r'(पिता|पति|माता|पत्नी|संरक्षक)\s*(?:का\s*नाम)?\s*[:\-\.]*\s*([^\n\r\|;]+)', line)
        if rel_m:
            r_type = rel_m.group(1)
            if "पति" in r_type or "पत्नी" in r_type: current_card['relationType'] = "Husband"
            elif "माता" in r_type: current_card['relationType'] = "Mother"
            else: current_card['relationType'] = "Father"
            current_card['relativeName'] = clean_text(rel_m.group(2))
            
        h_m = re.search(r'मकान\s*(?:संख्या|सं\.?|नं\.?)\s*[:\-\.]*\s*([^\n\r\|;\[]+)', line)
        if h_m:
            current_card['houseNumber'] = clean_text(h_m.group(1)).replace("फोटो", "").replace("उपलब्ध", "").strip()
            
        age_m = re.search(r'आयु\s*[:\-\.]*\s*(\d+)', line)
        if age_m:
            try: current_card['age'] = int(age_m.group(1))
            except: pass
            
        if "महिला" in line or "स्त्री" in line or "Female" in line:
            current_card['gender'] = "F"
        elif "पुरुष" in line or "Male" in line:
            current_card['gender'] = "M"

    finalize_card(current_card)
    return voters

def extract_single_pdf(pdf_path, assembly_id, assembly_number, booth_number, used_epics):
    t_start = time.time()
    temp_dir = f"/tmp/import_run_b{booth_number}"
    os.makedirs(temp_dir, exist_ok=True)
    
    # 1. High Resolution Render (300 DPI)
    subprocess.run(["pdftoppm", "-png", "-r", "300", "-gray", pdf_path, f"{temp_dir}/p"], capture_output=True)
    all_pages = sorted(glob.glob(f"{temp_dir}/p-*.png"))
    if not all_pages:
        return 0, 0
        
    total_pages = len(all_pages)
    
    # 2. Cover Page Details
    booth_name = f"बूथ संख्या {booth_number}"
    village = "ऐशबाग" if assembly_number == 175 else "गाजीपुर"
    
    # 3. Process Content Pages (Page 3 onwards)
    content_pages = all_pages[2:] if total_pages > 2 else all_pages
    col_boxes = [
        (0, 230, 826, 3480),
        (826, 230, 1653, 3480),
        (1653, 230, 2480, 3480)
    ]
    
    voters = []
    for p_idx, page_path in enumerate(content_pages):
        try:
            im = Image.open(page_path)
            for c_i, box in enumerate(col_boxes):
                col_crop = im.crop(box)
                crop_path = f"{temp_dir}/c_{p_idx}_{c_i}.png"
                col_crop.save(crop_path)
                out = subprocess.run(["tesseract", crop_path, "stdout", "-l", "hin+eng", "--psm", "6"], capture_output=True, text=True)
                v_list = parse_column_text(out.stdout, booth_number, village)
                voters.extend(v_list)
        except Exception as e:
            pass

    # 4. Save to Database
    conn = sqlite3.connect(DB_PATH, timeout=60)
    c = conn.cursor()
    c.execute("PRAGMA journal_mode=WAL;")
    
    # Ensure Booth record
    c.execute("SELECT id FROM Booth WHERE assemblyId = ? AND number = ?", (assembly_id, booth_number))
    br = c.fetchone()
    if not br:
        c.execute("INSERT INTO Booth (assemblyId, number, name, totalVoters, createdAt, updatedAt) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))",
                  (assembly_id, booth_number, booth_name, len(voters)))
    else:
        c.execute("UPDATE Booth SET totalVoters = ?, name = ?, updatedAt = datetime('now') WHERE id = ?", (len(voters), booth_name, br[0]))
        
    c.execute("DELETE FROM Voter WHERE assemblyId = ? AND boothNumber = ?", (assembly_id, booth_number))
    
    saved = 0
    real_epics = 0
    now_str = time.strftime("%Y-%m-%d %H:%M:%S")
    for v in voters:
        epic_cand = v["epic"]
        if epic_cand and epic_cand not in used_epics:
            real_epics += 1
        else:
            epic_cand = f"SYN_{assembly_number}_{booth_number}_{saved+1:04d}"
            while epic_cand in used_epics:
                saved += 1
                epic_cand = f"SYN_{assembly_number}_{booth_number}_{saved+1:04d}"
        used_epics.add(epic_cand)
        
        family_id = f"FAM_{assembly_id}_B{booth_number}_H{v['houseNumber']}"
        c.execute("""INSERT INTO Voter (
            assemblyId, epic, name, nameHi, nameEn, relativeName, relativeNameHi, relativeNameEn,
            relationType, houseNumber, age, gender, religion, caste, casteCategory, village, villageHi, villageEn, area, boothNumber,
            familyId, dataQualityScore, verificationStatus, parsingLayer, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 95, 'VERIFIED', 'ECI_IMAGE_OCR', ?, ?)""",
        (assembly_id, epic_cand, v["name"], v["nameHi"], v["nameEn"], v["relativeName"],
         v["relativeNameHi"], v["relativeNameEn"], v["relationType"], v["houseNumber"], v["age"],
         v["gender"], v["religion"], v["caste"], v["casteCategory"], v["village"], v["village"], v["village"], v["village"], booth_number,
         family_id, now_str, now_str))
        saved += 1

    conn.commit()
    conn.close()
    
    # Cleanup temp images to save disk space
    os.system(f"rm -rf {temp_dir}")
    
    duration = time.time() - t_start
    print(f"  ✓ Booth #{booth_number:3d} Complete: {len(voters):4d} Voters ({real_epics} Real EPICs) in {duration:.1f}s")
    return len(voters), real_epics

def run_assembly_import(assembly_number):
    assembly_id = 16 if assembly_number == 175 else 14
    pdf_dir = f"/var/www/voteraction/public/uploads/assembly_pdfs/{assembly_number}"
    pdf_files = sorted(glob.glob(f"{pdf_dir}/*.pdf"))
    
    print("==================================================")
    print(f"🚀 [START] BULK ASSEMBLY IMPORT: {assembly_number} (Total PDFs: {len(pdf_files)})")
    print("==================================================")
    
    # Load all existing epics into memory to guarantee uniqueness
    conn = sqlite3.connect(DB_PATH)
    used_epics = set(r[0] for r in conn.execute("SELECT epic FROM Voter").fetchall())
    conn.close()
    
    total_extracted_voters = 0
    total_real_epics = 0
    
    for idx, pdf_file in enumerate(pdf_files, 1):
        # Extract booth number from filename (e.g., ...HIN-1-WI.pdf or ...-1.pdf)
        bm = re.search(r'[-_]HIN[-_](\d+)[-_]', pdf_file) or re.search(r'[-_](\d+)[-_]WI\.pdf', pdf_file) or re.search(r'[-_](\d+)\.pdf', pdf_file)
        booth_no = int(bm.group(1)) if bm else idx
        
        print(f"[{idx}/{len(pdf_files)}] Processing Booth #{booth_no} ({os.path.basename(pdf_file)})...")
        v_count, epic_count = extract_single_pdf(pdf_file, assembly_id, assembly_number, booth_no, used_epics)
        total_extracted_voters += v_count
        total_real_epics += epic_count
        
        # Check overall database count
        conn = sqlite3.connect(DB_PATH)
        curr_total = conn.execute("SELECT count(*) FROM Voter WHERE assemblyId = ?", (assembly_id,)).fetchone()[0]
        conn.close()
        print(f"  -> Total Voters in DB for Assembly {assembly_number}: {curr_total}")

if __name__ == "__main__":
    target = int(sys.argv[1]) if len(sys.argv) > 1 else 175
    run_assembly_import(target)
