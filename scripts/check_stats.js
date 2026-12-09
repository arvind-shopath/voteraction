const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const assembly = await prisma.assembly.findFirst({ where: { OR: [{ name: { contains: 'Mohanlalganj' } }, { nameHindi: { contains: 'मोहनलालगंज' } }] } });
    console.log('Mohanlalganj Assembly:', assembly?.id, assembly?.nameHi, assembly?.totalVoters);

    const mergedDalit = await prisma.voter.count({ where: { caste: { contains: 'जाटव/पासी' } } });
    console.log('Voters with caste containing जाटव/पासी (DB total):', mergedDalit);

    const mergedDalitMLG = await prisma.voter.count({ where: { assemblyId: assembly?.id, caste: { contains: 'जाटव/पासी' } } });
    console.log('Voters with caste containing जाटव/पासी in Mohanlalganj:', mergedDalitMLG);

    const christianCaste = await prisma.voter.count({ where: { caste: 'ईसाई' } });
    console.log('Voters with caste = ईसाई (DB total):', christianCaste);

    const distinctCastes = await prisma.$queryRaw`
        SELECT caste, COUNT(*)::int as count 
        FROM "Voter" 
        WHERE "assemblyId" = ${assembly?.id} 
        GROUP BY caste 
        ORDER BY count DESC 
        LIMIT 25
    `;
    console.log('Top castes in Mohanlalganj:', distinctCastes);

    const distinctReligions = await prisma.$queryRaw`
        SELECT religion, COUNT(*)::int as count 
        FROM "Voter" 
        WHERE "assemblyId" = ${assembly?.id} 
        GROUP BY religion 
        ORDER BY count DESC
    `;
    console.log('Religions in Mohanlalganj:', distinctReligions);

    const hinduWithMuslimRel = await prisma.$queryRaw`
        SELECT caste, COUNT(*)::int as count
        FROM "Voter"
        WHERE "assemblyId" = ${assembly?.id}
          AND religion = 'मुस्लिम'
          AND caste IN ('पासी', 'जाटव', 'यादव', 'ब्राह्मण', 'क्षत्रिय', 'क्षत्रिय/राजपूत', 'कुर्मी', 'कुर्मी/पटेल', 'मौर्य', 'लाला', 'कायस्थ', 'कायस्थ/लाला', 'वैश्य', 'वैश्य/बनिया', 'तेली', 'सोनार', 'लोध', 'नाई', 'बढ़ई', 'लोहार', 'कुम्हार', 'प्रजापति', 'निषाद', 'कश्यप', 'पाल', 'धोबी', 'कोरी', 'वाल्मीकि', 'खटीक')
        GROUP BY caste
        ORDER BY count DESC
    `;
    console.log('Hindu Castes with religion = मुस्लिम in Mohanlalganj:', hinduWithMuslimRel);

    const house490 = await prisma.$queryRaw`
        SELECT id, name, "relativeName", caste, "subCaste", religion, "familyId", "isHead", "familySize"
        FROM "Voter"
        WHERE "assemblyId" = ${assembly?.id} AND "boothNumber" = 10 AND "houseNumber" = '490'
        ORDER BY id ASC
    `;
    const house490Rows = await prisma.$queryRaw`
        SELECT id, name, "relativeName", caste, "subCaste", religion, "familyId", "isHead", "familySize"
        FROM "Voter"
        WHERE "assemblyId" = ${assembly?.id} AND "boothNumber" = 10 AND "houseNumber" = '490'
        ORDER BY id ASC
    `;
    const jatavPasi = await prisma.$queryRaw`
        SELECT COUNT(*)::int as cnt
        FROM "Voter"
        WHERE ("name" ~* '(जाटव|चमार|रविदास|गौतम|कुरील|कुरीले|अहिरवार|शंखवार|भारती)' OR "relativeName" ~* '(जाटव|चमार|रविदास|गौतम|कुरील|कुरीले|अहिरवार|शंखवार|भारती)')
          AND caste = 'पासी'
    `;
    console.log('Voters with Jatav markers currently marked Pasi:', jatavPasi[0].cnt);
    console.table(house490Rows);
}

main().catch(console.error).finally(() => prisma.$disconnect());
