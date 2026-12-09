const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== SYNCING EXACT ASSEMBLY IDS WITH FULL DATA RETENTION ===\n');

    // 1. Clean up temporary assemblies (preserving 14, 16, 17 which hold voter data)
    await prisma.assembly.deleteMany({
        where: { id: { notIn: [14, 16, 17] } }
    });

    // 2. Update 14, 16, 17
    await prisma.assembly.update({
        where: { id: 14 },
        data: {
            number: 375,
            name: 'गाजीपुर सदर',
            nameHindi: 'गाजीपुर सदर',
            nameEnglish: 'Ghazipur Sadar',
            district: 'गाजीपुर',
            districtHindi: 'गाजीपुर',
            districtEnglish: 'Ghazipur',
            state: 'Uttar Pradesh',
            candidateName: 'विनय शुक्ला',
            party: 'निर्दलीय (Independent)',
            themeColor: '#1E3A8A'
        }
    });

    await prisma.assembly.update({
        where: { id: 16 },
        data: {
            number: 175,
            name: 'लखनऊ कैंट',
            nameHindi: 'लखनऊ कैंट',
            nameEnglish: 'Lucknow Cantt',
            district: 'लखनऊ',
            districtHindi: 'लखनऊ',
            districtEnglish: 'Lucknow',
            state: 'Uttar Pradesh'
        }
    });

    await prisma.assembly.update({
        where: { id: 17 },
        data: {
            number: 174,
            name: 'लखनऊ मध्य',
            nameHindi: 'लखनऊ मध्य',
            nameEnglish: 'Lucknow Central',
            district: 'लखनऊ',
            districtHindi: 'लखनऊ',
            districtEnglish: 'Lucknow',
            state: 'Uttar Pradesh'
        }
    });

    // 3. Create all other assemblies with their historical IDs
    const assembliesToInsert = [
        { id: 18, number: 148, name: 'सिकटा', nameHindi: 'सिकटा', nameEnglish: 'Sikta', district: 'पश्चिमी चंपारण', districtHindi: 'पश्चिमी चंपारण', districtEnglish: 'West Champaran', state: 'Bihar' },
        { id: 19, number: 170, name: 'सरोजिनी नगर', nameHindi: 'सरोजिनी नगर', nameEnglish: 'Sarojini Nagar', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: 'अखिलेश यादव', party: 'सपा (SP)' },
        { id: 20, number: 171, name: 'लखनऊ पश्चिम', nameHindi: 'लखनऊ पश्चिम', nameEnglish: 'Lucknow West', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { id: 21, number: 166, name: 'भगवंतनगर', nameHindi: 'भगवंतनगर', nameEnglish: 'Bhagwantnagar', district: 'उन्नाव', districtHindi: 'उन्नाव', districtEnglish: 'Unnao', state: 'Uttar Pradesh', candidateName: 'अरविंद त्रिपाठी \'गुड्डू\'', candidateImageUrl: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg', party: 'भाजपा (BJP)' },
        { id: 22, number: 168, name: 'मलिहाबाद', nameHindi: 'मलिहाबाद', nameEnglish: 'Malihabad', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { id: 23, number: 169, name: 'बक्शी का तालाब', nameHindi: 'बक्शी का तालाब', nameEnglish: 'Bakshi Ka Talab', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { id: 24, number: 172, name: 'लखनऊ उत्तर', nameHindi: 'लखनऊ उत्तर', nameEnglish: 'Lucknow North', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { id: 25, number: 173, name: 'लखनऊ पूर्व', nameHindi: 'लखनऊ पूर्व', nameEnglish: 'Lucknow East', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { id: 26, number: 176, name: 'मोहनलालगंज', nameHindi: 'मोहनलालगंज', nameEnglish: 'Mohanlalganj', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' }
    ];

    for (const a of assembliesToInsert) {
        await prisma.assembly.create({
            data: {
                id: a.id,
                number: a.number,
                name: a.name,
                nameHindi: a.nameHindi,
                nameEnglish: a.nameEnglish,
                district: a.district,
                districtHindi: a.districtHindi,
                districtEnglish: a.districtEnglish,
                state: a.state,
                candidateName: a.candidateName || null,
                candidateImageUrl: a.candidateImageUrl || null,
                party: a.party || 'Independent',
                themeColor: '#1E3A8A',
                historicalResults: '[]',
                casteEquation: '[]'
            }
        });
    }

    // 4. Connect Vinay Shukla (9930291939) -> Ghazipur Sadar (ID: 14)
    await prisma.user.updateMany({
        where: { mobile: '9930291939' },
        data: { assemblyId: 14, name: 'विनय शुक्ला', role: 'CANDIDATE', status: 'Active' }
    });

    // 5. Connect Arvind Tripathi Guddu (9999000000) & team -> Bhagwantnagar (ID: 21)
    const gudduMobiles = ['9999000000', '9999000011', '9999000022', '9999000033', '9999000044', '9999000055'];
    await prisma.user.updateMany({
        where: { mobile: { in: gudduMobiles } },
        data: { assemblyId: 21 }
    });
    await prisma.worker.updateMany({
        where: { mobile: { in: gudduMobiles } },
        data: { assemblyId: 21 }
    });

    // 6. Connect Akhilesh Yadav -> Sarojini Nagar (ID: 19)
    await prisma.user.updateMany({
        where: { mobile: '9876543210' },
        data: { assemblyId: 19, name: 'अखिलेश यादव', role: 'CANDIDATE', status: 'Active' }
    });

    console.log('=== VERIFYING FINAL SYNCHRONIZED ASSEMBLIES ===');
    const all = await prisma.assembly.findMany({
        orderBy: { number: 'asc' },
        include: {
            _count: { select: { voters: true, booths: true, users: true, households: true } }
        }
    });

    all.forEach(x => {
        console.log('ID: ' + x.id + ' | #' + x.number + ' ' + x.name + ' (' + x.district + ', ' + x.state + ') | Voters: ' + x._count.voters.toLocaleString('en-IN') + ' | Booths: ' + x._count.booths + ' | Households: ' + x._count.households + ' | Cand: ' + (x.candidateName || 'None'));
    });

    process.exit(0);
}

main();
