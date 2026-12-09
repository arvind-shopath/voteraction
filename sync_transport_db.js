const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function cleanStationName(rawName, fallbackBoothNum = 1) {
    if (!rawName) return 'पोलिंग स्टेशन #' + fallbackBoothNum;
    let cleaned = rawName.replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
    cleaned = cleaned.replace(/\s*(?:रूम|कक्ष|कमरा|क\.?\s*सं\.?|भाग)\s*(?:नं\.?|संख्या|सं0|न॑)?[\s\-\:\.\d]+$/i, '').trim();
    return cleaned || ('पोलिंग स्टेशन #' + fallbackBoothNum);
}

async function main() {
    try {
        console.log('--- SYNCING BOOTH TRANSPORTS DB ---');
        const transports = await prisma.boothTransport.findMany();
        console.log('Initial transports found:', transports.length);
        const booths = await prisma.booth.findMany({ select: { id: true, number: true, name: true, nameHi: true, assemblyId: true } });
        console.log('Total booths found:', booths.length);
        
        for (const t of transports) {
            if (!t.pollingStationName && t.boothNumber) {
                const b = booths.find(x => x.assemblyId === t.assemblyId && x.number === t.boothNumber);
                if (b) {
                    const stName = cleanStationName(b.nameHi || b.name, b.number);
                    const siblings = booths
                        .filter(x => x.assemblyId === t.assemblyId && cleanStationName(x.nameHi || x.name, x.number) === stName)
                        .map(x => x.number)
                        .sort((a,b)=>a-b);
                    console.log('Updating transport id', t.id, 'with station:', stName, 'booths:', siblings.join(', '));
                    await prisma.boothTransport.update({
                        where: { id: t.id },
                        data: {
                            pollingStationName: stName,
                            boothNumbers: siblings.join(', ')
                        }
                    });
                }
            }
        }
        const finalTransports = await prisma.boothTransport.findMany();
        console.log('Total final transports:', finalTransports.length);
        finalTransports.forEach(t => {
            console.log(`- ID: ${t.id} | Station: ${t.pollingStationName} | Booths: ${t.boothNumbers} | Vehicle: ${t.vehicleType} (${t.vehicleNumber}) | Driver: ${t.driverName}`);
        });
    } catch (err) {
        console.error('ERROR in sync_transport_db:', err);
    }
}

main().finally(() => process.exit(0));
