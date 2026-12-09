/**
 * Demo Assembly Seed Script
 * Creates: Demo Assembly (999), 10 booths, ~2000 voters, 15 villages, 5 demo users
 * Run: node scripts/create_demo_assembly.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const DEMO_ASSEMBLY_NUMBER = 999;
const DEMO_PASSWORD = 'demo123';

// 15 villages/wards (5 urban + 10 rural)
const VILLAGES = [
    // Urban wards (वार्ड)
    { name: 'वार्ड 1 - गांधी नगर', isUrban: true },
    { name: 'वार्ड 2 - नेहरू चौक', isUrban: true },
    { name: 'वार्ड 3 - अंबेडकर नगर', isUrban: true },
    { name: 'वार्ड 4 - इंदिरा नगर', isUrban: true },
    { name: 'वार्ड 5 - शास्त्री नगर', isUrban: true },
    // Rural villages (गांव)
    { name: 'रामपुर', isUrban: false },
    { name: 'श्यामपुर', isUrban: false },
    { name: 'लक्ष्मीपुर', isUrban: false },
    { name: 'कृष्णापुर', isUrban: false },
    { name: 'सीतापुर', isUrban: false },
    { name: 'हनुमानपुर', isUrban: false },
    { name: 'देवपुर', isUrban: false },
    { name: 'भोलापुर', isUrban: false },
    { name: 'सूरजपुर', isUrban: false },
    { name: 'चंदनपुर', isUrban: false },
];

// Caste data for demo
const CASTES = [
    { caste: 'ब्राह्मण', category: 'General', religion: 'हिन्दू', weight: 12 },
    { caste: 'ठाकुर', category: 'General', religion: 'हिन्दू', weight: 10 },
    { caste: 'वैश्य', category: 'General', religion: 'हिन्दू', weight: 8 },
    { caste: 'कायस्थ', category: 'General', religion: 'हिन्दू', weight: 5 },
    { caste: 'जाटव', category: 'SC', religion: 'हिन्दू', weight: 15 },
    { caste: 'पासी', category: 'SC', religion: 'हिन्दू', weight: 10 },
    { caste: 'यादव', category: 'OBC', religion: 'हिन्दू', weight: 12 },
    { caste: 'कुर्मी', category: 'OBC', religion: 'हिन्दू', weight: 8 },
    { caste: 'लोधी', category: 'OBC', religion: 'हिन्दू', weight: 6 },
    { caste: 'मुस्लिम', category: 'Minority', religion: 'मुस्लिम', weight: 14 },
];

const FIRST_NAMES_MALE = ['राम', 'श्याम', 'मोहन', 'सोहन', 'रवि', 'अजय', 'विजय', 'संजय', 'अनिल', 'सुनील', 'राकेश', 'दिनेश', 'महेश', 'सुरेश', 'नरेश', 'कमल', 'विमल', 'शिव', 'राजेश', 'रमेश'];
const FIRST_NAMES_FEMALE = ['सीता', 'गीता', 'रीता', 'मीता', 'सुमन', 'रेखा', 'ममता', 'शांति', 'उर्मिला', 'सरिता', 'कमला', 'विमला', 'रमा', 'लक्ष्मी', 'दुर्गा', 'पुष्पा', 'माया', 'सावित्री', 'कुसुम', 'रजनी'];
const LAST_NAMES = ['शर्मा', 'वर्मा', 'गुप्ता', 'सिंह', 'यादव', 'पटेल', 'मिश्रा', 'तिवारी', 'चौधरी', 'राठौर', 'कुमार', 'सक्सेना', 'श्रीवास्तव', 'पांडे', 'दुबे'];

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function pickCaste() {
    const totalWeight = CASTES.reduce((s, c) => s + c.weight, 0);
    let r = Math.random() * totalWeight;
    for (const c of CASTES) { r -= c.weight; if (r <= 0) return c; }
    return CASTES[0];
}

function generateVoterName(gender) {
    const firstName = gender === 'Male' ? rand(FIRST_NAMES_MALE) : rand(FIRST_NAMES_FEMALE);
    const lastName = rand(LAST_NAMES);
    return `${firstName} ${lastName}`;
}

async function main() {
    console.log('=== Demo Assembly Seed ===\n');

    // Sync sequences
    const syncSeq = async (table) => {
        try {
            await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1) + 1, false)`);
        } catch (e) {
            console.log(`Could not sync sequence for ${table}:`, e.message);
        }
    };
    await syncSeq('Assembly');
    await syncSeq('Booth');
    await syncSeq('Voter');
    await syncSeq('Household');
    await syncSeq('User');
    await syncSeq('Worker');
    await syncSeq('ElectionHistory');
    await syncSeq('Task');
    await syncSeq('Event');
    await syncSeq('WorkerJanSampark');
    await syncSeq('Issue');

    // Hash password
    const hashedPw = await bcrypt.hash(DEMO_PASSWORD, 10);

    // ─── Step 1: Create/Update Demo Assembly ───
    console.log('[1] Creating Demo Assembly...');
    const assembly = await prisma.assembly.upsert({
        where: { number: DEMO_ASSEMBLY_NUMBER },
        update: {
            name: 'डेमो विधानसभा',
            nameHindi: 'डेमो विधानसभा',
            nameEnglish: 'Demo Assembly',
            district: 'डेमो जनपद',
            isDemoAssembly: true,
            candidateName: 'राहुल कुमार वर्मा',
            party: 'निर्दलीय',
            themeColor: '#7C3AED',
            casteEquation: JSON.stringify({
                General: 35, SC: 25, OBC: 26, Minority: 14,
                topCastes: ['ब्राह्मण', 'ठाकुर', 'जाटव', 'यादव', 'मुस्लिम'],
            }),
            totalBooths: 10,
        },
        create: {
            number: DEMO_ASSEMBLY_NUMBER,
            name: 'डेमो विधानसभा',
            nameHindi: 'डेमो विधानसभा',
            nameEnglish: 'Demo Assembly',
            district: 'डेमो जनपद',
            state: 'उत्तर प्रदेश',
            isDemoAssembly: true,
            candidateName: 'राहुल कुमार वर्मा',
            party: 'निर्दलीय',
            themeColor: '#7C3AED',
            casteEquation: JSON.stringify({
                General: 35, SC: 25, OBC: 26, Minority: 14,
                topCastes: ['ब्राह्मण', 'ठाकुर', 'जाटव', 'यादव', 'मुस्लिम'],
            }),
            totalBooths: 10,
            historicalResults: JSON.stringify([
                { year: 2022, winner: 'राहुल कुमार वर्मा', party: 'BJP', votes: 65432, margin: 12500 },
                { year: 2017, winner: 'रमेश यादव', party: 'SP', votes: 58000, margin: 8200 },
            ]),
        },
    });
    console.log(`    Assembly ID=${assembly.id}, Number=999 ✓`);

    // ─── Step 2: Election History ───
    await prisma.electionHistory.deleteMany({ where: { assemblyId: assembly.id } });
    await prisma.electionHistory.createMany({
        data: [
            { assemblyId: assembly.id, year: 2022, candidateName: 'राहुल कुमार वर्मा', partyName: 'भाजपा (BJP)', votesReceived: 65432, votePercentage: 45.1, totalVotes: 145000, result: 'WON', margin: 12500 },
            { assemblyId: assembly.id, year: 2022, candidateName: 'रमेश यादव', partyName: 'सपा (SP)', votesReceived: 52932, votePercentage: 36.5, totalVotes: 145000, result: 'LOST', margin: -12500 },
            { assemblyId: assembly.id, year: 2022, candidateName: 'सुरेश कुमार', partyName: 'बसपा (BSP)', votesReceived: 18500, votePercentage: 12.8, totalVotes: 145000, result: 'LOST', margin: -46932 },
            { assemblyId: assembly.id, year: 2017, candidateName: 'रमेश यादव', partyName: 'सपा (SP)', votesReceived: 58000, votePercentage: 42.0, totalVotes: 138000, result: 'WON', margin: 8200 },
            { assemblyId: assembly.id, year: 2017, candidateName: 'सुरेश शर्मा', partyName: 'भाजपा (BJP)', votesReceived: 49800, votePercentage: 36.1, totalVotes: 138000, result: 'LOST', margin: -8200 },
        ],
    });
    console.log('    Election History ✓');

    // ─── Step 3: Create 10 Booths across 4 Polling Stations ───
    console.log('\n[2] Creating 10 Booths across 4 Polling Stations...');
    await prisma.booth.deleteMany({ where: { assemblyId: assembly.id } });

    const BOOTH_DEFINITIONS = [
        // स्टेशन 1: प्राथमिक विद्यालय सीतापुर (Booths 1, 2, 3)
        { number: 1, name: 'प्राथमिक विद्यालय सीतापुर (कक्ष संख्या 1)', nameEn: 'Primary School Sitapur (Room 1)', village: 'सीतापुर' },
        { number: 2, name: 'प्राथमिक विद्यालय सीतापुर (कक्ष संख्या 2)', nameEn: 'Primary School Sitapur (Room 2)', village: 'गांधी नगर' },
        { number: 3, name: 'प्राथमिक विद्यालय सीतापुर (कक्ष संख्या 3)', nameEn: 'Primary School Sitapur (Room 3)', village: 'नेहरू नगर' },
        // स्टेशन 2: गांधी स्मारक इंटर कॉलेज (Booths 4, 5, 6)
        { number: 4, name: 'गांधी स्मारक इंटर कॉलेज (कक्ष संख्या 1)', nameEn: 'Gandhi Memorial Inter College (Room 1)', village: 'पटेल नगर' },
        { number: 5, name: 'गांधी स्मारक इंटर कॉलेज (कक्ष संख्या 2)', nameEn: 'Gandhi Memorial Inter College (Room 2)', village: 'सुभाष नगर' },
        { number: 6, name: 'गांधी स्मारक इंटर कॉलेज (कक्ष संख्या 3)', nameEn: 'Gandhi Memorial Inter College (Room 3)', village: 'शास्त्री नगर' },
        // स्टेशन 3: पंचायत भवन सौरी (Booths 7, 8)
        { number: 7, name: 'पंचायत भवन सौरी (कक्ष संख्या 1)', nameEn: 'Panchayat Bhawan Sauri (Room 1)', village: 'सौरी खास' },
        { number: 8, name: 'पंचायत भवन सौरी (कक्ष संख्या 2)', nameEn: 'Panchayat Bhawan Sauri (Room 2)', village: 'सौरी देहात' },
        // स्टेशन 4: सामुदायिक केंद्र कटघरा (Booths 9, 10)
        { number: 9, name: 'सामुदायिक केंद्र कटघरा (कक्ष संख्या 1)', nameEn: 'Community Center Katghara (Room 1)', village: 'कटघरा पूर्व' },
        { number: 10, name: 'सामुदायिक केंद्र कटघरा (कक्ष संख्या 2)', nameEn: 'Community Center Katghara (Room 2)', village: 'कटघरा पश्चिम' },
    ];

    const booths = [];
    for (const bDef of BOOTH_DEFINITIONS) {
        const booth = await prisma.booth.create({
            data: {
                number: bDef.number,
                assemblyId: assembly.id,
                name: bDef.name,
                nameEn: bDef.nameEn,
                villageNameHi: bDef.village,
                villageNameEn: bDef.village,
                totalVoters: 200,
                status: 'Medium',
            },
        });
        booths.push(booth);
    }
    console.log(`    10 booths created across 4 Polling Stations ✓`);

    // ─── Step 4: Create ~2000 Voters (200 per booth) ───
    console.log('\n[3] Creating ~2000 Voters...');
    await prisma.voter.deleteMany({ where: { assemblyId: assembly.id } });
    await prisma.household.deleteMany({ where: { assemblyId: assembly.id } });

    let totalVotersCreated = 0;
    let serialCounter = 1;
    const familyGroups = [];

    for (const booth of booths) {
        const villageName = BOOTH_DEFINITIONS[booth.number - 1].village;
        let boothSerial = 1;

        // 40 families per booth, ~5 members each = 200 voters
        for (let fam = 1; fam <= 40; fam++) {
            const casteInfo = pickCaste();
            const headName = generateVoterName('Male');
            const memberCount = randInt(3, 6);
            const houseNo = `${fam}`;
            const familyId = `DEMO-${booth.number}-${fam}`;

            // Create household
            const household = await prisma.household.create({
                data: {
                    householdCode: `H-999-${booth.number}-${String(fam).padStart(4, '0')}`,
                    assemblyId: assembly.id,
                    boothNumber: booth.number,
                    houseNumber: houseNo,
                    village: villageName,
                    villageHi: villageName,
                    villageEn: villageName,
                    district: 'डेमो जनपद',
                    state: 'उत्तर प्रदेश',
                    locationStatus: 'Unmapped',
                },
            });

            // Create family members
            for (let m = 0; m < memberCount; m++) {
                const gender = m === 0 ? 'Male' : (Math.random() > 0.5 ? 'Male' : 'Female');
                const name = generateVoterName(gender);
                const isHead = m === 0;
                const age = isHead ? randInt(35, 65) : randInt(18, 60);

                await prisma.voter.create({
                    data: {
                        name,
                        age,
                        gender,
                        relativeName: isHead ? `${rand(FIRST_NAMES_MALE)} ${rand(LAST_NAMES)}` : headName,
                        relationType: isHead ? 'Father' : (gender === 'Female' && m === 1 ? 'Husband' : 'Father'),
                        houseNumber: houseNo,
                        village: villageName,
                        caste: casteInfo.caste,
                        subCaste: casteInfo.caste,
                        casteCategory: casteInfo.category,
                        religion: casteInfo.religion,
                        familyId,
                        isHead,
                        serialNo: serialCounter++,
                        boothNumber: booth.number,
                        assemblyId: assembly.id,
                        householdId: household.id,
                        supportStatus: rand(['Pro', 'Neutral', 'Neutral', 'Against', 'Neutral']),
                        epic: `DEMO${String(serialCounter).padStart(8, '0')}`,
                    },
                });
                boothSerial++;
                totalVotersCreated++;
            }
            familyGroups.push({ boothId: booth.id, household });
        }

        // Update booth totalVoters
        await prisma.booth.update({ where: { id: booth.id }, data: { totalVoters: boothSerial - 1 } });
        process.stdout.write(`\r    Booth ${booth.number}/10 — ${totalVotersCreated} voters created`);
    }
    console.log(`\n    ✓ ${totalVotersCreated} voters created`);

    // Seed ECI Statuses for demo testing in Booth 1 & 2
    console.log('\n    Seeding ECI status variations for demo...');
    const sampleVoters = await prisma.voter.findMany({
        where: { assemblyId: assembly.id, boothNumber: 1 },
        take: 6,
        orderBy: { id: 'asc' }
    });
    if (sampleVoters.length >= 6) {
        // 2 New Card requests (Form 6)
        await prisma.voter.update({
            where: { id: sampleVoters[0].id },
            data: { eciStatus: 'NEW_REQUEST', verificationStatus: 'PENDING', epic: null, notes: 'फॉर्म 6: नया नाम जुड़वाने हेतु आवेदन दर्ज' }
        });
        await prisma.voter.update({
            where: { id: sampleVoters[1].id },
            data: { eciStatus: 'NEW_REQUEST', verificationStatus: 'PENDING', epic: null, notes: 'फॉर्म 6: 18 वर्ष आयु पूर्ण, नया वोटर कार्ड आवेदन' }
        });
        // 2 Delete requests (Form 7)
        await prisma.voter.update({
            where: { id: sampleVoters[2].id },
            data: { eciStatus: 'DELETE_REQUESTED', status: 'In-active', notes: '[विलोपन कारण: मृत्यु (Deceased)] मतदाता का निधन हो चुका है' }
        });
        await prisma.voter.update({
            where: { id: sampleVoters[3].id },
            data: { eciStatus: 'DELETE_REQUESTED', status: 'In-active', notes: '[विलोपन कारण: अन्यत्र प्रस्थान (Shifted)] परिवार अन्य शहर में स्थायी रूप से शिफ्ट हो गया' }
        });
        // 2 Resolved (Card generated / resolved)
        await prisma.voter.update({
            where: { id: sampleVoters[4].id },
            data: { eciStatus: 'RESOLVED_ADDED', verificationStatus: 'VERIFIED', notes: 'ECI द्वारा नया वोटर कार्ड सफलतापूर्वक जारी' }
        });
        await prisma.voter.update({
            where: { id: sampleVoters[5].id },
            data: { eciStatus: 'RESOLVED_DELETED', status: 'Dead', notes: 'ECI द्वारा मतदाता सूची से नाम विलोपित (मृतक)' }
        });
    }

    // Update assembly totals
    await prisma.assembly.update({
        where: { id: assembly.id },
        data: { totalVoters: totalVotersCreated, totalBooths: 10 },
    });

    // ─── Step 5: Create Demo Users ───
    console.log('\n[4] Creating Demo Users...');

    const demoUsers = [
        { mobile: '0000000000', username: 'demo_candidate', name: 'राहुल कुमार वर्मा (Demo)', role: 'CANDIDATE' },
        { mobile: '0000000001', username: 'demo_manager', name: 'प्रबंधक (Election Manager Demo)', role: 'ELECTION_MANAGER' },
        { mobile: '0000000002', username: 'demo_booth', name: 'बूथ अध्यक्ष (Demo)', role: 'WORKER' },
        { mobile: '0000000003', username: 'demo_panna', name: 'पन्ना प्रमुख (Demo)', role: 'WORKER' },
        { mobile: '0000000004', username: 'demo_field', name: 'ग्राउंड वर्कर (Demo)', role: 'WORKER' },
        { mobile: '0000000005', username: 'demo_station', name: 'पोलिंग स्टेशन इंचार्ज (Demo)', role: 'WORKER' },
        { mobile: '0000000006', username: 'demo_social', name: 'सोशल मीडिया इंचार्ज (Demo)', role: 'WORKER' },
        { mobile: '0000000007', username: 'demo_transport', name: 'ट्रांसपोर्ट इंचार्ज (Demo)', role: 'WORKER' },
    ];

    for (const u of demoUsers) {
        const existingUser = await prisma.user.findFirst({ where: { mobile: u.mobile } });
        if (existingUser) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    name: u.name, role: u.role, status: 'Active',
                    assemblyId: assembly.id, isDemoUser: true,
                    password: hashedPw, isTrial: false,
                    trialExpiryDate: null,
                    expiryDate: null,
                    enabledFeatures: JSON.stringify([
                        'voter_management', 'booth_management', 'worker_management',
                        'dashboard', 'direct_calling', 'households',
                        'jansampark', 'events', 'issues', 'tasks',
                        'social_media', 'whatsapp_slip', 'ai_assistant',
                        'campaign_progress', 'surveys', 'poll_day', 'eci_updates'
                    ]),
                },
            });
            console.log(`    Updated: ${u.mobile} (${u.role})`);
        } else {
            await prisma.user.create({
                data: {
                    mobile: u.mobile, username: u.username, name: u.name,
                    role: u.role, status: 'Active',
                    assemblyId: assembly.id, isDemoUser: true, password: hashedPw,
                    isTrial: false,
                    trialExpiryDate: null,
                    expiryDate: null,
                    enabledFeatures: JSON.stringify([
                        'voter_management', 'booth_management', 'worker_management',
                        'dashboard', 'direct_calling', 'households',
                        'jansampark', 'events', 'issues', 'tasks',
                        'social_media', 'whatsapp_slip', 'ai_assistant',
                        'campaign_progress', 'surveys', 'poll_day', 'eci_updates'
                    ]),
                },
            });
            console.log(`    Created: ${u.mobile} (${u.role})`);
        }
    }

    // ─── Step 6: Create Workers for demo booth/panna/field/station users ───
    console.log('\n[5] Creating Worker records for demo users...');
    const boothUser = await prisma.user.findFirst({ where: { mobile: '0000000002' } });
    const pannaUser = await prisma.user.findFirst({ where: { mobile: '0000000003' } });
    const fieldUser = await prisma.user.findFirst({ where: { mobile: '0000000004' } });
    const stationUser = await prisma.user.findFirst({ where: { mobile: '0000000005' } });
    const socialUser = await prisma.user.findFirst({ where: { mobile: '0000000006' } });
    const transportUser = await prisma.user.findFirst({ where: { mobile: '0000000007' } });

    for (const [u, type, boothId, pollingStationName] of [
        [boothUser, 'BOOTH_MANAGER', booths[0].id, null],
        [pannaUser, 'PANNA_PRAMUKH', booths[0].id, null],
        [fieldUser, 'FIELD', null, null],
        [stationUser, 'POLLING_STATION_INCHARGE', booths[0].id, 'प्राथमिक विद्यालय सीतापुर'],
        [socialUser, 'SOCIAL_MEDIA_INCHARGE', null, null],
        [transportUser, 'TRANSPORT_INCHARGE', null, null],
    ]) {
        if (!u) continue;
        const existingWorker = await prisma.worker.findFirst({ where: { userId: u.id } });
        if (!existingWorker) {
            await prisma.worker.create({
                data: {
                    name: u.name, assemblyId: assembly.id,
                    type, userId: u.id,
                    boothId: boothId || undefined,
                    pollingStationName: pollingStationName || undefined,
                },
            });
        } else {
            await prisma.worker.update({
                where: { id: existingWorker.id },
                data: {
                    name: u.name,
                    type,
                    boothId: boothId || undefined,
                    pollingStationName: pollingStationName || undefined,
                },
            });
        }
    }
    console.log('    Worker records ✓');

    // ─── Step 7: Seed Tasks ───
    console.log('\n[6] Seeding Demo Tasks...');
    await prisma.task.deleteMany({ where: { assemblyId: assembly.id } });
    const stationWorker = await prisma.worker.findFirst({ where: { userId: stationUser.id } });
    const boothWorker = await prisma.worker.findFirst({ where: { userId: boothUser.id } });
    const pannaWorker = await prisma.worker.findFirst({ where: { userId: pannaUser.id } });
    const fieldWorker = await prisma.worker.findFirst({ where: { userId: fieldUser.id } });

    const tasksData = [
        {
            title: 'मतदान केंद्र सीतापुर के तीनों बूथों की मतदाता सूची सत्यापन',
            description: 'प्राथमिक विद्यालय सीतापुर पोलिंग स्टेशन के सम्बद्ध बूथ 1, 2 और 3 के पन्ना प्रमुखों से मतदाता पर्ची व संपर्क स्थिति का सत्यापन करें।',
            status: 'Pending',
            priority: 'High',
            workerId: stationWorker.id,
            assemblyId: assembly.id,
            dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        },
        {
            title: 'बूथ 1 के पन्ना प्रमुखों की समन्वय बैठक',
            description: 'बूथ 1 के सभी 10 पन्ना प्रमुखों को बुलाकर घर-घर जनसंपर्क अभियान की समीक्षा करें।',
            status: 'Pending',
            priority: 'High',
            workerId: boothWorker.id,
            assemblyId: assembly.id,
            dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        },
        {
            title: 'सीतापुर क्षेत्र के नए 18+ मतदाताओं के फॉर्म-6 भरवाएं',
            description: 'युवा मतदाताओं की पहचान कर उन्हें वोटर हेल्पलाइन एप या ऑफलाइन फॉर्म-6 के माध्यम से ईसीआई से जुड़वाएं।',
            status: 'Completed',
            priority: 'Medium',
            workerId: fieldWorker.id,
            assemblyId: assembly.id,
            completedAt: new Date(),
            report: '15 नए मतदाताओं के आवेदन सफलतापूर्वक भरवाए गए।',
        },
        {
            title: 'पन्ना संख्या 1 से 5 के परिवारों से व्यक्तिगत संपर्क',
            description: 'अपने पन्ने के 30 परिवारों से मिलकर प्रत्याशी का संदेश पत्रक वितरित करें।',
            status: 'Pending',
            priority: 'Medium',
            workerId: pannaWorker.id,
            assemblyId: assembly.id,
            dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        },
    ];

    for (const t of tasksData) {
        await prisma.task.create({ data: t });
    }
    console.log('    Tasks seeded ✓');

    // ─── Step 8: Seed Events ───
    console.log('\n[7] Seeding Demo Events...');
    await prisma.event.deleteMany({ where: { assemblyId: assembly.id } });

    const eventsData = [
        {
            title: 'बूथ व पोलिंग स्टेशन कार्यकर्ता समन्वय बैठक',
            type: 'Worker_Meeting',
            assemblyId: assembly.id,
            date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
            startTime: '10:00 AM',
            endTime: '01:00 PM',
            location: 'प्राथमिक विद्यालय सीतापुर',
            village: 'सीतापुर',
            expectedAttendance: 45,
            actualAttendance: 0,
            status: 'Scheduled',
            priority: 'High',
            responsibleName: stationUser.name,
            responsibleMobile: stationUser.mobile,
            description: 'बूथ 1, 2, 3 के प्रभारियों व कार्यकर्ताओं के साथ चुनावी रणनीति एवं घर-घर संपर्क की योजना।',
        },
        {
            title: 'सीतापुर व गांधी नगर जनसंपर्क पदयात्रा',
            type: 'Door_To_Door',
            assemblyId: assembly.id,
            date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
            startTime: '04:00 PM',
            endTime: '07:00 PM',
            location: 'सीतापुर मुख्य बाजार',
            village: 'सीतापुर',
            expectedAttendance: 150,
            actualAttendance: 0,
            status: 'Scheduled',
            priority: 'High',
            responsibleName: 'राहुल कुमार वर्मा (प्रत्याशी)',
            description: 'प्रत्याशी की उपस्थिति में भव्य जनसंपर्क पदयात्रा और मतदाताओं से सीधा संवाद।',
        },
        {
            title: 'विशाल जनसभा एवं विकास संवाद',
            type: 'Public_Meeting',
            assemblyId: assembly.id,
            date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            startTime: '03:00 PM',
            endTime: '06:00 PM',
            location: 'गांधी स्मारक इंटर कॉलेज मैदान',
            village: 'पटेल नगर',
            expectedAttendance: 1200,
            actualAttendance: 0,
            status: 'Scheduled',
            priority: 'High',
            responsibleName: 'प्रबंधक (Election Manager Demo)',
            description: 'विधानसभा स्तरीय विशाल जनसभा जिसमें मुख्य वक्ताओं द्वारा संबोधन होगा।',
        },
    ];

    for (const ev of eventsData) {
        await prisma.event.create({ data: ev });
    }
    console.log('    Events seeded ✓');

    // ─── Step 9: Seed Worker JanSampark Entries ───
    console.log('\n[8] Seeding Worker JanSampark Entries...');
    await prisma.workerJanSampark.deleteMany({ where: { assemblyId: assembly.id } });

    const jansamparkData = [
        {
            personName: 'रामेश्वर दयाल जी (वरिष्ठ किसान)',
            mobile: '9876543210',
            village: 'सीतापुर',
            atmosphere: 'Positive',
            description: 'किसानों के साथ चौपाल बैठक, सिंचाई व बिजली व्यवस्था पर चर्चा। पार्टी के पक्ष में पूर्ण समर्थन का आश्वासन मिला।',
            workerId: stationWorker.id,
            assemblyId: assembly.id,
        },
        {
            personName: 'हरिओम गुप्ता (व्यापार मंडल)',
            mobile: '9876543211',
            village: 'गांधी नगर',
            atmosphere: 'Positive',
            description: 'स्थानीय व्यापारियों से मुलाकात, बाजार सुरक्षा व सड़क चौड़ीकरण की मांग। व्यापारी वर्ग सकारात्मक है।',
            workerId: stationWorker.id,
            assemblyId: assembly.id,
        },
        {
            personName: 'विनोद कुमार मौर्य (सामाजिक कार्यकर्ता)',
            mobile: '9876543212',
            village: 'नेहरू नगर',
            atmosphere: 'Neutral',
            description: 'वार्ड में नाली व पेयजल व्यवस्था पर चर्चा। आश्वासन दिया कि समस्याओं का समाधान प्राथमिकता पर कराया जाएगा।',
            workerId: stationWorker.id,
            assemblyId: assembly.id,
        },
        {
            personName: 'श्रीमती सुनीता देवी (अध्यक्ष, महिला समूह)',
            mobile: '9876543213',
            village: 'सीतापुर',
            atmosphere: 'Positive',
            description: 'महिला स्वयं सहायता समूह की 35 महिलाओं से संवाद। शिक्षा व स्वास्थ्य योजनाओं से महिलाएं संतुष्ट हैं।',
            workerId: fieldWorker.id,
            assemblyId: assembly.id,
        },
    ];

    for (const js of jansamparkData) {
        await prisma.workerJanSampark.create({ data: js });
    }
    console.log('    JanSampark seeded ✓');

    // ─── Step 10: Seed Issues ───
    console.log('\n[9] Seeding Issues...');
    await prisma.issue.deleteMany({ where: { assemblyId: assembly.id } });

    const issuesData = [
        {
            title: 'सीतापुर मुख्य मार्ग पर सरकारी हैंडपंप खराब',
            description: 'वार्ड 1 मुख्य मार्ग पर स्थित हैंडपंप पिछले 2 महीने से बंद है, जिससे राहगीरों और दुकानदारों को पेयजल की भारी परेशानी हो रही है।',
            category: 'पेयजल',
            priority: 'High',
            status: 'Open',
            boothNumber: 1,
            village: 'सीतापुर',
            reportedBy: stationUser.name,
            assemblyId: assembly.id,
            daysPending: 12,
        },
        {
            title: 'गांधी नगर में ट्रांसफार्मर ओवरलोड व बार-बार ट्रिपिंग',
            description: '100 KVA का ट्रांसफार्मर ओवरलोड रहता है, जिससे शाम को लो वोल्टेज और बिजली कट की समस्या बनी रहती है।',
            category: 'बिजली',
            priority: 'Critical',
            status: 'In_Progress',
            boothNumber: 2,
            village: 'गांधी नगर',
            reportedBy: boothUser.name,
            assemblyId: assembly.id,
            daysPending: 5,
        },
        {
            title: 'नेहरू नगर प्राथमिक स्कूल के सामने जलभराव',
            description: 'नाली अवरुद्ध होने के कारण बारिश और दैनिक गंदा पानी स्कूल के सामने भर जाता है। त्वरित सफाई की आवश्यकता है।',
            category: 'सड़क व नाली',
            priority: 'Medium',
            status: 'Open',
            boothNumber: 3,
            village: 'नेहरू नगर',
            reportedBy: stationUser.name,
            assemblyId: assembly.id,
            daysPending: 8,
        },
    ];

    for (const iss of issuesData) {
        await prisma.issue.create({ data: iss });
    }
    console.log('    Issues seeded ✓');

    console.log('\n✅ Demo Assembly created successfully!');
    console.log('\n📋 Demo Login Credentials:');
    console.log('   Candidate:        0000000000 / demo123');
    console.log('   Election Manager: 0000000001 / demo123');
    console.log('   Booth Manager:    0000000002 / demo123');
    console.log('   Panna Pramukh:    0000000003 / demo123');
    console.log('   Field Worker:     0000000004 / demo123');
    console.log('   Station Incharge: 0000000005 / demo123');
    console.log(`\n   Assembly ID: ${assembly.id}, Number: 999`);
    console.log(`   Total Voters: ${totalVotersCreated}`);

    await prisma.$disconnect();
}

main().catch(async e => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
});
