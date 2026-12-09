const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const ASSEMBLY_LIST = [
    { number: 166, name: 'भगवंतनगर', nameHindi: 'भगवंतनगर', nameEnglish: 'Bhagwantnagar', district: 'उन्नाव', districtHindi: 'उन्नाव', districtEnglish: 'Unnao', state: 'Uttar Pradesh', candidateName: 'अरविंद त्रिपाठी \'गुड्डू\'', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 148, name: 'सिकटा', nameHindi: 'सिकटा', nameEnglish: 'Sikta', district: 'पश्चिमी चंपारण', districtHindi: 'पश्चिमी चंपारण', districtEnglish: 'West Champaran', state: 'Bihar', candidateName: '', party: 'अन्य', themeColor: '#1E3A8A' },
    { number: 375, name: 'गाजीपुर सदर', nameHindi: 'गाजीपुर सदर', nameEnglish: 'Ghazipur Sadar', district: 'गाजीपुर', districtHindi: 'गाजीपुर', districtEnglish: 'Ghazipur', state: 'Uttar Pradesh', candidateName: 'अहमद अब्बासी', party: 'सपा (SP)', themeColor: '#FF0000' },
    // Lucknow Assemblies
    { number: 168, name: 'मलिहाबाद', nameHindi: 'मलिहाबाद', nameEnglish: 'Malihabad', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 169, name: 'बक्शी का तालाब', nameHindi: 'बक्शी का तालाब', nameEnglish: 'Bakshi Ka Talab', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 170, name: 'सरोजिनी नगर', nameHindi: 'सरोजिनी नगर', nameEnglish: 'Sarojini Nagar', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 171, name: 'लखनऊ पश्चिम', nameHindi: 'लखनऊ पश्चिम', nameEnglish: 'Lucknow West', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'सपा (SP)', themeColor: '#FF0000' },
    { number: 172, name: 'लखनऊ उत्तर', nameHindi: 'लखनऊ उत्तर', nameEnglish: 'Lucknow North', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 173, name: 'लखनऊ पूर्व', nameHindi: 'लखनऊ पूर्व', nameEnglish: 'Lucknow East', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 174, name: 'लखनऊ मध्य', nameHindi: 'लखनऊ मध्य', nameEnglish: 'Lucknow Central', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'सपा (SP)', themeColor: '#FF0000' },
    { number: 175, name: 'लखनऊ कैंट', nameHindi: 'लखनऊ कैंट', nameEnglish: 'Lucknow Cantt', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' },
    { number: 176, name: 'मोहनलालगंज', nameHindi: 'मोहनलालगंज', nameEnglish: 'Mohanlalganj', district: 'लखनऊ', districtHindi: 'लखनऊ', districtEnglish: 'Lucknow', state: 'Uttar Pradesh', candidateName: '', party: 'भाजपा (BJP)', themeColor: '#FF9933' }
];

async function main() {
    console.log('=== RESTORING ALL ASSEMBLIES ===');

    for (const asm of ASSEMBLY_LIST) {
        const existing = await prisma.assembly.findFirst({
            where: { number: asm.number }
        });

        if (existing) {
            console.log('Updating Assembly #' + asm.number + ' (' + asm.name + ') [ID: ' + existing.id + ']');
            await prisma.assembly.update({
                where: { id: existing.id },
                data: {
                    name: asm.name,
                    nameHindi: asm.nameHindi,
                    nameEnglish: asm.nameEnglish,
                    district: asm.district,
                    districtHindi: asm.districtHindi,
                    districtEnglish: asm.districtEnglish,
                    state: asm.state,
                    ...(asm.candidateName ? { candidateName: asm.candidateName } : {}),
                    ...(asm.party ? { party: asm.party } : {}),
                    ...(asm.themeColor ? { themeColor: asm.themeColor } : {})
                }
            });
        } else {
            console.log('Creating Assembly #' + asm.number + ' (' + asm.name + ')');
            await prisma.assembly.create({
                data: {
                    number: asm.number,
                    name: asm.name,
                    nameHindi: asm.nameHindi,
                    nameEnglish: asm.nameEnglish,
                    district: asm.district,
                    districtHindi: asm.districtHindi,
                    districtEnglish: asm.districtEnglish,
                    state: asm.state,
                    candidateName: asm.candidateName || '',
                    party: asm.party || 'भाजपा (BJP)',
                    themeColor: asm.themeColor || '#FF9933',
                    historicalResults: '[]',
                    casteEquation: '[]'
                }
            });
        }
    }

    // Connect Arvind Tripathi Guddu (Candidate) and his 5 workers to Bhagwantnagar (166)
    const bhagwantnagar = await prisma.assembly.findFirst({ where: { number: 166 } });
    if (bhagwantnagar) {
        console.log('\nAssigning Arvind Tripathi Guddu and team to Bhagwantnagar (166) [ID: ' + bhagwantnagar.id + ']');
        
        // Also ensure Booth 1 exists for Bhagwantnagar
        let booth1 = await prisma.booth.findFirst({
            where: { assemblyId: bhagwantnagar.id, number: 1 }
        });
        if (!booth1) {
            booth1 = await prisma.booth.create({
                data: {
                    number: 1,
                    name: 'प्रा०वि० भगवंतनगर (कक्ष - 1)',
                    nameHi: 'प्रा०वि० भगवंतनगर (कक्ष - 1)',
                    nameEn: 'P.S. Bhagwantnagar Room 1',
                    villageNameHi: 'भगवंतनगर',
                    villageNameEn: 'Bhagwantnagar',
                    assemblyId: bhagwantnagar.id
                }
            });
        }

        const mobiles = ['9999000011', '9999000022', '9999000033', '9999000044', '9999000055'];
        await prisma.user.updateMany({
            where: { mobile: { in: mobiles } },
            data: { assemblyId: bhagwantnagar.id }
        });

        await prisma.worker.updateMany({
            where: { mobile: { in: mobiles } },
            data: { assemblyId: bhagwantnagar.id }
        });
    }

    const allNow = await prisma.assembly.findMany({ orderBy: { number: 'asc' } });
    console.log('\n=== ALL ASSEMBLIES IN DB NOW (' + allNow.length + ') ===');
    allNow.forEach(a => console.log(' - #' + a.number + ' ' + a.name + ' (' + a.district + ', ' + a.state + ') | ID: ' + a.id + ' | Cand: ' + a.candidateName));

    process.exit(0);
}

main();
