const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runSql(sql) {
  return await prisma.$executeRawUnsafe(sql);
}

async function main() {
  console.log('--- Starting Ultra-Fast & Safe 4-Tier Caste Taxonomy Migration (SQL with WAL) ---');
  
  // Set SQLite timeout and WAL
  await prisma.$executeRawUnsafe(`PRAGMA journal_mode = WAL;`);
  await prisma.$executeRawUnsafe(`PRAGMA busy_timeout = 60000;`);

  // 1. Muslim castes -> Primary Caste: 'मुस्लिम', category: 'Minority', religion: 'मुस्लिम'
  console.log('1. Migrating Muslim Castes to Primary Caste: "मुस्लिम"...');
  const muslimUpdates = [
    { oldCaste: 'मुस्लिम समुदाय', sub: 'मुस्लिम' },
    { oldCaste: 'खान', sub: 'खान' },
    { oldCaste: 'अंसारी', sub: 'अंसारी' },
    { oldCaste: 'शेख', sub: 'शेख' },
    { oldCaste: 'कुरैशी', sub: 'कुरैशी' },
    { oldCaste: 'सैयद', sub: 'सैयद' },
    { oldCaste: 'सैय्यद', sub: 'सैय्यद' },
    { oldCaste: 'सिद्दीकी', sub: 'सिद्दीकी' },
    { oldCaste: 'मंसूरी', sub: 'मंसूरी' },
    { oldCaste: 'मलिक', sub: 'मलिक' },
    { oldCaste: 'शाह/फकीर', sub: 'शाह' },
    { oldCaste: 'शाह', sub: 'शाह' },
    { oldCaste: 'फकीर', sub: 'फकीर' },
    { oldCaste: 'सलमानी', sub: 'सलमानी' },
    { oldCaste: 'उस्मानी', sub: 'उस्मानी' },
    { oldCaste: 'पठान', sub: 'पठान' },
    { oldCaste: 'फारूकी', sub: 'फारूकी' },
    { oldCaste: 'मुस्लिम', sub: 'मुस्लिम' }
  ];

  for (const item of muslimUpdates) {
    try {
      const updated = await runSql(`
        UPDATE Voter 
        SET caste = 'मुस्लिम',
            religion = 'मुस्लिम',
            casteCategory = 'Minority',
            subCaste = CASE 
              WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN '${item.sub}'
              ELSE subCaste
            END
        WHERE caste = '${item.oldCaste}'
      `);
      console.log(`  - Migrated '${item.oldCaste}' -> ${updated} records`);
    } catch (e) {
      console.error(`  - Error on ${item.oldCaste}:`, e.message);
    }
  }

  // 2. Panchal (विश्वकर्मा / बढ़ई / लोहार)
  console.log('\n2. Migrating Vishwakarma / Badhai / Lohar -> Primary Caste: "पंचाल"...');
  const panchalUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'पंचाल',
        religion = 'हिन्दू',
        casteCategory = 'OBC',
        subCaste = CASE 
          WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN 'विश्वकर्मा'
          ELSE subCaste
        END
    WHERE caste IN ('विश्वकर्मा', 'बढ़ई', 'लोहार')
  `);
  console.log(`  - Panchal updated: ${panchalUpdated} records`);

  // 3. Kshatriya (क्षत्रिय/राजपूत -> क्षत्रिय)
  console.log('\n3. Standardizing Kshatriya (क्षत्रिय/राजपूत -> क्षत्रिय)...');
  const kshatriyaUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'क्षत्रिय',
        religion = 'हिन्दू',
        casteCategory = 'General'
    WHERE caste IN ('क्षत्रिय/राजपूत', 'राजपूत', 'ठाकुर')
  `);
  console.log(`  - Kshatriya updated: ${kshatriyaUpdated} records`);

  // 4. Lala / Kayastha (कायस्थ/लाला -> लाला)
  console.log('\n4. Standardizing Lala / Kayastha (कायस्थ/लाला -> लाला)...');
  const lalaUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'लाला',
        religion = 'हिन्दू',
        casteCategory = 'General'
    WHERE caste IN ('कायस्थ/लाला', 'कायस्थ')
  `);
  console.log(`  - Lala updated: ${lalaUpdated} records`);

  // 5. Ahir (यादव -> अहीर with subCaste: 'यादव')
  console.log('\n5. Standardizing Ahir (यादव -> अहीर)...');
  const ahirUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'अहीर',
        religion = 'हिन्दू',
        casteCategory = 'OBC',
        subCaste = CASE 
          WHEN (subCaste IS NULL OR subCaste = '' OR subCaste = 'Unknown' OR subCaste = 'अज्ञात') THEN 'यादव'
          ELSE subCaste
        END
    WHERE caste = 'यादव'
  `);
  console.log(`  - Ahir updated: ${ahirUpdated} records`);

  // 6. Kurmi (कुर्मी/पटेल -> कुर्मी)
  console.log('\n6. Standardizing Kurmi (कुर्मी/पटेल -> कुर्मी)...');
  const kurmiUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'कुर्मी',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('कुर्मी/पटेल', 'पटेल')
  `);
  console.log(`  - Kurmi updated: ${kurmiUpdated} records`);

  // 7. Vaishya (वैश्य/बनिया -> वैश्य)
  console.log('\n7. Standardizing Vaishya (वैश्य/बनिया -> वैश्य)...');
  const vaishyaUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'वैश्य',
        religion = 'हिन्दू',
        casteCategory = 'General'
    WHERE caste IN ('वैश्य/बनिया', 'बनिया')
  `);
  console.log(`  - Vaishya updated: ${vaishyaUpdated} records`);

  // 8. Pal / Baghel (पाल/बघेल -> पाल)
  console.log('\n8. Standardizing Pal (पाल/बघेल -> पाल)...');
  const palUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'पाल',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('पाल/बघेल', 'बघेल')
  `);
  console.log(`  - Pal updated: ${palUpdated} records`);

  // 9. Nai (नाई/सैनी, नाई/सेन -> नाई)
  console.log('\n9. Standardizing Nai (नाई/सैनी, नाई/सेन -> नाई)...');
  const naiUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'नाई',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('नाई/सैनी', 'नाई/सेन', 'सेन')
  `);
  console.log(`  - Nai updated: ${naiUpdated} records`);

  // 10. Kushwaha / Maurya (मौर्य/कुशवाहा -> कुशवाहा)
  console.log('\n10. Standardizing Kushwaha (मौर्य/कुशवाहा -> कुशवाहा)...');
  const kushwahaUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'कुशवाहा',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('मौर्य/कुशवाहा', 'मौर्य')
  `);
  console.log(`  - Kushwaha updated: ${kushwahaUpdated} records`);

  // 11. Lodh (लोध/लोधी, लोधी -> लोध)
  console.log('\n11. Standardizing Lodh (लोध/लोधी, लोधी -> लोध)...');
  const lodhUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'लोध',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('लोध/लोधी', 'लोधी')
  `);
  console.log(`  - Lodh updated: ${lodhUpdated} records`);

  // 12. Nishad (कश्यप/निषाद, बिंद -> निषाद)
  console.log('\n12. Standardizing Nishad (कश्यप/निषाद, बिंद -> निषाद)...');
  const nishadUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'निषाद',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste IN ('कश्यप/निषाद', 'बिंद')
  `);
  console.log(`  - Nishad updated: ${nishadUpdated} records`);

  // 13. Dhobi (धोबी/कनौजिया -> धोबी)
  console.log('\n13. Standardizing Dhobi (धोबी/कनौजिया -> धोबी)...');
  const dhobiUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'धोबी',
        religion = 'हिन्दू',
        casteCategory = 'SC'
    WHERE caste = 'धोबी/कनौजिया'
  `);
  console.log(`  - Dhobi updated: ${dhobiUpdated} records`);

  // 14. Jatav (जाटव/रविदास -> जाटव)
  console.log('\n14. Standardizing Jatav (जाटव/रविदास -> जाटव)...');
  const jatavUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'जाटव',
        religion = 'हिन्दू',
        casteCategory = 'SC'
    WHERE caste = 'जाटव/रविदास'
  `);
  console.log(`  - Jatav updated: ${jatavUpdated} records`);

  // 15. Kumhar (प्रजापति/कुम्हार -> कुम्हार)
  console.log('\n15. Standardizing Kumhar (प्रजापति/कुम्हार -> कुम्हार)...');
  const kumharUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'कुम्हार',
        religion = 'हिन्दू',
        casteCategory = 'OBC'
    WHERE caste = 'प्रजापति/कुम्हार'
  `);
  console.log(`  - Kumhar updated: ${kumharUpdated} records`);

  // 16. Khatik (सोनकर/खटीक -> खटीक)
  console.log('\n16. Standardizing Khatik (सोनकर/खटीक -> खटीक)...');
  const khatikUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'खटीक',
        religion = 'हिन्दू',
        casteCategory = 'SC'
    WHERE caste = 'सोनकर/खटीक'
  `);
  console.log(`  - Khatik updated: ${khatikUpdated} records`);

  // 17. Valmiki (बाल्मीकि -> वाल्मीकि)
  console.log('\n17. Standardizing Valmiki (बाल्मीकि -> वाल्मीकि)...');
  const valmikiUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'वाल्मीकि',
        religion = 'हिन्दू',
        casteCategory = 'SC'
    WHERE caste = 'बाल्मीकि'
  `);
  console.log(`  - Valmiki updated: ${valmikiUpdated} records`);

  // 18. Hindu spelling standardization (हिंदू / Hindu -> हिन्दू)
  console.log('\n18. Standardizing Hindu religion spelling (हिंदू / Hindu -> हिन्दू)...');
  const hinduUpdated = await runSql(`
    UPDATE Voter 
    SET religion = 'हिन्दू'
    WHERE religion IN ('हिंदू', 'Hindu')
  `);
  console.log(`  - Hindu religion spelling updated: ${hinduUpdated} records`);

  // 19. Tyagi -> Caste: 'ब्राह्मण', Subcaste: 'त्यागी'
  console.log('\n19. Standardizing Tyagi -> Caste: "ब्राह्मण", Subcaste: "त्यागी"...');
  const tyagiUpdated = await runSql(`
    UPDATE Voter 
    SET caste = 'ब्राह्मण',
        subCaste = 'त्यागी',
        religion = 'हिन्दू',
        casteCategory = 'General'
    WHERE caste = 'त्यागी' OR subCaste = 'त्यागी'
  `);
  console.log(`  - Tyagi updated: ${tyagiUpdated} records`);

  console.log('\n=== Migration Completed Successfully! ===');
}

main().catch(console.error).finally(() => prisma.$disconnect());
