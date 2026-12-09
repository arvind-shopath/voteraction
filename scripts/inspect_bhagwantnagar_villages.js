const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspect() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });
    console.log("Assembly:", asm?.id, asm?.name);
    if (!asm) return;

    // 1. Group voters by village
    const villages = await prisma.voter.groupBy({
        by: ['village'],
        where: { assemblyId: asm.id },
        _count: { id: true }
    });

    console.log("Total distinct village strings in AC 166:", villages.length);
    villages.sort((a, b) => b._count.id - a._count.id);
    console.log("Top 40 village records by voter count:");
    villages.slice(0, 40).forEach(v => {
        console.log(`- '${v.village}': ${v._count.id} voters`);
    });

    // 2. Look for suspicious villages (like 'वार्ड', digits, null, undefined, empty)
    const suspicious = villages.filter(v => 
        !v.village || 
        v.village.trim() === 'वार्ड' || 
        v.village.trim() === 'वार्ड नं.' || 
        /^[0-9०-९\s\-\.\/]+$/.test(v.village.trim()) ||
        v.village.length <= 2
    );
    console.log("\nSuspicious village names:", suspicious);

    // 3. For 'वार्ड', which booths are mapped to it?
    for (const s of suspicious) {
        const booths = await prisma.voter.findMany({
            where: { assemblyId: asm.id, village: s.village },
            select: { boothNumber: true },
            distinct: ['boothNumber']
        });
        const boothNumbers = booths.map(b => b.boothNumber).sort((a,b) => a-b);
        console.log(`\nBooths for suspicious village '${s.village}' (${boothNumbers.length} booths):`, boothNumbers.slice(0, 30));
        
        // Sample booth names from Booth table for these booths
        const sampleBoothRecords = await prisma.booth.findMany({
            where: { assemblyId: asm.id, number: { in: boothNumbers.slice(0, 5) } },
            select: { number: true, name: true, nameHi: true, villageNameHi: true, localityMohallaHi: true }
        });
        console.log(`Sample booth details for '${s.village}':`, sampleBoothRecords);
    }
}

inspect().catch(console.error).finally(() => prisma.$disconnect());
