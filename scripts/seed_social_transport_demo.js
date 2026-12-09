const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Seeding Social Media & Transport Demo Users ---');
    const hashedPw = await bcrypt.hash('demo123', 10);

    // Get demo assembly
    const assembly = await prisma.assembly.findFirst({
        where: { OR: [{ number: 999 }, { id: 32 }] }
    });

    if (!assembly) {
        console.error('Demo assembly not found!');
        return;
    }

    const firstBooth = await prisma.booth.findFirst({
        where: { assemblyId: assembly.id }
    });

    const usersToCreate = [
        {
            mobile: '0000000006',
            username: 'demo_social',
            name: 'सोशल मीडिया इंचार्ज (Demo)',
            role: 'WORKER',
            workerType: 'SOCIAL_MEDIA_INCHARGE'
        },
        {
            mobile: '0000000007',
            username: 'demo_transport',
            name: 'ट्रांसपोर्ट इंचार्ज (Demo)',
            role: 'WORKER',
            workerType: 'TRANSPORT_INCHARGE'
        }
    ];

    for (const u of usersToCreate) {
        let user = await prisma.user.findFirst({ where: { mobile: u.mobile } });
        if (!user) {
            user = await prisma.user.create({
                data: {
                    mobile: u.mobile,
                    username: u.username,
                    name: u.name,
                    role: u.role,
                    status: 'Active',
                    assemblyId: assembly.id,
                    isDemoUser: true,
                    password: hashedPw,
                    isTrial: false,
                    enabledFeatures: JSON.stringify([
                        'voter_management', 'booth_management', 'worker_management',
                        'dashboard', 'direct_calling', 'households',
                        'jansampark', 'events', 'issues', 'tasks',
                        'social_media', 'whatsapp_slip', 'ai_assistant',
                        'campaign_progress', 'surveys', 'poll_day', 'eci_updates'
                    ])
                }
            });
            console.log(`Created user ${u.mobile} (${u.name})`);
        } else {
            await prisma.user.update({
                where: { id: user.id },
                data: {
                    password: hashedPw,
                    name: u.name,
                    status: 'Active',
                    role: u.role,
                    assemblyId: assembly.id,
                    isDemoUser: true
                }
            });
            console.log(`Updated user ${u.mobile} (${u.name})`);
        }

        // Worker record
        const worker = await prisma.worker.findFirst({ where: { userId: user.id } });
        if (!worker) {
            await prisma.worker.create({
                data: {
                    name: u.name,
                    assemblyId: assembly.id,
                    type: u.workerType,
                    userId: user.id,
                    boothId: firstBooth ? firstBooth.id : null
                }
            });
            console.log(`Created worker record for ${u.mobile} with type ${u.workerType}`);
        } else {
            await prisma.worker.update({
                where: { id: worker.id },
                data: {
                    name: u.name,
                    assemblyId: assembly.id,
                    type: u.workerType
                }
            });
            console.log(`Updated worker record for ${u.mobile} with type ${u.workerType}`);
        }
    }

    console.log('--- Done Seeding Demo Users ---');
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
