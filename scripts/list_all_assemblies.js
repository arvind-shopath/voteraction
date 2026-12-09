const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const assemblies = await prisma.assembly.findMany({
        select: { id: true, number: true, name: true, nameHindi: true, totalVoters: true },
        orderBy: { id: 'asc' }
    });
    console.table(assemblies);

    const voterCounts = await prisma.$queryRaw`
        SELECT a.id, a.name, a."nameHindi", COUNT(v.id)::int as voter_count
        FROM "Assembly" a
        LEFT JOIN "Voter" v ON a.id = v."assemblyId"
        GROUP BY a.id, a.name, a."nameHindi"
        ORDER BY voter_count DESC
    `;
    console.table(voterCounts);

    // Check mixed caste families and false muslims across all assemblies
    const mixedFamilies = await prisma.$queryRaw`
        SELECT "assemblyId", COUNT(DISTINCT "familyId")::int as mixed_family_count
        FROM (
            SELECT "assemblyId", "familyId"
            FROM "Voter"
            GROUP BY "assemblyId", "familyId"
            HAVING COUNT(DISTINCT caste) > 1
        ) sub
        GROUP BY "assemblyId";
    `;
    console.log('Mixed families by assembly:', mixedFamilies);

    const falseMuslims = await prisma.$queryRaw`
        SELECT "assemblyId", COUNT(*)::int as false_muslim_count
        FROM "Voter"
        WHERE religion = 'मुस्लिम'
          AND caste IN (
            'पासी', 'जाटव', 'यादव', 'अहीर', 'ब्राह्मण', 'क्षत्रिय', 'क्षत्रिय/राजपूत', 
            'कुर्मी', 'कुर्मी/पटेल', 'मौर्य', 'लाला', 'कायस्थ', 'कायस्थ/लाला', 'वैश्य', 
            'वैश्य/बनिया', 'तेली', 'सोनार', 'लोध', 'नाई', 'बढ़ई', 'लोहार', 'कुम्हार', 
            'प्रजापति', 'निषाद', 'कश्यप', 'पाल', 'धोबी', 'कोरी', 'वाल्मीकि', 'खटीक'
          )
        GROUP BY "assemblyId";
    `;
    console.log('False Muslims by assembly:', falseMuslims);
}

main().catch(console.error).finally(() => prisma.$disconnect());
