const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
    const surveys = await p.pollSurvey.findMany({ include: { assembly: true, votes: true } });
    console.log('Surveys in DB:', JSON.stringify(surveys.map(s => ({
        id: s.id,
        assemblyId: s.assemblyId,
        assembly: s.assembly?.name,
        title: s.title,
        question: s.question,
        options: s.options,
        votesCount: s.votes?.length
    })), null, 2));
}
main().finally(() => p.$disconnect());
