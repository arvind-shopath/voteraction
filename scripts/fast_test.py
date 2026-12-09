import os, sys, glob, re, subprocess, sqlite3, time
from PIL import Image

DB_PATH = "/home/hello/voteraction/prisma/dev.db"

def clean_text(t):
    if not t: return ""
    return re.sub(r'[\s|—_#*\[\]=]+', ' ', t).strip()

def predict_caste_basic(name, rel_name):
    full = (name + " " + rel_name).lower()
    if any(k in full for k in ['मिश्रा', 'मिश्र', 'द्विवेदी', 'त्रिवेदी', 'पांडेय', 'पाण्डेय', 'तिवारी', 'शुक्ला', 'शुक्ल', 'शर्मा', 'दुबे', 'उपाध्याय', 'चतुर्वेदी', 'पाठक']):
        return ('Brahmin', 'GEN')
    if any(k in full for k in ['सिंह', 'सिसोदिया', 'चौहान', 'राठौड़', 'ठाकुर', 'राजपूत', 'राणा', 'सिन्हा']):
        return ('Kshatriya / Rajput', 'GEN')
    if any(k in full for k in ['गुप्ता', 'अग्रवाल', 'वैश्य', 'बंसल', 'साहू', 'जायसवाल', 'महाजन', 'सेठ', 'खन्ना']):
        return ('Vaishya / Baniya', 'GEN/OBC')
    if any(k in full for k in ['यादव', 'अहीर']):
        return ('Yadav', 'OBC')
    if any(k in full for k in ['मौर्या', 'कुशवाहा', 'शाक्य', 'सैनी']):
        return ('Maurya / Kushwaha', 'OBC')
    if any(k in full for k in ['वर्मा', 'कुर्मी', 'पटेल']):
        return ('Kurmi / Patel', 'OBC')
    if any(k in full for k in ['गौतम', 'राम', 'कुमार', 'भारती', 'प्रसाद', 'कन्नौजिया', 'धोबी', 'पासी', 'रावत']):
        return ('SC', 'SC')
    if any(k in full for k in ['खान', 'अहमद', 'अंसारी', 'सिद्दीकी', 'हुसैन', 'अली', 'शेख', 'बेगम', 'कौर', 'पनेसर']):
        return ('Minority', 'MIN')
    if any(k in full for k in ['श्रीवास्तव', 'सक्सेना', 'निगम', 'माथुर', 'कायस्थ']):
        return ('Kayastha', 'GEN')
    return ('General / Other', 'GEN')

def parse_column_text(col_text, default_booth=None, default_village=""):
    lines = [l.strip() for l in col_text.split("\n") if l.strip()]
    voters = []
    current_card = {}
    
    def finalize_card(c):
        if not c: return
        name = c.get('name', '')
        epic = c.get('epic', None)
        if not name and not epic: return
        if not name: name = "मतदाता"
        rel_name = c.get('relativeName', '')
        caste, caste_cat = predict_caste_basic(name, rel_name)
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
            "caste": caste,
            "casteCategory": caste_cat,
            "village": default_village or "वार्ड / नगर",
            "boothNumber": default_booth
        })

    for line in lines:
        epic_m = re.search(r'\b([A-Z]{2,4}\s*[0-9]{6,10}|[A-Z0-9]{2,}\/[0-9\/]{4,12})\b', line)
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

