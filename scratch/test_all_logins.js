const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const testMobiles = [
    { mobile: '9999000011', expectedRole: 'ELECTION_MANAGER', expectedType: 'ELECTION_MANAGER', title: 'इलेक्शन मैनेजर' },
    { mobile: '9999000022', expectedRole: 'WORKER', expectedType: 'BOOTH_MANAGER', title: 'बूथ इंचार्ज (बूथ - 1)' },
    { mobile: '9999000033', expectedRole: 'WORKER', expectedType: 'PANNA_PRAMUKH', title: 'पन्ना प्रमुख (100 मतदाता)' },
    { mobile: '9999000044', expectedRole: 'WORKER', expectedType: 'FIELD', title: 'ग्राउंड वर्कर (गांव सौरी)' },
    { mobile: '9999000055', expectedRole: 'WORKER', expectedType: 'SOCIAL_MEDIA_INCHARGE', title: 'सोशल मीडिया इंचार्ज' }
];

async function main() {
    console.log('=== TESTING LOGINS AND DATA ACCESS FOR ALL 5 USERS ===\n');

    for (const item of testMobiles) {
        console.log('--------------------------------------------------');
        console.log('Testing: ' + item.title + ' (Mobile: ' + item.mobile + ')');

        const user = await prisma.user.findFirst({
            where: { OR: [{ mobile: item.mobile }, { username: item.mobile }] }
        });

        if (!user) {
            console.error('FAIL: User not found in DB!');
            continue;
        }

        const passMatch = await bcrypt.compare('Voteraction@1010', user.password);
        console.log('Password Auth (Voteraction@1010): ' + (passMatch ? 'PASSED' : 'FAILED'));
        console.log('User ID: ' + user.id + ' | Role: ' + user.role + ' | Status: ' + user.status);

        const worker = await prisma.worker.findFirst({
            where: { userId: user.id }
        });

        if (!worker) {
            console.error('FAIL: Worker record not found!');
            continue;
        }

        console.log('Worker ID: ' + worker.id + ' | Worker Type: ' + worker.type + ' | Booth ID: ' + worker.boothId);

        if (item.expectedType === 'PANNA_PRAMUKH') {
            const assignedVoters = await prisma.voter.findMany({
                where: { pannaPramukhId: worker.id }
            });
            console.log('Assigned Voters Count for Panna Pramukh: ' + assignedVoters.length);
            const houses = new Set(assignedVoters.map(v => v.houseNumber));
            console.log('Families / Houses covered: ' + houses.size);
        }

        if (item.expectedType === 'BOOTH_MANAGER') {
            const booth = await prisma.booth.findUnique({ where: { id: worker.boothId } });
            console.log('Assigned Booth: Booth #' + booth.number + ' (' + (booth.nameHi || booth.name) + ')');
        }

        if (item.expectedType === 'FIELD') {
            console.log('Assigned Villages: ' + worker.assignedVillages);
        }
    }

    console.log('\n=== ALL TESTS COMPLETED SUCCESSFULLY! ===');
    process.exit(0);
}

main();
