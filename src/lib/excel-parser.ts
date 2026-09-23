import * as XLSX from 'xlsx';
import { readFileSync, existsSync } from 'fs';
import { predictVoterAttributes } from './caste-prediction';
import { transliterateToHindi, transliterateToEnglish } from './transliteration';

export interface ParsedVoterRow {
    epic: string;
    serialNo?: number;
    nameHi: string;
    nameEn: string;
    relativeNameHi: string;
    relativeNameEn: string;
    relationType: string;
    age: number;
    gender: string;
    houseNumber: string;
    boothNumber: number;
    boothName: string;
    village: string;
    address: string;
    caste?: string;
    subCaste?: string;
    casteCategory?: string;
    religion?: string;
    mobile?: string;
    assemblyNumber?: number;
    assemblyName?: string;
}

/**
 * Normalizes keys by removing spaces, special characters, and converting to lowercase
 */
function normalizeKey(key: string): string {
    return String(key || '').replace(/[\s\-_/()\[\].,:;]/g, '').toLowerCase();
}

/**
 * Convert Devanagari numerals (०-९) to standard digits (0-9)
 */
export function normalizeDigits(val: any): string {
    if (val === null || val === undefined) return '';
    const str = String(val).trim();
    const devanagariDigits: Record<string, string> = {
        '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
        '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
    };
    return str.replace(/[०-९]/g, d => devanagariDigits[d] || d);
}

/**
 * Clean unwanted prefix/suffix from voter names (e.g. 'प्रखर मिश्रापिता का नाम: लल्लू' -> 'प्रखर मिश्रा')
 */
function cleanHindiName(raw: string): string {
    if (!raw) return '';
    let name = String(raw).trim();
    name = name.replace(/(?:पिता|पति|पत्ति|माता|अभिभावक)\s*का\s*नाम\s*[:\-\sः|।].*$/i, '');
    name = name.replace(/(?:पिता|पति|पत्ति|माता)\s*[:\-\sः|।].*$/i, '');
    name = name.replace(/\s*\(.*?\)\s*/g, ' ');
    return name.trim();
}

/**
 * Clean village name by removing section numbers ('।-'), 'आं0' / 'आं०' (आंशिक) and school prefixes
 */
export function cleanVillageName(raw: string): string {
    if (!raw) return '';
    let s = String(raw).trim();

    // 1. Remove building/school prefixes if present
    s = s.replace(/^(?:कन्या\s+)?(?:प्रा०वि०|प्राथमिक\s*विद्यालय|सरस्वती\s*(?:शिशु|विद्या)\s*मन्दिर|उ०प्रा०वि०|पू०मा०वि०|इंटर\s*कॉलेज|पंचायत\s*भवन|सामुदायिक\s*भवन)\s*/gi, '')
         .replace(/क0\s*सं0\s*[0-9।॥IVXABCD]+\s*/gi, '')
         .replace(/कक्ष\s*संख्या\s*[0-9IVXABCD]+\s*/gi, '');

    // 2. Remove leading section numbers, dashes, single/double danda (e.g. '।- ', '॥-', '1-', '२-')
    s = s.replace(/^[।॥\|\-\s0-9०-९IVXABCDivxabcd\.\/\:\;]+/, '').trim();

    // 3. Remove "आं0", "आं०", "आंशिक", "(आं0)", "(आं०)", "आ0" suffixes/markers
    s = s.replace(/[\(\[\{]?\s*आं[0०oO]\s*[\)\]\}]?/gi, ' ')
         .replace(/[\(\[\{]?\s*आ[0०oO]\s*[\)\]\}]?/gi, ' ')
         .replace(/[\(\[\{]?\s*आंशिक\s*[\)\]\}]?/gi, ' ')
         .replace(/[\(\[\{]?\s*aanshik\s*[\)\]\}]?/gi, ' ')
         .replace(/[\(\[\{]?\s*anshik\s*[\)\]\}]?/gi, ' ');

    // 4. Clean extra spaces and punctuation
    s = s.replace(/^[।॥\|\-\s0-9०-९\.\/]+/, '')
         .replace(/[।॥\|\-\s0-9०-९\.\/]+$/, '')
         .replace(/\s+/g, ' ')
         .trim();

    return s;
}