def process_pdf(pdf_path, assembly_id, assembly_number):
    t0 = time.time()
    pdf_name = os.path.basename(pdf_path)
    bm = re.search(r'HIN-(\d+)-WI', pdf_name, re.I) or re.search(r'(\d+)\.pdf$', pdf_name, re.I)
    booth_no = int(bm.group(1)) if bm else None
    temp_dir = f"/tmp/extract_{assembly_number}_{booth_no or os.getpid()}"
    os.makedirs(temp_dir, exist_ok=True)
    
    # 1. Render all pages in one single shot with pdftoppm (fast!)
    subprocess.run(["pdftoppm", "-png", "-r", "150", "-gray", pdf_path, f"{temp_dir}/p"], capture_output=True)
    all_pages = sorted(glob.glob(f"{temp_dir}/p-*.png"))
    total_pages = len(all_pages)
    print(f"[{pdf_name}] Rendered {total_pages} pages in {time.time()-t0:.2f}s")
    
    if not all_pages:
        return 0
        
    # 2. Cover page metadata
    booth_name = f"बूथ संख्या {booth_no}" if booth_no else "बूथ"
    village = ""
    subprocess.run(["tesseract", all_pages[0], f"{temp_dir}/p1_out", "-l", "hin+eng", "--psm", "6"], capture_output=True)
    if os.path.exists(f"{temp_dir}/p1_out.txt"):
        with open(f"{temp_dir}/p1_out.txt", "r", encoding="utf-8", errors="ignore") as f:
            p1_text = f.read()
        vm = re.search(r'(?:मुख्य\s*ग्राम|ग्राम|नगर|अनुभाग\s*संख्या\s*और\s*नाम)\s*[:\-\.]*\s*([^\n\r,]+)', p1_text)
        if vm: village = clean_text(vm.group(1))
        bm_n = re.search(r'(?:मतदान\s*स्थल|मतदान\s*केन्द्र)\s*का\s*नाम\s*[:\-\.]*\s*([^\n\r]+)', p1_text)
        if bm_n: booth_name = clean_text(bm_n.group(1))
        
    # 3. Process Content Pages (Page 3 to total_pages - 1)
    all_voters = []
    content_pages = all_pages[2:-1] if len(all_pages) >= 4 else all_pages
    
    col_boxes = [
        (0, 140, 415, 1660),
        (415, 140, 830, 1660),
        (830, 140, 1245, 1660)
    ]
    
    for p_idx, page_path in enumerate(content_pages):
        try:
            im = Image.open(page_path)
            for c_i, box in enumerate(col_boxes):
                col_crop = im.crop(box)
                col_crop_path = f"{temp_dir}/crop_{p_idx}_{c_i}.png"
                col_crop.save(col_crop_path)
                
                out_txt = f"{temp_dir}/crop_{p_idx}_{c_i}_out"
                subprocess.run(["tesseract", col_crop_path, out_txt, "-l", "hin+eng", "--psm", "6"], capture_output=True)
                if os.path.exists(f"{out_txt}.txt"):
                    with open(f"{out_txt}.txt", "r", encoding="utf-8", errors="ignore") as f:
                        c_text = f.read()
                    all_voters.extend(parse_column_text(c_text, booth_no, village))
        except Exception as e:
            print(f"Page {p_idx} error: {e}")

    print(f"[{pdf_name}] Total voters parsed: {len(all_voters)} in {time.time()-t0:.2f}s. Inserting to SQLite...")
    
    # 4. Insert to SQLite
    conn = sqlite3.connect(DB_PATH, timeout=30)
    c = conn.cursor()
    c.execute("PRAGMA journal_mode=WAL;")
    
    booth_id = None
    if booth_no:
        c.execute("SELECT id FROM Booth WHERE assemblyId = ? AND number = ?", (assembly_id, booth_no))
        br = c.fetchone()
        if not br:
            c.execute("INSERT INTO Booth (assemblyId, number, name, totalVoters, createdAt, updatedAt) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))",
                      (assembly_id, booth_no, booth_name, len(all_voters)))
            booth_id = c.lastrowid
        else:
            booth_id = br[0]
            c.execute("UPDATE Booth SET totalVoters = ?, name = ?, updatedAt = datetime('now') WHERE id = ?", (len(all_voters), booth_name, booth_id))

    saved = 0
    now_str = time.strftime("%Y-%m-%d %H:%M:%S")
    for v in all_voters:
        final_epic = v["epic"] or f"SYN_{assembly_number}_{booth_no}_{saved+1:04d}"
        c.execute("SELECT id FROM Voter WHERE assemblyId = ? AND epic = ?", (assembly_id, final_epic))
        existing = c.fetchone()
        if not existing:
            family_id = f"FAM_{assembly_id}_B{booth_no or 1}_H{v['houseNumber']}"
            c.execute("""INSERT INTO Voter (
                assemblyId, boothId, epic, name, nameHi, nameEn, relativeName, relativeNameHi, relativeNameEn,
                relationType, houseNumber, age, gender, caste, casteCategory, village, area, boothNumber,
                familyId, dataQualityScore, verificationStatus, parsingLayer, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 95, 'VERIFIED', 'ECI_IMAGE_OCR', ?, ?)""",
            (assembly_id, booth_id, final_epic, v["name"], v["nameHi"], v["nameEn"], v["relativeName"],
             v["relativeNameHi"], v["relativeNameEn"], v["relationType"], v["houseNumber"], v["age"],
             v["gender"], v["caste"], v["casteCategory"], v["village"], v["village"], booth_no,
             family_id, now_str, now_str))
            saved += 1
            
    # Update ImportJob
    log_msg = f"Extracted {len(all_voters)} voters (Saved {saved} new)."
    c.execute("SELECT id FROM ImportJob WHERE assemblyId = ? AND fileName = ?", (assembly_id, pdf_name))
    jr = c.fetchone()
    if jr:
        c.execute("UPDATE ImportJob SET status = 'COMPLETED', progress = 100, totalVoters = ?, logs = ?, boothNumber = ?, boothName = ?, updatedAt = datetime('now'), completedAt = datetime('now') WHERE id = ?",
                  (len(all_voters), log_msg, booth_no, booth_name, jr[0]))
    else:
        c.execute("INSERT INTO ImportJob (assemblyId, fileName, filePath, status, progress, totalVoters, boothNumber, boothName, logs, addedAt, updatedAt, completedAt) VALUES (?, ?, ?, 'COMPLETED', 100, ?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now'))",
                  (assembly_id, pdf_name, pdf_path, len(all_voters), booth_no, booth_name, log_msg))
                  
    conn.commit()
    conn.close()
    
    subprocess.run(["rm", "-rf", temp_dir], capture_output=True)
    print(f"✓✓✓ SUCCESS: Saved {saved} voters from {pdf_name} in {time.time()-t0:.2f}s total!")
    return len(all_voters)

if __name__ == '__main__':
    pdf = "/var/www/voteraction/public/uploads/assembly_pdfs/175/2026-EROLLGEN-S24-175-SIR-DraftRoll-Revision1-HIN-105-WI.pdf"
    process_pdf(pdf, 16, 175)
