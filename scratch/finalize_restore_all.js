const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('=== FINALIZING COMPLETE RESTORATION OF ALL DATA ===');
    const defaultPassword = await bcrypt.hash('Voteraction@1010', 10);

    // 1. SuperAdmin Arvind Shukla
    await prisma.user.upsert({
        where: { id: 69 },
        update: {
            name: 'Arvind Shukla',
            mobile: '9723338321',
            username: '9723338321',
            role: 'SUPERADMIN',
            status: 'Active',
            image: '/uploads/1769614187824_12121.png',
            adminUpiId: 'voteraction@slc'
        },
        create: {
            id: 69,
            name: 'Arvind Shukla',
            mobile: '9723338321',
            username: '9723338321',
            password: defaultPassword,
            role: 'SUPERADMIN',
            status: 'Active',
            image: '/uploads/1769614187824_12121.png',
            adminUpiId: 'voteraction@slc'
        }
    });

    // 2. Assembly 14: गाजीपुर सदर (#375) - Candidate: विनय शुक्ला (निर्दलीय, 9930291939)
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

    // Vinay Shukla Candidate User
    const vinayUser = await prisma.user.findFirst({
        where: { OR: [{ mobile: '9930291939' }, { mobile: '9930291930' }, { username: '9930291939' }] }
    });
    if (vinayUser) {
        await prisma.user.update({
            where: { id: vinayUser.id },
            data: {
                name: 'विनय शुक्ला',
                mobile: '9930291939',
                username: '9930291939',
                password: defaultPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: 14
            }
        });
    } else {
        await prisma.user.create({
            data: {
                name: 'विनय शुक्ला',
                mobile: '9930291939',
                username: '9930291939',
                password: defaultPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: 14
            }
        });
    }

    // 3. Assembly 16: लखनऊ कैंट (#175) & Assembly 17: लखनऊ मध्य (#174)
    await prisma.assembly.update({
        where: { id: 16 },
        data: {
            nameHindi: 'लखनऊ कैंट',
            nameEnglish: 'Lucknow Cantt',
            districtHindi: 'लखनऊ',
            districtEnglish: 'Lucknow'
        }
    });

    await prisma.assembly.update({
        where: { id: 17 },
        data: {
            nameHindi: 'लखनऊ मध्य',
            nameEnglish: 'Lucknow Central',
            districtHindi: 'लखनऊ',
            districtEnglish: 'Lucknow'
        }
    });

    // 4. Candidate अखिलेश यादव (User 84)
    await prisma.user.update({
        where: { id: 84 },
        data: {
            name: 'अखिलेश यादव',
            mobile: '9999786786',
            username: '9999786786',
            role: 'CANDIDATE',
            status: 'Active',
            assemblyId: 16
        }
    });

    // 5. Assembly 166: भगवंतनगर (उन्नाव) - Candidate: अरविंद त्रिपाठी 'गुड्डू'
    let asm166 = await prisma.assembly.findFirst({ where: { number: 166 } });
    if (!asm166) {
        asm166 = await prisma.assembly.create({
            data: {
                number: 166,
                name: 'भगवंतनगर',
                nameHindi: 'भगवंतनगर',
                nameEnglish: 'Bhagwantnagar',
                district: 'उन्नाव',
                districtHindi: 'उन्नाव',
                districtEnglish: 'Unnao',
                state: 'Uttar Pradesh',
                candidateName: 'अरविंद त्रिपाठी \'गुड्डू\'',
                candidateImageUrl: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg',
                party: 'भाजपा (BJP)',
                themeColor: '#FF9933'
            }
        });
    }

    // Arvind Tripathi Guddu user
    let candGuddu = await prisma.user.findFirst({ where: { mobile: '9999000000' } });
    if (candGuddu) {
        await prisma.user.update({
            where: { id: candGuddu.id },
            data: {
                name: 'अरविंद त्रिपाठी \'गुड्डू\'',
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm166.id,
                image: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg'
            }
        });
    } else {
        candGuddu = await prisma.user.create({
            data: {
                name: 'अरविंद त्रिपाठी \'गुड्डू\'',
                mobile: '9999000000',
                username: '9999000000',
                password: defaultPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm166.id,
                image: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg'
            }
        });
    }

    // Create 5 workers for Arvind Tripathi Guddu (Bhagwantnagar)
    const gudduWorkers = [
        { mobile: '9999000011', name: 'इलेक्शन मैनेजर (अरविंद त्रिपाठी गुड्डू)', role: 'ELECTION_MANAGER', type: 'ELECTION_MANAGER' },
        { mobile: '9999000022', name: 'बूथ इंचार्ज (बूथ - 1)', role: 'WORKER', type: 'BOOTH_MANAGER' },
        { mobile: '9999000033', name: 'पन्ना प्रमुख (बूथ - 1)', role: 'WORKER', type: 'PANNA_PRAMUKH' },
        { mobile: '9999000044', name: 'ग्राउंड वर्कर (बूथ - 1 गांव)', role: 'WORKER', type: 'FIELD' },
        { mobile: '9999000055', name: 'सोशल मीडिया इंचार्ज', role: 'WORKER', type: 'SOCIAL_MEDIA_INCHARGE' }
    ];

    for (const w of gudduWorkers) {
        let u = await prisma.user.findFirst({ where: { OR: [{ mobile: w.mobile }, { username: w.mobile }] } });
        if (u) {
            u = await prisma.user.update({
                where: { id: u.id },
                data: { name: w.name, role: w.role, status: 'Active', assemblyId: asm166.id, password: defaultPassword }
            });
        } else {
            u = await prisma.user.create({
                data: { name: w.name, mobile: w.mobile, username: w.mobile, role: w.role, status: 'Active', assemblyId: asm166.id, password: defaultPassword }
            });
        }

        let wk = await prisma.worker.findFirst({ where: { OR: [{ userId: u.id }, { mobile: w.mobile }] } });
        if (wk) {
            await prisma.worker.update({
                where: { id: wk.id },
                data: { name: w.name, mobile: w.mobile, type: w.type, assemblyId: asm166.id, userId: u.id }
            });
        } else {
            await prisma.worker.create({
                data: { name: w.name, mobile: w.mobile, type: w.type, assemblyId: asm166.id, performanceScore: 0, userId: u.id }
            });
        }
    }

    // 6. Ensure remaining assemblies exist (Sikta #148, other Lucknow seats)
    const otherSeats = [
        { number: 148, name: 'सिकटा', nameHindi: 'सिकटा', nameEnglish: 'Sikta', district: 'पश्चिमी चंपारण', districtHindi: 'पश्चिमी चंपारण', districtEnglish: 'West Champaran', state: 'Bihar' },
        { number: 168, name: 'मलिहाबाद', nameHindi: 'मलिहाबाद', nameEnglish: 'Malihabad', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 169, name: 'बक्शी का तालाब', nameHindi: 'बक्शी का तालाब', nameEnglish: 'Bakshi Ka Talab', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 170, name: 'सरोजिनी नगर', nameHindi: 'सरोजिनी नगर', nameEnglish: 'Sarojini Nagar', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 171, name: 'लखनऊ पश्चिम', nameHindi: 'लखनऊ पश्चिम', nameEnglish: 'Lucknow West', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 172, name: 'लखनऊ उत्तर', nameHindi: 'लखनऊ उत्तर', nameEnglish: 'Lucknow North', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 173, name: 'लखनऊ पूर्व', nameHindi: 'लखनऊ पूर्व', nameEnglish: 'Lucknow East', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' },
        { number: 176, name: 'मोहनलालगंज', nameHindi: 'मोहनलालगंज', nameEnglish: 'Mohanlalganj', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh' }
    ];

    for (const seat of otherSeats) {
        const exist = await prisma.assembly.findFirst({ where: { number: seat.number } });
        if (!exist) {
            await prisma.assembly.create({
                data: {
                    number: seat.number,
                    name: seat.name,
                    nameHindi: seat.nameHindi,
                    nameEnglish: seat.nameEnglish,
                    district: seat.district,
                    districtHindi: seat.districtHindi,
                    districtEnglish: seat.districtEnglish,
                    state: seat.state,
                    party: 'भाजपा (BJP)',
                    themeColor: '#FF9933'
                }
            });
        }
    }

    const totalVoters = await prisma.voter.count();
    const totalBooths = await prisma.booth.count();
    const totalHouseholds = await prisma.household.count();
    const allAsm = await prisma.assembly.findMany({ orderBy: { number: 'asc' } });

    console.log('\n======================================================');
    console.log('✅ COMPLETE RESTORATION SUCCESSFUL!');
    console.log('Total Voters in Live DB: ' + totalVoters.toLocaleString('en-IN'));
    console.log('Total Booths in Live DB: ' + totalBooths);
    console.log('Total Households in Live DB: ' + totalHouseholds);
    console.log('Total Assemblies: ' + allAsm.length);
    console.log('======================================================');
    allAsm.forEach(a => console.log(' - #' + a.number + ' ' + a.name + ' (' + a.district + ', ' + a.state + ') | Cand: ' + a.candidateName + ' | Party: ' + a.party));

    process.exit(0);
}

main();
