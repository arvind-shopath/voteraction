const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
    console.log('====================================================');
    console.log('🚀 STARTING ALL-ASSEMBLY CASTE, RELIGION & FAMILY CLUSTERING FIX');
    console.log('====================================================');

    const overallStartTime = Date.now();

    // ─────────────────────────────────────────────────────────────
    // STEP 1: DB-WIDE CASTE & RELIGION ACCURACY FIXES
    // ─────────────────────────────────────────────────────────────
    console.log('\n[1/2] Running DB-wide caste and religion sanitization...');

    const fixHinduCastes = await prisma.\(\
        UPDATE Voter
        SET 
          religion = 'हिन्दू',
          casteCategory = CASE 
            WHEN caste IN ('पासी', 'जाटव', 'धोबी', 'कोरी', 'वाल्मीकि', 'खटीक', 'सोनकर व धानुक') THEN 'SC'
            WHEN caste IN ('यादव', 'अहीर', 'कुर्मी', 'कुर्मी/पटेल', 'मौर्य', 'तेली', 'पाल', 'लोध', 'नाई', 'कुम्हार', 'प्रजापति', 'कश्यप', 'निषाद', 'अन्य ओबीसी', 'सोनार', 'चौरसिया', 'पंचाल') THEN 'OBC'
            ELSE 'General'
          END
        WHERE religion = 'मुस्लिम'
          AND caste IN (
            'पासी', 'जाटव', 'यादव', 'अहीर', 'ब्राह्मण', 'क्षत्रिय', 'क्षत्रिय/राजपूत', 
            'कुर्मी', 'कुर्मी/पटेल', 'मौर्य', 'लाला', 'कायस्थ', 'कायस्थ/लाला', 'वैश्य', 
            'वैश्य/बनिया', 'तेली', 'सोनार', 'लोध', 'नाई', 'बढ़ई', 'लोहार', 'कुम्हार', 
            'प्रजापति', 'निषाद', 'कश्यप', 'पाल', 'धोबी', 'कोरी', 'वाल्मीकि', 'खटीक', 
            'मीणा', 'गोंड', 'खरवार', 'अन्य ओबीसी', 'सोनकर व धानुक', 'जाट'
          );
    \);
    console.log(\  ✓ Corrected \ voters with Hindu castes from 'मुस्लिम' to 'हिन्दू'.\);

    const fixShekhar = await prisma.\(\
        UPDATE Voter
        SET 
          religion = 'हिन्दू',
          casteCategory = CASE 
            WHEN caste IN ('पासी', 'जाटव', 'धोबी', 'कोरी', 'वाल्मीकि') THEN 'SC'
            WHEN caste IN ('यादव', 'कुर्मी', 'मौर्य', 'पाल', 'लोध') THEN 'OBC'
            ELSE COALESCE(NULLIF(casteCategory, 'Minority'), 'General')
          END
        WHERE religion = 'मुस्लिम'
          AND (
            name ~* '(शेखर|चन्द्रशेखर|दीपक|संदीप|राजेश|महेश|सुरेश|राम सेवक|रामकुमार|राम कुमार|जितेन्द्र|रज्जन|राज्जन|मेवालाल|जंगो|पुष्पा)'
            OR relativeName ~* '(शेखर|चन्द्रशेखर|दीपक|संदीप|राजेश|महेश|सुरेश|राम सेवक|रामकुमार|राम कुमार|जितेन्द्र|रज्जन|राज्जन|मेवालाल|जंगो)'
          )
          AND name !~* '(मोहम्मद|मो०|अंसारी|सिद्दीकी|खान|कुरैशी|अहमद|सलमान|इरफान|रिजवान|शमीम|शबनम|फरहाना)'
          AND relativeName !~* '(मोहम्मद|मो०|अंसारी|सिद्दीकी|खान|कुरैशी|अहमद|सलमान|इरफान|रिजवान|शमीम|शबनम|फरहाना)';
    \);
    console.log(\  ✓ Corrected \ voters with Hindu name tokens from 'मुस्लिम' to 'हिन्दू'.\);

    // ─────────────────────────────────────────────────────────────
    // STEP 2: ASSEMBLY-BY-ASSEMBLY SMART FAMILY RE-CLUSTERING
    // ─────────────────────────────────────────────────────────────
    console.log('\n[2/2] Running Smart Family Re-clustering assembly-by-assembly...');

    const assemblies = await prisma.\(\
        SELECT a.id, a.name, a.nameHindi, COUNT(v.id)::int as voter_count
        FROM Assembly a
        JOIN Voter v ON v.assemblyId = a.id
        GROUP BY a.id, a.name, a.nameHindi
        HAVING COUNT(v.id) > 0
        ORDER BY voter_count ASC;
    \);

    console.log(\Found \ assemblies with voter data:\);
    for (const a of assemblies) {
        console.log(\  - Assembly ID \ (\): \ voters\);
    }

    for (let i = 0; i < assemblies.length; i++) {
        const asm = assemblies[i];
        const asmName = asm.nameHindi || asm.name;
        const asmId = asm.id;
        const aStart = Date.now();

        // Check if this assembly already has 0 mixed families
        const mixedCheck = await prisma.\(\
            SELECT COUNT(*)::int as cnt
            FROM (
                SELECT familyId
                FROM Voter
                WHERE assemblyId = \ AND familyId IS NOT NULL
                GROUP BY familyId
                HAVING COUNT(DISTINCT caste) > 1
            ) t;
        \);
        const mixedCount = mixedCheck[0]?.cnt || 0;

        if (mixedCount === 0) {
            console.log(\\n[SKIPPING] Assembly \: \ already has 0 mixed families.\);
            continue;
        }

        console.log(\\n──────────────────────────────────────────────────\);
        console.log(\[\/\] Processing Assembly \: \ (\ voters)... (Mixed families before: \)\);

        // A. Partition familyId
        console.log(\  -> [1/4] Partitioning familyId by Booth + House + Religion + Caste + Lineage...\);
        await prisma.\(\
            UPDATE Voter
            SET familyId = CASE
              WHEN houseNumber NOT IN ('0', '1', '', '-', '00', 'NA', 'null') AND houseNumber IS NOT NULL THEN
                'FAM_' || assemblyId || '_B' || boothNumber || '_H' || houseNumber || '_' ||
                COALESCE(NULLIF(religion, ''), 'हिन्दू') || '_' ||
                COALESCE(NULLIF(caste, ''), 'अज्ञात') || '_' ||
                COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE(relativeName, ''), ' ', 1)), ''), 'ROOT')
              ELSE
                'FAM_' || assemblyId || '_B' || boothNumber || '_R_' || 
                COALESCE(NULLIF(religion, ''), 'हिन्दू') || '_' ||
                COALESCE(NULLIF(caste, ''), 'अज्ञात') || '_' ||
                COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE(relativeName, ''), ' ', 1)), ''), 'ROOT')
            END
            WHERE assemblyId = \;
        \);

        // B. Link spouses & relatives within the same house
        console.log(\  -> [2/4] Linking intra-house spouses & relatives...\);
        await prisma.\(\
            WITH spouse_links AS (
              SELECT DISTINCT ON (w.id)
                w.id AS voter_id,
                h.familyId AS target_family_id
              FROM Voter w
              JOIN Voter h 
                ON w.assemblyId = h.assemblyId
               AND w.boothNumber = h.boothNumber
               AND w.houseNumber = h.houseNumber
               AND w.religion = h.religion
               AND w.caste = h.caste
               AND h.name IS NOT NULL
               AND LENGTH(TRIM(h.name)) >= 3
               AND (
                 TRIM(w.relativeName) = TRIM(h.name)
                 OR TRIM(REGEXP_REPLACE(w.relativeName, '\\\\s+', '', 'g')) = TRIM(REGEXP_REPLACE(h.name, '\\\\s+', '', 'g'))
               )
              WHERE w.assemblyId = \
                AND w.familyId != h.familyId
            )
            UPDATE Voter v
            SET familyId = sl.target_family_id
            FROM spouse_links sl
            WHERE v.id = sl.voter_id;
        \);

        // C. Recalculate familySize
        console.log(\  -> [3/4] Recalculating familySize...\);
        await prisma.\(\
            WITH fam_counts AS (
                SELECT familyId, COUNT(*)::int as cnt
                FROM Voter
                WHERE assemblyId = \
                GROUP BY familyId
            )
            UPDATE Voter v
            SET familySize = fc.cnt, isHead = false
            FROM fam_counts fc
            WHERE v.assemblyId = \ AND v.familyId = fc.familyId;
        \);

        // D. Mark eldest member as head
        console.log(\  -> [4/4] Designating family head (eldest member)...\);
        await prisma.\(\
            UPDATE Voter
            SET isHead = true
            WHERE id IN (
                SELECT DISTINCT ON (familyId) id
                FROM Voter
                WHERE assemblyId = \
                ORDER BY familyId, age DESC, id ASC
            );
        \);

        const postCheck = await prisma.\(\
            SELECT COUNT(*)::int as cnt
            FROM (
                SELECT familyId
                FROM Voter
                WHERE assemblyId = \ AND familyId IS NOT NULL
                GROUP BY familyId
                HAVING COUNT(DISTINCT caste) > 1
            ) t;
        \);
        const postMixed = postCheck[0]?.cnt || 0;

        const aDuration = ((Date.now() - aStart) / 1000).toFixed(1);
        console.log(\  ✅ Assembly \ completed in \s. Mixed families remaining: \\);
    }

    const totalDuration = ((Date.now() - overallStartTime) / 1000 / 60).toFixed(2);
    console.log(\\n====================================================\);
    console.log(\🎉 ALL ASSEMBLIES COMPLETED IN \ MINUTES!\);
    console.log(\====================================================\);
}

run().catch(console.error).finally(() => prisma.\());
