const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('=== FIXING ALL CANDIDATES AND CAMPAIGN TEAMS ===\n');
    const defaultPassword = await bcrypt.hash('Voteraction@1010', 10);

    // 1. Find all assemblies
    const asm375 = await prisma.assembly.findFirst({ where: { number: 375 } });
    const asm166 = await prisma.assembly.findFirst({ where: { number: 166 } });
    const asm170 = await prisma.assembly.findFirst({ where: { number: 170 } }); // Sarojini Nagar
    const asm168 = await prisma.assembly.findFirst({ where: { number: 168 } }); // Malihabad

    // ----------------------------------------------------
    // Candidate 1: अहमद अब्बासी (गाजीपुर सदर #375)
    // ----------------------------------------------------
    console.log('Setting Candidate 1: अहमद अब्बासी (गाजीपुर सदर #375)');
    await prisma.assembly.update({
        where: { id: asm375.id },
        data: {
            candidateName: 'अहमद अब्बासी',
            party: 'सपा (SP)',
            themeColor: '#FF0000'
        }
    });

    await prisma.user.update({
        where: { id: 84 },
        data: {
            name: 'अहमद अब्बासी',
            mobile: '9999786786',
            username: '9999786786',
            role: 'CANDIDATE',
            status: 'Active',
            assemblyId: asm375.id
        }
    });

    // Ahmed Abbasi workers -> assembly 375
    const abbasiWorkerMobiles = ['555578786', '7777786786', '666686786', '8888786786'];
    await prisma.user.updateMany({
        where: { mobile: { in: abbasiWorkerMobiles } },
        data: { assemblyId: asm375.id }
    });
    await prisma.worker.updateMany({
        where: { mobile: { in: abbasiWorkerMobiles } },
        data: { assemblyId: asm375.id }
    });

    // ----------------------------------------------------
    // Candidate 2: अरविंद त्रिपाठी 'गुड्डू' (भगवंतनगर #166)
    // ----------------------------------------------------
    console.log('Setting Candidate 2: अरविंद त्रिपाठी \'गुड्डू\' (भगवंतनगर #166)');
    await prisma.assembly.update({
        where: { id: asm166.id },
        data: {
            candidateName: 'अरविंद त्रिपाठी \'गुड्डू\'',
            candidateImageUrl: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg',
            party: 'भाजपा (BJP)',
            themeColor: '#FF9933'
        }
    });

    let candGuddu = await prisma.user.findFirst({
        where: { mobile: '9999000000' }
    });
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

    // Guddu workers -> assembly 166 (Bhagwantnagar)
    const gudduWorkerMobiles = ['9999000011', '9999000022', '9999000033', '9999000044', '9999000055'];
    await prisma.user.updateMany({
        where: { mobile: { in: gudduWorkerMobiles } },
        data: { assemblyId: asm166.id }
    });
    await prisma.worker.updateMany({
        where: { mobile: { in: gudduWorkerMobiles } },
        data: { assemblyId: asm166.id }
    });

    // ----------------------------------------------------
    // Candidate 3: अखिलेश यादव (सरोजिनी नगर #170)
    // ----------------------------------------------------
    console.log('Setting Candidate 3: अखिलेश यादव (सरोजिनी नगर #170)');
    await prisma.assembly.update({
        where: { id: asm170.id },
        data: {
            candidateName: 'अखिलेश यादव',
            candidateImageUrl: '/uploads/1787479851972-5145996-akhilesh.webp',
            party: 'सपा (SP)',
            themeColor: '#FF0000'
        }
    });

    let candAkhilesh = await prisma.user.findFirst({
        where: { OR: [{ mobile: '9876543210' }, { username: '9876543210' }, { name: 'अखिलेश यादव' }] }
    });
    if (candAkhilesh) {
        await prisma.user.update({
            where: { id: candAkhilesh.id },
            data: {
                name: 'अखिलेश यादव',
                mobile: '9876543210',
                username: '9876543210',
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm170.id,
                image: '/uploads/1787479851972-5145996-akhilesh.webp'
            }
        });
    } else {
        await prisma.user.create({
            data: {
                name: 'अखिलेश यादव',
                mobile: '9876543210',
                username: '9876543210',
                password: defaultPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm170.id,
                image: '/uploads/1787479851972-5145996-akhilesh.webp'
            }
        });
    }

    // ----------------------------------------------------
    // Candidate 4: विनय शुक्ला (मलिहाबाद #168)
    // ----------------------------------------------------
    console.log('Setting Candidate 4: विनय शुक्ला (मलिहाबाद #168)');
    await prisma.assembly.update({
        where: { id: asm168.id },
        data: {
            candidateName: 'विनय शुक्ला',
            party: 'भाजपा (BJP)',
            themeColor: '#FF9933'
        }
    });

    let candVinay = await prisma.user.findFirst({
        where: { OR: [{ mobile: '9876500001' }, { username: '9876500001' }, { name: 'विनय शुक्ला' }] }
    });
    if (candVinay) {
        await prisma.user.update({
            where: { id: candVinay.id },
            data: {
                name: 'विनय शुक्ला',
                mobile: '9876500001',
                username: '9876500001',
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm168.id
            }
        });
    } else {
        await prisma.user.create({
            data: {
                name: 'विनय शुक्ला',
                mobile: '9876500001',
                username: '9876500001',
                password: defaultPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: asm168.id
            }
        });
    }

    console.log('\n=== ALL CANDIDATES CONFIGURED! CHECKING DATABASE STATE ===\n');
    const allUsers = await prisma.user.findMany({
        orderBy: { id: 'asc' },
        include: { assembly: true }
    });

    allUsers.forEach(u => {
        const asmStr = u.assembly ? (u.assembly.name + ' #' + u.assembly.number) : 'None';
        console.log('User #' + u.id + ' | ' + u.name + ' (' + u.mobile + ') | Role: ' + u.role + ' | Assembly: ' + asmStr);
    });

    process.exit(0);
}

main();