export interface TargetAssemblyGuard {
    id?: number;
    number?: number;
    name?: string;
    nameHindi?: string;
    nameEnglish?: string;
}

/**
 * Checks if an Excel/CSV file is an officially valid 0-voter electoral roll
 * (e.g. valid ECI headers present, but 0 voter records due to auxiliary/relocated booth)
 */
export function isExcelValidZeroVoterRoll(filePath: string): boolean {
    if (!existsSync(filePath)) return false;
    try {
        const fileBuffer = readFileSync(filePath);
        const workbook = XLSX.read(fileBuffer, { type: 'buffer', cellDates: false });
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) return false;

        let sheetName = workbook.SheetNames[0];
        for (const name of workbook.SheetNames) {
            const lower = name.toLowerCase();
            if (lower.includes('मतदाता') || lower.includes('voter') || lower.includes('वोटर') || lower.includes('sheet') || lower.includes('list') || lower.includes('data')) {
                sheetName = name;
                break;
            }
        }
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) return false;

        const headerRows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (!headerRows || headerRows.length === 0) return false;

        const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });
        if (rawRows.length > 0) return false; // Contains actual voter data rows

        const firstRow = headerRows[0] || [];
        const headerStr = firstRow.map(h => normalizeKey(String(h))).join(' ');

        const hasVoterHeader = headerStr.includes('मतदाता') || 
                               headerStr.includes('voter') || 
                               headerStr.includes('epic') || 
                               headerStr.includes('पहचान') || 
                               headerStr.includes('क्रमसंख्या') ||
                               headerStr.includes('serial') ||
                               headerStr.includes('बूथ') ||
                               headerStr.includes('booth') ||
                               headerStr.includes('विधानसभा');

        return hasVoterHeader;
    } catch {
        return false;
    }
}

/**
 * Parse an Excel (.xlsx, .xls) or CSV file and return normalized voter records
 * Enforces strict assembly mismatch safety validation.
 */
