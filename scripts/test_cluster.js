const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testClustering() {
    const voters = await prisma.voter.findMany({
        where: { assemblyId: 26, boothNumber: 10, houseNumber: '490' },
        select: { id: true, name: true, relativeName: true, caste: true, religion: true, age: true }
    });

    console.log(`Testing clustering on ${voters.length} voters in Booth 10 House 490:`);

    // Smart lineage resolver:
    // 1. Build a name set of all members in the house
    const names = new Map();
    voters.forEach(v => {
        const cleanName = (v.name || '').trim();
        names.set(cleanName, v);
    });

    // 2. For each voter, determine their family lineage root:
    // If their relativeName matches someone in the house, the root is that person (or that person's root).
    // Otherwise, their relativeName is the root.
    const clusters = new Map();

    voters.forEach(v => {
        const cleanRel = (v.relativeName || '').trim();
        const cleanName = (v.name || '').trim();
        const caste = v.caste || 'अज्ञात';
        const religion = (v.religion || 'हिन्दू').trim();

        // Normalizing first 2 words of relative name to handle slight spelling variations (e.g. रज्जन लाल vs राज्जन लाल)
        let rootKey = cleanRel.replace(/[^a-zA-Z\u0900-\u097F]/g, '').slice(0, 8);
        if (!rootKey) rootKey = cleanName.replace(/[^a-zA-Z\u0900-\u097F]/g, '').slice(0, 8);

        // Check if relative is a member whose father is someone else (2-generation link)
        if (names.has(cleanRel)) {
            const parent = names.get(cleanRel);
            // If parent's relative is also in the house, link to that ancestor
            const parentRel = (parent.relativeName || '').trim();
            if (parentRel) {
                rootKey = parentRel.replace(/[^a-zA-Z\u0900-\u097F]/g, '').slice(0, 8);
            }
        }

        const clusterKey = `${religion}_${caste}_${rootKey}`;
        if (!clusters.has(clusterKey)) {
            clusters.set(clusterKey, []);
        }
        clusters.get(clusterKey).push(v);
    });

    for (const [key, list] of clusters.entries()) {
        console.log(`\n--- Family Cluster: [${key}] (${list.length} members) ---`);
        list.forEach(m => console.log(`  - ${m.name} (${m.age} yrs), relative: ${m.relativeName}, caste: ${m.caste}, rel: ${m.religion}`));
    }
}

testClustering().finally(() => prisma.$disconnect());
