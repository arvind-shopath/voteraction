const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixUrbanWards() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });
    
    for (let b = 504; b <= 517; b++) {
        const wardNo = b - 503; // 1 to 14
        const wardName = `वार्ड संख्या ${wardNo} (नगर पंचायत भगवंतनगर)`;
        
        await prisma.booth.updateMany({
            where: { assemblyId: asm.id, number: b },
            data: {
                name: wardName,
                nameHi: wardName,
                villageNameHi: wardName
            }
        });

        await prisma.voter.updateMany({
            where: { assemblyId: asm.id, boothNumber: b },
            data: {
                village: wardName,
                villageHi: wardName,
                villageEn: wardName
            }
        });
    }

    console.log("Successfully separated booths 504-517 into distinct Wards 1 to 14!");
}

fixUrbanWards().catch(console.error).finally(() => prisma.$disconnect());
