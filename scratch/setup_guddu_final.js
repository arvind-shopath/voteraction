const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('=== 1. Setting Candidate to अरविंद त्रिपाठी (गुड्डू) on Assembly 14 ===');
    const assemblyId = 14;

    await prisma.assembly.update({
        where: { id: assemblyId },
        data: {
            candidateName: 'अरविंद त्रिपाठी (गुड्डू)',
            nameHindi: 'गाजीपुर सदर',
            whatsappTemplateText: 'कृपया अपना बहुमूल्य मत देकर अरविंद त्रिपाठी (गुड्डू) को भारी मतों से विजयी बनाएं।'
        }
    });

    // Update candidate user
    let candidateUser = await prisma.user.findFirst({
        where: { role: 'CANDIDATE', assemblyId: assemblyId }
    });

    if (candidateUser) {
        await prisma.user.update({
            where: { id: candidateUser.id },
            data: {
                name: 'अरविंद त्रिपाठी (गुड्डू)'
            }
        });
    }

    // 2. Find Booth 1 in Assembly 14
    const booth1 = await prisma.booth.findFirst({
        where: { assemblyId: assemblyId, number: 1 }
    });

    console.log('Booth 1:', booth1.id, booth1.number, booth1.nameHi || booth1.name);

    // 3. Find village for Booth 1
    const villageName = booth1.villageNameHi || booth1.villageNameEn || 'सौरी';
    console.log('Booth 1 Village:', villageName);

    // 4. Select ~100 voters from Booth 1 strictly by family
    const allBooth1Voters = await prisma.voter.findMany({
        where: { assemblyId: assemblyId, boothNumber: 1 },
        orderBy: [
            { houseNumber: 'asc' },
            { serialNo: 'asc' }
        ],
        select: {
            id: true,
            name: true,
            relativeName: true,
            houseNumber: true,
            householdId: true,
            familyId: true,
            caste: true,
            religion: true
        }
    });

    console.log('Total voters in Booth 1:', allBooth1Voters.length);

    // Group by family
    const familyMap = new Map();
    for (const v of allBooth1Voters) {
        const familyKey = v.householdId 
            ? ('HH_' + v.householdId) 
            : (v.familyId ? ('FAM_' + v.familyId) : ('HN_' + (v.houseNumber || '0') + '_' + (v.religion || '') + '_' + (v.caste || '') + '_' + ((v.relativeName || '').trim())));
        
        if (!familyMap.has(familyKey)) {
            familyMap.set(familyKey, []);
        }
        familyMap.get(familyKey).push(v);
    }

    const selectedVoterIds = [];
    let familyCount = 0;
    for (const [key, members] of familyMap.entries()) {
        members.forEach(m => selectedVoterIds.push(m.id));
        familyCount++;
        if (selectedVoterIds.length >= 100) {
            break;
        }
    }

    console.log('Selected ' + selectedVoterIds.length + ' voters across ' + familyCount + ' complete families.');

    const hashedPassword = await bcrypt.hash('Voteraction@1010', 10);

    async function createWorker({ mobile, name, type, role, boothId, boothIds, assignedVillages }) {
        console.log('Setting up ' + mobile + ' (' + name + ') as ' + type + ' / ' + role);
        
        let user = await prisma.user.findFirst({
            where: { OR: [{ mobile: mobile }, { username: mobile }] }
        });

        if (user) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: {
                    name: name,
                    password: hashedPassword,
                    role: role,
                    status: 'Active',
                    assemblyId: assemblyId
                }
            });
        } else {
            user = await prisma.user.create({
                data: {
                    name: name,
                    username: mobile,
                    mobile: mobile,
                    password: hashedPassword,
                    role: role,
                    status: 'Active',
                    assemblyId: assemblyId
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
                    name: name,
                    mobile: mobile,
                    type: type,
                    assemblyId: assemblyId,
                    boothId: boothId || null,
                    boothIds: idsJson,
                    assignedVillages: villagesJson,
                    userId: user.id
                }
            });
        } else {
            worker = await prisma.worker.create({
                data: {
                    name: name,
                    mobile: mobile,
                    type: type,
                    assemblyId: assemblyId,
                    boothId: boothId || null,
                    boothIds: idsJson,
                    assignedVillages: villagesJson,
                    performanceScore: 0,
                    userId: user.id
                }
            });
        }

        return { user, worker };
    }

    // 1. 9999000011 - Election Manager
    const w1 = await createWorker({
        mobile: '9999000011',
        name: 'इलेक्शन मैनेजर (अरविंद त्रिपाठी गुड्डू)',
        type: 'ELECTION_MANAGER',
        role: 'ELECTION_MANAGER'
    });

    // 2. 9999000022 - Booth Incharge (Booth - 1)
    const w2 = await createWorker({
        mobile: '9999000022',
        name: 'बूथ इंचार्ज (बूथ - 1)',
        type: 'BOOTH_MANAGER',
        role: 'WORKER',
        boothId: booth1.id,
        boothIds: [booth1.id]
    });

    // 3. 9999000033 - Panna Pramukh (Booth - 1, 100 voters)
    const w3 = await createWorker({
        mobile: '9999000033',
        name: 'पन्ना प्रमुख (बूथ - 1)',
        type: 'PANNA_PRAMUKH',
        role: 'WORKER',
        boothId: booth1.id,
        boothIds: [booth1.id]
    });

    // Assign voters to Panna Pramukh
    await prisma.voter.updateMany({
        where: { pannaPramukhId: w3.worker.id },
        data: { pannaPramukhId: null }
    });

    const assigned = await prisma.voter.updateMany({
        where: { id: { in: selectedVoterIds } },
        data: { pannaPramukhId: w3.worker.id }
    });
    console.log('Assigned ' + assigned.count + ' voters to Panna Pramukh!');

    // 4. 9999000044 - Ground Worker (Booth - 1 Village)
    const w4 = await createWorker({
        mobile: '9999000044',
        name: 'ग्राउंड वर्कर (बूथ - 1 गांव)',
        type: 'FIELD',
        role: 'WORKER',
        boothId: booth1.id,
        assignedVillages: [villageName]
    });

    // 5. 9999000055 - Social Media Incharge
    const w5 = await createWorker({
        mobile: '9999000055',
        name: 'सोशल मीडिया इंचार्ज',
        type: 'SOCIAL_MEDIA_INCHARGE',
        role: 'WORKER'
    });

    console.log('=== ALL 5 USERS AND WORKERS CONFIGURED SUCCESSFULLY! ===');
    process.exit(0);
}

main();
