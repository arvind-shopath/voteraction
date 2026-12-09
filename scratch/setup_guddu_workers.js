const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function run() {
    console.log('=== 1. Finding Candidate Arvind Tripathi Guddu ===');
    const assemblies = await prisma.assembly.findMany({
        include: { booths: true, users: true }
    });

    console.log(`Found ${assemblies.length} assemblies.`);
    let assembly = assemblies.find(a => 
        (a.candidateName && (a.candidateName.includes('अरविंद') || a.candidateName.includes('Arvind') || a.candidateName.includes('त्रिपाठी') || a.candidateName.includes('गुड्डू') || a.candidateName.includes('Tripathi'))) ||
        (a.name && (a.name.includes('भगवंतनगर') || a.name.includes('Bhagwant') || a.number === 166))
    );

    if (!assembly && assemblies.length > 0) {
        assembly = assemblies.find(a => a.number === 166) || assemblies[0];
    }

    if (!assembly) {
        console.error('Assembly not found!');
        return;
    }

    console.log(`Target Assembly: ${assembly.name} (#${assembly.number}), Candidate: ${assembly.candidateName}, ID: ${assembly.id}`);
    const assemblyId = assembly.id;


    // 2. Find Booth #1 in this Assembly
    const booth1 = await prisma.booth.findFirst({
        where: {
            assemblyId: assemblyId,
            number: 1
        }
    }) || await prisma.booth.findFirst({
        where: { assemblyId: assemblyId },
        orderBy: { number: 'asc' }
    });

    if (!booth1) {
        console.error('Booth 1 not found for this assembly!');
        return;
    }

    console.log('Target Booth 1:', booth1.id, booth1.number, booth1.nameHi || booth1.name);

    // 3. Find Villages in Booth 1
    const sampleVoters = await prisma.voter.findMany({
        where: { assemblyId, boothNumber: booth1.number },
        select: { village: true, villageHi: true, villageEn: true },
        take: 200
    });

    const villageSet = new Set();
    sampleVoters.forEach(v => {
        if (v.village) villageSet.add(v.village);
        if (v.villageHi) villageSet.add(v.villageHi);
    });
    const assignedVillages = Array.from(villageSet).filter(Boolean);
    console.log('Assigned Villages for Booth 1:', assignedVillages);

    // 4. Select ~100 Voters by Family
    console.log('Selecting ~100 voters from Booth 1 grouped by family...');
    const allBooth1Voters = await prisma.voter.findMany({
        where: { assemblyId, boothNumber: booth1.number },
        orderBy: [
            { sectionNo: 'asc' },
            { houseNumber: 'asc' },
            { serialNo: 'asc' }
        ],
        select: {
            id: true,
            epic: true,
            name: true,
            nameHi: true,
            relativeName: true,
            houseNumber: true,
            familyHeadEpic: true,
            caste: true,
            religion: true
        }
    });

    console.log('Total voters in Booth 1:', allBooth1Voters.length);

    // Group voters by Family Head / House Cluster
    const familyMap = new Map();
    for (const v of allBooth1Voters) {
        const familyKey = v.familyHeadEpic 
            ? ('HEAD_' + v.familyHeadEpic)
            : ('HN_' + v.houseNumber + '_' + (v.religion || '') + '_' + (v.caste || '') + '_' + ((v.relativeName || '').trim()));
        
        if (!familyMap.has(familyKey)) {
            familyMap.set(familyKey, []);
        }
        familyMap.get(familyKey).push(v);
    }

    const selectedVoterIds = [];
    let familyCount = 0;
    for (const [key, members] of familyMap.entries()) {
        if (selectedVoterIds.length >= 100 && selectedVoterIds.length + members.length > 115) {
            break;
        }
        members.forEach(m => selectedVoterIds.push(m.id));
        familyCount++;
        if (selectedVoterIds.length >= 100) {
            break;
        }
    }

    console.log('Selected voters:', selectedVoterIds.length, 'across families:', familyCount);

    // 5. Setup Password & Worker Helper
    const hashedPassword = await bcrypt.hash('Voteraction@1010', 10);

    async function upsertWorkerUser({ mobile, name, type, role, boothId, boothIds, assignedVillages }) {
        console.log('Upserting user:', mobile, name, type, role);
        
        let user = await prisma.user.findFirst({
            where: { OR: [{ mobile: mobile }, { username: mobile }] }
        });

        if (user) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: {
                    name,
                    password: hashedPassword,
                    role,
                    status: 'Active',
                    assemblyId
                }
            });
        } else {
            user = await prisma.user.create({
                data: {
                    name,
                    username: mobile,
                    mobile: mobile,
                    password: hashedPassword,
                    role,
                    status: 'Active',
                    assemblyId
                }
            });
        }

        let worker = await prisma.worker.findFirst({
            where: {
                OR: [
                    { userId: user.id },
                    { mobile: mobile, assemblyId: assemblyId }
                ]
            }
        });

        const idsJson = boothIds && boothIds.length > 0 ? JSON.stringify(boothIds) : null;
        const villagesJson = assignedVillages && assignedVillages.length > 0 ? JSON.stringify(assignedVillages) : null;

        if (worker) {
            worker = await prisma.worker.update({
                where: { id: worker.id },
                data: {
                    name,
                    mobile,
                    type,
                    assemblyId,
                    boothId: boothId || null,
                    boothIds: idsJson,
                    assignedVillages: villagesJson,
                    status: 'Active',
                    userId: user.id
                }
            });
        } else {
            worker = await prisma.worker.create({
                data: {
                    name,
                    mobile,
                    type,
                    assemblyId,
                    boothId: boothId || null,
                    boothIds: idsJson,
                    assignedVillages: villagesJson,
                    status: 'Active',
                    performanceScore: 0,
                    userId: user.id
                }
            });
        }

        return { user, worker };
    }

    // Worker 1: 9999000011 - Election Manager
    const w1 = await upsertWorkerUser({
        mobile: '9999000011',
        name: 'इलेक्शन मैनेजर (अरविंद त्रिपाठी गुड्डू)',
        type: 'ELECTION_MANAGER',
        role: 'ELECTION_MANAGER'
    });

    // Worker 2: 9999000022 - Booth Incharge (Booth #1)
    const w2 = await upsertWorkerUser({
        mobile: '9999000022',
        name: 'बूथ इंचार्ज (बूथ - 1)',
        type: 'BOOTH_MANAGER',
        role: 'WORKER',
        boothId: booth1.id,
        boothIds: [booth1.id]
    });

    // Worker 3: 9999000033 - Panna Pramukh (Booth #1, 100 voters)
    const w3 = await upsertWorkerUser({
        mobile: '9999000033',
        name: 'पन्ना प्रमुख (बूथ - 1)',
        type: 'PANNA_PRAMUKH',
        role: 'WORKER',
        boothId: booth1.id,
        boothIds: [booth1.id]
    });

    // Assign voters to Panna Pramukh
    console.log('Assigning voters to Panna Pramukh Worker ID:', w3.worker.id);
    await prisma.voter.updateMany({
        where: { pannaPramukhId: w3.worker.id },
        data: { pannaPramukhId: null }
    });

    const updateResult = await prisma.voter.updateMany({
        where: { id: { in: selectedVoterIds } },
        data: { pannaPramukhId: w3.worker.id }
    });
    console.log('Assigned voters count:', updateResult.count);

    // Worker 4: 9999000044 - Ground Worker (Booth #1 Village)
    const w4 = await upsertWorkerUser({
        mobile: '9999000044',
        name: 'ग्राउंड वर्कर (बूथ - 1 गांव)',
        type: 'FIELD',
        role: 'WORKER',
        boothId: booth1.id,
        assignedVillages: assignedVillages
    });

    // Worker 5: 9999000055 - Social Media Incharge
    const w5 = await upsertWorkerUser({
        mobile: '9999000055',
        name: 'सोशल मीडिया इंचार्ज',
        type: 'SOCIAL_MEDIA_INCHARGE',
        role: 'WORKER'
    });

    console.log('SUCCESS: All 5 workers created/updated successfully!');
}
run()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect());
