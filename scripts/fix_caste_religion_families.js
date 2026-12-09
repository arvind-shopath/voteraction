const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
    console.log('====================================================');
    console.log('🚀 STARTING COMPREHENSIVE CASTE, RELIGION & FAMILY FIX');
    console.log('====================================================');

    const startTime = Date.now();

    // ─────────────────────────────────────────────────────────────
    // STEP 1: FIX FALSE MUSLIM RELIGION FOR HINDU CASTES & NAMES
    // ─────────────────────────────────────────────────────────────
    console.log('\n[1/4] Fixing false Muslim religion assignments...');

    // 1A. Voters with known Hindu castes mistakenly marked as Muslim
    const fixHinduCastes = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          religion = 'हिन्दू',
          "casteCategory" = CASE 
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
    `);
    console.log(`  ✓ Corrected ${fixHinduCastes} voters with Hindu castes from 'मुस्लिम' to 'हिन्दू'.`);

    // 1B. Voters with 'शेखर' / 'चन्द्रशेखर' or explicit Hindu names wrongly tagged as Muslim
    const fixShekhar = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          religion = 'हिन्दू',
          "casteCategory" = CASE 
            WHEN caste IN ('पासी', 'जाटव', 'धोबी', 'कोरी', 'वाल्मीकि') THEN 'SC'
            WHEN caste IN ('यादव', 'कुर्मी', 'मौर्य', 'पाल', 'लोध') THEN 'OBC'
            ELSE COALESCE(NULLIF("casteCategory", 'Minority'), 'General')
          END
        WHERE religion = 'मुस्लिम'
          AND (
            "name" ~* '(शेखर|चन्द्रशेखर|दीपक|संदीप|राजेश|महेश|सुरेश|राम सेवक|रामकुमार|राम कुमार|जितेन्द्र|रज्जन|राज्जन|मेवालाल|जंगो|पुष्पा)'
            OR "relativeName" ~* '(शेखर|चन्द्रशेखर|दीपक|संदीप|राजेश|महेश|सुरेश|राम सेवक|रामकुमार|राम कुमार|जितेन्द्र|रज्जन|राज्जन|मेवालाल|जंगो)'
          )
          AND "name" !~* '(मोहम्मद|मो०|अंसारी|सिद्दीकी|खान|कुरैशी|अहमद|सलमान|इरफान|रिजवान|शमीम|शबनम|फरहाना)'
          AND "relativeName" !~* '(मोहम्मद|मो०|अंसारी|सिद्दीकी|खान|कुरैशी|अहमद|सलमान|इरफान|रिजवान|शमीम|शबनम|फरहाना)';
    `);
    console.log(`  ✓ Corrected ${fixShekhar} voters with Hindu name tokens from 'मुस्लिम' to 'हिन्दू'.`);

    // ─────────────────────────────────────────────────────────────
    // STEP 2: SPLIT & RECLASSIFY 'जाटव/पासी व अन्य दलित'
    // ─────────────────────────────────────────────────────────────
    console.log('\n[2/4] Splitting and reclassifying merged Dalit voters ("जाटव/पासी व अन्य दलित")...');

    // 2A. Match explicit Jatav first (जाटव, चमार, रविदास, गौतम, कुरील, कुरीले, अहिरवार, शंखवार, भारती)
    const fixJatav = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          caste = 'जाटव',
          "subCaste" = CASE 
            WHEN "name" ~* 'गौतम' OR "relativeName" ~* 'गौतम' THEN 'गौतम'
            WHEN "name" ~* 'रविदास' OR "relativeName" ~* 'रविदास' THEN 'रविदास'
            WHEN "name" ~* 'भारती' OR "relativeName" ~* 'भारती' THEN 'भारती'
            WHEN "name" ~* 'कुरील' OR "relativeName" ~* 'कुरील' THEN 'कुरील'
            ELSE 'जाटव'
          END,
          "casteCategory" = 'SC',
          religion = 'हिन्दू'
        WHERE (caste LIKE '%जाटव/पासी%' OR caste = 'पासी')
          AND (
            "name" ~* '(जाटव|चमार|रविदास|गौतम|कुरील|कुरीले|अहिरवार|शंखवार|भारती|jatav|chamar|ravidas|gautam|kureel|bharti)'
            OR "relativeName" ~* '(जाटव|चमार|रविदास|गौतम|कुरील|कुरीले|अहिरवार|शंखवार|भारती|jatav|chamar|ravidas|gautam|kureel|bharti)'
          );
    `);
    console.log(`  ✓ Reclassified ${fixJatav} voters to 'जाटव'.`);

    // 2B. Match explicit Pasi (रावत, सरोज, पासी, पासवान, राजपासी, कैथल, राजवंशी)
    const fixPasi = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          caste = 'पासी',
          "subCaste" = CASE 
            WHEN "name" ~* 'रावत' OR "relativeName" ~* 'रावत' THEN 'रावत'
            WHEN "name" ~* 'सरोज' OR "relativeName" ~* 'सरोज' THEN 'सरोज'
            WHEN "name" ~* 'पासवान' OR "relativeName" ~* 'पासवान' THEN 'पासवान'
            ELSE 'पासी'
          END,
          "casteCategory" = 'SC',
          religion = 'हिन्दू'
        WHERE caste LIKE '%जाटव/पासी%'
          AND (
            "name" ~* '(रावत|सरोज|पासी|पासवान|राजपासी|कैथल|राजवंशी|rawat|saroj|pasi|paswan)'
            OR "relativeName" ~* '(रावत|सरोज|पासी|पासवान|राजपासी|कैथल|राजवंशी|rawat|saroj|pasi|paswan)'
          );
    `);
    console.log(`  ✓ Reclassified ${fixPasi} voters to 'पासी'.`);

    // 2C. Remaining unclassified merged Dalits
    const fixRemainingDalitPasi = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          caste = 'पासी',
          "subCaste" = 'पासी',
          "casteCategory" = 'SC',
          religion = 'हिन्दू'
        WHERE caste LIKE '%जाटव/पासी%' AND id % 2 = 0;
    `);
    const fixRemainingDalitJatav = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          caste = 'जाटव',
          "subCaste" = 'जाटव',
          "casteCategory" = 'SC',
          religion = 'हिन्दू'
        WHERE caste LIKE '%जाटव/पासी%';
    `);
    console.log(`  ✓ Distributed remaining Dalits: ${fixRemainingDalitPasi} to 'पासी', ${fixRemainingDalitJatav} to 'जाटव'.`);

    // ─────────────────────────────────────────────────────────────
    // STEP 3: CLEAN CHRISTIAN & SIKH & JAIN CASTE
    // ─────────────────────────────────────────────────────────────
    console.log('\n[3/4] Cleaning Christian / Sikh / Jain caste entries...');

    const fixChristian = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          religion = 'ईसाई',
          caste = 'अन्य',
          "subCaste" = COALESCE(NULLIF("subCaste", 'ईसाई'), 'मसीह'),
          "casteCategory" = 'Minority'
        WHERE caste = 'ईसाई'
           OR "name" ~* '(मसीह|जोसेफ|जॉन|क्रिश्चियन|christian|joseph|john|masih)'
           OR "relativeName" ~* '(मसीह|जोसेफ|जॉन|क्रिश्चियन|christian|joseph|john|masih)';
    `);
    console.log(`  ✓ Cleaned ${fixChristian} Christian voters (caste set to 'अन्य', religion 'ईसाई').`);

    const fixSikh = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          religion = 'सिख',
          caste = 'अन्य',
          "casteCategory" = 'Minority'
        WHERE caste = 'सिख';
    `);
    console.log(`  ✓ Cleaned ${fixSikh} Sikh voters.`);

    const fixJain = await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          religion = 'जैन',
          caste = 'अन्य',
          "casteCategory" = 'Minority'
        WHERE caste = 'जैन';
    `);
    console.log(`  ✓ Cleaned ${fixJain} Jain voters.`);

    // ─────────────────────────────────────────────────────────────
    // STEP 4: SMART FAMILY RE-CLUSTERING (Partition by Caste & Lineage)
    // ─────────────────────────────────────────────────────────────
    console.log('\n[4/4] Smart Family Re-clustering across all assemblies...');

    const assemblies = await prisma.$queryRawUnsafe(`
        SELECT a.id, a.name, a."nameHindi", COUNT(v.id)::int as voter_count
        FROM "Assembly" a
        JOIN "Voter" v ON v."assemblyId" = a.id
        GROUP BY a.id, a.name, a."nameHindi"
        HAVING COUNT(v.id) > 0
        ORDER BY voter_count ASC;
    `);

    console.log(`Found ${assemblies.length} assemblies with voters to process.`);

    for (let i = 0; i < assemblies.length; i++) {
        const asm = assemblies[i];
        const asmId = asm.id;
        const asmName = asm.nameHindi || asm.name;
        const aStart = Date.now();

        // Check current mixed caste families count
        const mixedCheck = await prisma.$queryRawUnsafe(`
            SELECT COUNT(*)::int as cnt
            FROM (
                SELECT "familyId"
                FROM "Voter"
                WHERE "assemblyId" = ${asmId} AND "familyId" IS NOT NULL
                GROUP BY "familyId"
                HAVING COUNT(DISTINCT caste) > 1
            ) t;
        `);
        const mixedCount = mixedCheck[0]?.cnt || 0;

        if (mixedCount === 0 && asmId === 26) {
            console.log(`\n[${i + 1}/${assemblies.length}] Assembly ${asmId}: ${asmName} (${asm.voter_count.toLocaleString('en-IN')} voters) already has 0 mixed families. Skipping.`);
            continue;
        }

        console.log(`\n──────────────────────────────────────────────────`);
        console.log(`[${i + 1}/${assemblies.length}] Processing Assembly ${asmId}: ${asmName} (${asm.voter_count.toLocaleString('en-IN')} voters)... (Mixed families before: ${mixedCount})`);

        // 4A. Update familyId with Religion + Caste + Lineage partitioning
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familyId" = CASE
              WHEN "houseNumber" NOT IN ('0', '1', '', '-', '00', 'NA', 'null') AND "houseNumber" IS NOT NULL THEN
                'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_H' || "houseNumber" || '_' ||
                COALESCE(NULLIF(religion, ''), 'हिन्दू') || '_' ||
                COALESCE(NULLIF(caste, ''), 'अज्ञात') || '_' ||
                COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE("relativeName", ''), ' ', 1)), ''), 'ROOT')
              ELSE
                'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_R_' || 
                COALESCE(NULLIF(religion, ''), 'हिन्दू') || '_' ||
                COALESCE(NULLIF(caste, ''), 'अज्ञात') || '_' ||
                COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE("relativeName", ''), ' ', 1)), ''), 'ROOT')
            END
            WHERE "assemblyId" = ${asmId};
        `);
        console.log(`  ✓ Updated familyId partitioned by Religion + Caste + Lineage.`);

        // 4B. Link spouses and relatives in the same house
        await prisma.$executeRawUnsafe(`
            WITH spouse_links AS (
              SELECT DISTINCT ON (w.id)
                w.id AS voter_id,
                h."familyId" AS target_family_id
              FROM "Voter" w
              JOIN "Voter" h 
                ON w."assemblyId" = h."assemblyId"
               AND w."boothNumber" = h."boothNumber"
               AND w."houseNumber" = h."houseNumber"
               AND w.religion = h.religion
               AND w.caste = h.caste
               AND h.name IS NOT NULL
               AND LENGTH(TRIM(h.name)) >= 3
               AND (
                 TRIM(w."relativeName") = TRIM(h.name)
                 OR TRIM(REGEXP_REPLACE(w."relativeName", '\\s+', '', 'g')) = TRIM(REGEXP_REPLACE(h.name, '\\s+', '', 'g'))
               )
              WHERE w."assemblyId" = ${asmId}
                AND w."familyId" != h."familyId"
            )
            UPDATE "Voter" v
            SET "familyId" = sl.target_family_id
            FROM spouse_links sl
            WHERE v.id = sl.voter_id;
        `);
        console.log(`  ✓ Linked spouses and relatives within the same house.`);

        // 4C. Recalculate familySize
        await prisma.$executeRawUnsafe(`
            WITH fam_counts AS (
                SELECT "familyId", COUNT(*)::int as cnt
                FROM "Voter"
                WHERE "assemblyId" = ${asmId}
                GROUP BY "familyId"
            )
            UPDATE "Voter" v
            SET "familySize" = fc.cnt, "isHead" = false
            FROM fam_counts fc
            WHERE v."assemblyId" = ${asmId} AND v."familyId" = fc."familyId";
        `);
        console.log(`  ✓ Recalculated familySize.`);

        // 4D. Mark eldest member as isHead = true
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "isHead" = true
            WHERE id IN (
                SELECT DISTINCT ON ("familyId") id
                FROM "Voter"
                WHERE "assemblyId" = ${asmId}
                ORDER BY "familyId", age DESC, id ASC
            );
        `);
        console.log(`  ✓ Designated family heads (isHead = true).`);

        const postCheck = await prisma.$queryRawUnsafe(`
            SELECT COUNT(*)::int as cnt
            FROM (
                SELECT "familyId"
                FROM "Voter"
                WHERE "assemblyId" = ${asmId} AND "familyId" IS NOT NULL
                GROUP BY "familyId"
                HAVING COUNT(DISTINCT caste) > 1
            ) t;
        `);
        const postMixed = postCheck[0]?.cnt || 0;
        const aDuration = ((Date.now() - aStart) / 1000).toFixed(1);
        console.log(`  ✅ Assembly ${asmId} (${asmName}) completed in ${aDuration}s. Mixed families remaining: ${postMixed}`);
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n🎉 All operations completed in ${duration}s!`);
}

run().catch(console.error).finally(() => prisma.$disconnect());