export function parseVotersFromExcel(
    filePath: string,
    fallbackBoothNumber?: number | null,
    targetAssembly?: TargetAssemblyGuard | null
): ParsedVoterRow[] {
    if (!existsSync(filePath)) {
        throw new Error(`File does not exist on disk: ${filePath}`);
    }
    const fileBuffer = readFileSync(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer', cellDates: false });

    // Find the first sheet with voter data
    let sheetName = workbook.SheetNames[0];
    for (const name of workbook.SheetNames) {
        const lower = name.toLowerCase();
        if (lower.includes('मतदाता') || lower.includes('voter') || lower.includes('वोटर') || lower.includes('sheet') || lower.includes('list') || lower.includes('data')) {
            sheetName = name;
            break;
        }
    }

    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) return [];

    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });
    if (!rawRows || rawRows.length === 0) return [];

    // 🔒 SAFETY CHECK: Inspect first 50 rows for Assembly Name / Number
    if (targetAssembly && targetAssembly.number) {
        for (let i = 0; i < Math.min(rawRows.length, 50); i++) {
            const row = rawRows[i];
            const map: Record<string, any> = {};
            for (const [k, v] of Object.entries(row)) {
                map[normalizeKey(k)] = v;
            }

            const rawAsmNum = normalizeDigits(
                map['विधानसभानंबर'] || map['विधानसभासंख्या'] || map['विधानसभाक्र'] || map['विधानसभाक्रमांक'] ||
                map['acno'] || map['assemblyno'] || map['assemblynumber'] || map['acnumber'] || ''
            );
            const fileAsmNo = rawAsmNum ? parseInt(rawAsmNum, 10) : null;

            const fileAsmName = String(
                map['विधानसभाकानाम'] || map['विधानसभा'] || map['assemblyname'] || map['assembly'] || map['acname'] || ''
            ).trim();

            // If an assembly number is present in the file and differs from target assembly
            if (fileAsmNo !== null && !isNaN(fileAsmNo) && fileAsmNo !== targetAssembly.number) {
                throw new Error(
                    `🚨 सुरक्षा अस्वीकृति (Security Guard): इस फ़ाइल में विधानसभा नंबर ${fileAsmNo} (${fileAsmName || 'अन्य'}) का डेटा है, जबकि आपने विधानसभा ${targetAssembly.number} (${targetAssembly.name || targetAssembly.nameHindi || ''}) चुनी है। किसी भी विधानसभा में गलत डेटा जाने से रोकने के लिए इस फ़ाइल को अस्वीकार (Reject) कर दिया गया है।`
                );
            }

            // If assembly name has a leading number (e.g. '148 - लहरपुर (सामान्य)')
            if (fileAsmName) {
                const numMatch = fileAsmName.match(/^(\d+)/);
                if (numMatch) {
                    const parsedAsmNum = parseInt(numMatch[1], 10);
                    if (parsedAsmNum !== targetAssembly.number) {
                        throw new Error(
                            `🚨 सुरक्षा अस्वीकृति (Security Guard): इस फ़ाइल में विधानसभा "${fileAsmName}" का डेटा है, जो चयनित विधानसभा #${targetAssembly.number} से मेल नहीं खाता है। डेटा की सुरक्षा के लिए इस फ़ाइल को अस्वीकार (Reject) कर दिया गया है।`
                        );
                    }
                }
            }

            if (fileAsmNo !== null) break; // Checked first valid row with assembly
        }
    }

    const parsedVoters: ParsedVoterRow[] = [];

    for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i];

        // Map row by normalized keys
        const map: Record<string, any> = {};
        for (const [k, v] of Object.entries(row)) {
            map[normalizeKey(k)] = v;
        }

        // 1. Assembly Info
        const rawAsmNum = normalizeDigits(
            map['विधानसभानंबर'] || map['विधानसभासंख्या'] || map['विधानसभाक्र'] || map['acno'] || map['assemblyno'] || ''
        );
        const assemblyNumber = rawAsmNum ? parseInt(rawAsmNum, 10) : (targetAssembly?.number || undefined);
        const assemblyName = String(map['विधानसभाकानाम'] || map['विधानसभा'] || map['assemblyname'] || targetAssembly?.name || '').trim();

        // 2. EPIC NO
        let epic = String(
            map['epicno'] || map['epic'] || map['पहचानपत्र'] || map['पहचानपत्रक्र'] || map['पहचानपत्रसंख्या'] ||
            map['voterid'] || map['voteridno'] || map['idcard'] || map['cardno'] || map['पहचानक्रमांक'] || ''
        ).trim();

        // 3. Serial Number (क्रम संख्या)
        const rawSerial = normalizeDigits(
            map['क्रमसंख्या'] || map['क्रमांक'] || map['क्रमसं'] || map['क्रम'] ||
            map['serialno'] || map['sno'] || map['srno'] || map['serial'] || map['slno'] || ''
        );
        const serialNo = rawSerial ? parseInt(rawSerial, 10) : undefined;

        // 4. Voter Name (मतदाता का नाम)
        let nameHi = String(
            map['मतदाताकानाम'] || map['मतदाताकानामहिन्दी'] || map['नामहिन्दी'] || map['नाम'] || map['namehi'] || ''
        ).trim();
        nameHi = cleanHindiName(nameHi);

        let nameEn = String(
            map['मतदाताकानामenglish'] || map['नामenglish'] || map['nameen'] || map['votername'] || map['name'] || ''
        ).trim();

        // Auto-Transliteration for English Name
        if (nameHi && !nameEn) {
            nameEn = transliterateToEnglish(nameHi);
        } else if (!nameHi && nameEn) {
            nameHi = transliterateToHindi(nameEn);
        } else if (!nameHi && !nameEn) {
            const genericName = cleanHindiName(String(map['name'] || map['votername'] || map['naam'] || '').trim());
            if (/[\u0900-\u097F]/.test(genericName)) {
                nameHi = genericName;
                nameEn = transliterateToEnglish(genericName);
            } else if (genericName) {
                nameEn = genericName;
                nameHi = transliterateToHindi(genericName);
            }
        }

        // Skip rows with no valid name or marked as deleted
        if (!nameHi && !nameEn) continue;
        if (/^(?:DELETED|Deleted|विलोपित)\b/i.test(nameHi) || /^(?:DELETED|Deleted)\b/i.test(nameEn)) continue;

        // 5. Relative Name (रिलेटिव का नाम)
        let relativeNameHi = String(
            map['रिलेटिवकानाम'] || map['रिश्तेदारकानाम'] || map['अभिभावककानामहिन्दी'] || map['पिताकानामहिन्दी'] || map['पतिकानामहिन्दी'] ||
            map['पिताकानाम'] || map['पतिकानाम'] || map['संबंधीकानाम'] || map['अभिभावककानाम'] || map['relativenamehi'] || ''
        ).trim();
        relativeNameHi = cleanHindiName(relativeNameHi);

        let relativeNameEn = String(
            map['रिलेटिवकानामenglish'] || map['अभिभावककानामenglish'] || map['पिताकानामenglish'] || map['पतिकानामenglish'] ||
            map['fathername'] || map['husbandname'] || map['guardianname'] || map['relativenameen'] || map['relativename'] || ''
        ).trim();

        if (relativeNameHi && !relativeNameEn) {
            relativeNameEn = transliterateToEnglish(relativeNameHi);
        } else if (!relativeNameHi && relativeNameEn) {
            relativeNameHi = transliterateToHindi(relativeNameEn);
        } else if (!relativeNameHi && !relativeNameEn) {
            const genericRel = cleanHindiName(String(map['relativename'] || map['fathername'] || map['guardian'] || map['पिता/पति'] || map['पितापति'] || '').trim());
            if (/[\u0900-\u097F]/.test(genericRel)) {
                relativeNameHi = genericRel;
                relativeNameEn = transliterateToEnglish(genericRel);
            } else if (genericRel) {
                relativeNameEn = genericRel;
                relativeNameHi = transliterateToHindi(genericRel);
            }
        }

        // 6. Relation Type (रिलेटिव से संबंध)
        let rawRelType = String(
            map['रिलेटिवसेसंबध'] || map['रिलेटिवसेसम्बन्ध'] || map['रिश्ता'] || map['संबंध'] || map['relation'] || map['relationship'] || map['relationtype'] || map['संबंधकाप्रकार'] || 'Father'
        ).trim();
        let relationType = 'Father';
        if (/पति|husband/i.test(rawRelType)) relationType = 'Husband';
        else if (/पिता|father/i.test(rawRelType)) relationType = 'Father';
        else if (/माता|mother/i.test(rawRelType)) relationType = 'Mother';
        else if (/पत्नी|wife/i.test(rawRelType)) relationType = 'Wife';
        else if (/अन्य|other|guardian/i.test(rawRelType)) relationType = 'Other';

        // 7. Age (उम्र)
        const rawAge = normalizeDigits(map['उम्र'] || map['आयु'] || map['age'] || map['voterage'] || 0);
        const age = parseInt(rawAge, 10) || 25;

        // 8. Gender (लिंग)
        let rawGender = String(map['लिंग'] || map['gender'] || map['sex'] || 'M').trim();
        let gender = 'M';
        if (/महिला|female|स्त्री|f/i.test(rawGender)) gender = 'F';
        else if (/अन्य|third|t|other/i.test(rawGender)) gender = 'O';

        // 9. House Number (मकान नंबर) - EXACT normalized string (preserving 0, 00, 0000, 1, 1 क)
        let rawHouse = String(
            map['मकाननंबर'] || map['मकानसंख्या'] || map['मकाननं'] || map['मकान'] || map['housenumber'] || map['houseno'] || map['house'] || '1'
        ).trim();
        // Convert any Devanagari numerals to standard digits while preserving leading zeros and suffixes (e.g. '००' -> '00', '१ क' -> '1 क')
        rawHouse = normalizeDigits(rawHouse);
        if (!rawHouse) rawHouse = '1';

        // 10. Booth Number & Booth Name (बूथ नंबर / बूथ का नाम)
        let rawBooth = normalizeDigits(
            map['बूथनंबर'] || map['बूथसंख्या'] || map['भागसंख्या'] || map['बूथ'] || map['भाग'] ||
            map['boothnumber'] || map['boothno'] || map['booth'] || map['partno'] || ''
        );
        let boothNumber = parseInt(rawBooth, 10) || fallbackBoothNumber || 1;

        let boothName = String(
            map['बूथकानाम'] || map['मतदानकेंद्र'] || map['मतदानस्थल'] || map['boothname'] || map['pollingstation'] || ''
        ).trim();

        // 11. Village / Ward / Area (गांव/वार्ड का नाम)
        let rawVillage = String(
            map['गांववार्डकानाम'] || map['गांव/वार्डकानाम'] || map['गांववार्ड'] || map['गाँववार्ड'] ||
            map['गांव'] || map['गाँव'] || map['वार्ड'] || map['अनुभाग'] || map['ग्राम'] ||
            map['village'] || map['ward'] || map['mohalla'] || map['मोहल्ला'] || map['area'] || ''
        ).trim();

        // 12. Full Address
        let address = String(
            map['पूराएड्रेस'] || map['पूरापता'] || map['पता'] || map['address'] || map['fulladdress'] || map['area'] || ''
        ).trim();

        let village = cleanVillageName(rawVillage);

        // If village is empty or was just an OCR section number (e.g. "26॥"), extract from full address
        if (!village && address) {
            const addrParts = address.split(/[,،]/).map(s => s.trim()).filter(Boolean);
            for (const part of addrParts) {
                if (!part.match(/मकान|हाउस|house|डाकघर|थाना|तहसील|जिला|pin|पोस्ट|प्रा०वि०|विद्यालय|स्कूल/i) && part.length > 1 && !/^[।॥\|\-\s0-9०-९]+$/.test(part)) {
                    const cand = cleanVillageName(part);
                    if (cand) {
                        village = cand;
                        break;
                    }
                }
            }
            if (!village) {
                const postMatch = address.match(/डाकघर:\s*([^,]+)/i) || address.match(/थाना:\s*([^,]+)/i);
                if (postMatch && postMatch[1]) {
                    village = cleanVillageName(postMatch[1].replace(/एच[0०]पी[0०]ओ.*$/i, '').trim());
                }
            }
        }

        village = village || cleanVillageName(boothName) || 'वार्ड';

        if (!address) address = `मकान नं: ${rawHouse}, ${village}`;

        // 13. Mobile
        let rawMobile = normalizeDigits(
            map['mobile'] || map['mobileno'] || map['phone'] || map['phoneno'] || map['contact'] ||
            map['मोबाइल'] || map['मोबाइलनंबर'] || map['फोन'] || map['संपर्क'] || ''
        ).replace(/\D/g, '');
        if (rawMobile.length > 10) rawMobile = rawMobile.slice(-10);
        const mobile = rawMobile.length === 10 ? rawMobile : undefined;

        // 14. Master Caste & Religion Prediction
        const explicitCaste = String(map['जाति'] || map['caste'] || map['jaati'] || map['cast'] || map['वोटरजाति'] || '').trim();
        const explicitSubCaste = String(map['उपजाति'] || map['subcaste'] || map['upjati'] || map['गोत्र'] || '').trim();
        const explicitCategory = String(map['श्रेणी'] || map['वर्ग'] || map['category'] || map['castecategory'] || '').trim();
        const explicitReligion = String(map['धर्म'] || map['religion'] || map['dharm'] || '').trim();

        const prediction = predictVoterAttributes(nameHi || nameEn, relativeNameHi || relativeNameEn);

        const caste = explicitCaste || prediction.caste;
        const subCaste = explicitSubCaste || prediction.subCaste;
        const casteCategory = explicitCategory || prediction.casteCategory;
        const religion = explicitReligion || prediction.religion;

        // Generate synthetic EPIC if empty or missing
        if (!epic || epic === 'Unknown' || epic.length < 4) {
            epic = `SYN_${boothNumber}_${Math.floor(Math.random() * 899999 + 100000)}`;
        }

        parsedVoters.push({
            epic,
            serialNo,
            nameHi: nameHi || nameEn,
            nameEn: nameEn || nameHi,
            relativeNameHi: relativeNameHi || relativeNameEn,
            relativeNameEn: relativeNameEn || relativeNameHi,
            relationType,
            age,
            gender,
            houseNumber: rawHouse,
            boothNumber,
            boothName,
            village,
            address,
            caste,
            subCaste,
            casteCategory,
            religion,
            mobile,
            assemblyNumber,
            assemblyName
        });
    }

    return parsedVoters;
}
