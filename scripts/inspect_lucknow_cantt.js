const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== INSPECTING LUCKNOW CANTT (ID 16, #175) ===');

    // Check voters sample & caste/religion stats
    const voterSample = await prisma.voter.findFirst({
        where: { assemblyId: 16 },
        select: {
            id: true, name: true, relativeName: true, epic: true, age: true, gender: true,
            caste: true, religion: true, village: true, boothNumber: true, area: true
        }
    });
    console.log('\nSample Voter in Lucknow Cantt:\n', voterSample);

    const boothCount = await prisma.booth.count({
        where: { assemblyId: 16 }
    });
    console.log('\nBooths in Lucknow Cantt:', boothCount);

    const casteStats = await prisma.voter.groupBy({
        by: ['caste'],
        where: { assemblyId: 16 },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10
    });
    console.log('\nTop 10 Castes in Lucknow Cantt:\n', casteStats);

    const religionStats = await prisma.voter.groupBy({
        by: ['religion'],
        where: { assemblyId: 16 },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } }
    });
    console.log('\nReligions in Lucknow Cantt:\n', religionStats);

    // Check Demo users and their assigned assembly
    console.log('\n=== ALL DEMO USERS ===');
    const demoUsers = await prisma.user.findMany({
        where: {
            OR: [
                { isDemoUser: true },
                {
                    mobile: {
                        in: [
                            '0000000000', '0000000001', '0000000002', '0000000003',
                            '0000000004', '0000000005', '0000000006', '0000000007',
                            '9999999999', '8888888888', '7777777777', '1234567890'
                        ]
                    }
                }
            ]
        },
        include: {
            assembly: { select: { id: true, name: true, nameHindi: true, number: true } }
        }
    });
    console.log('Demo Users:', JSON.stringify(demoUsers.map(u => ({
        id: u.id,
        mobile: u.mobile,
        name: u.name,
        role: u.role,
        assemblyId: u.assemblyId,
        assemblyName: u.assembly?.nameHindi || u.assembly?.name
    })), null, 2));

    // Check Workers under Lucknow Cantt
    const workersCount = await prisma.worker.count({
        where: { assemblyId: 16 }
    });
    console.log('\nTotal Workers assigned to Lucknow Cantt:', workersCount);

    // Check if there are issues, jansampark, events, surveys in Lucknow Cantt
    const issuesCount = await prisma.issue.count({ where: { assemblyId: 16 } });
    const jansamparkCount = await prisma.jansamparkRoute.count({ where: { assemblyId: 16 } });
    const eventsCount = await prisma.event.count({ where: { assemblyId: 16 } });
    const surveysCount = await prisma.pollSurvey.count({ where: { assemblyId: 16 } });
    const householdsCount = await prisma.household.count({ where: { assemblyId: 16 } });

    console.log('\nModules Data for Lucknow Cantt:');
    console.log({
        issues: issuesCount,
        jansampark: jansamparkCount,
        events: eventsCount,
        surveys: surveysCount,
        households: householdsCount
    });

    // Check same modules for Demo Assembly (id: 32)
    const demoAssembly = await prisma.assembly.findUnique({
        where: { id: 32 },
        include: {
            _count: { select: { voters: true, booths: true, users: true } }
        }
    });
    const demoIssues = await prisma.issue.count({ where: { assemblyId: 32 } });
    const demoJansampark = await prisma.jansamparkRoute.count({ where: { assemblyId: 32 } });
    const demoEvents = await prisma.event.count({ where: { assemblyId: 32 } });
    const demoSurveys = await prisma.pollSurvey.count({ where: { assemblyId: 32 } });
    const demoHouseholds = await prisma.household.count({ where: { assemblyId: 32 } });
    const demoWorkers = await prisma.worker.count({ where: { assemblyId: 32 } });

    console.log('\nDemo Assembly (id: 32) Data:');
    console.log({
        details: demoAssembly,
        issues: demoIssues,
        jansampark: demoJansampark,
        events: demoEvents,
        surveys: demoSurveys,
        households: demoHouseholds,
        workers: demoWorkers
    });
}

main().catch(console.error).finally(() => prisma.$disconnect());
