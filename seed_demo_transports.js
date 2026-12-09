const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- SEEDING DEMO TRANSPORTS ON VPS ---');
    // Find assemblies
    const assemblies = await prisma.assembly.findMany({ select: { id: true, nameEnglish: true, nameHindi: true } });
    console.log('Assemblies found:', assemblies.map(a => `${a.id}: ${a.nameHindi || a.nameEnglish}`));

    // Find the assembly with booths
    let targetAssemblyId = 32;
    const boothWith32 = await prisma.booth.findFirst({ where: { assemblyId: 32 } });
    if (!boothWith32) {
        const anyBooth = await prisma.booth.findFirst({ select: { assemblyId: true } });
        if (anyBooth) targetAssemblyId = anyBooth.assemblyId;
    }
    console.log('Target assemblyId for transports:', targetAssemblyId);

    // Delete existing to sync cleanly
    await prisma.boothTransport.deleteMany({ where: { assemblyId: targetAssemblyId } });

    // Insert the 3 vehicles
    await prisma.boothTransport.createMany({
        data: [
            {
                assemblyId: targetAssemblyId,
                pollingStationName: 'प्राथमिक विद्यालय सीतापुर',
                boothNumbers: '1, 2, 3',
                boothNumber: 1,
                vehicleType: 'बोलेरो / जीप',
                vehicleNumber: 'UP35 J 9901',
                driverName: 'दिनेश कुमार शर्मा',
                driverMobile: '9876543212',
                capacity: 7,
                status: 'ACTIVE',
                notes: 'दूरस्थ मोहल्लों से मतदाताओं को लाने हेतु'
            },
            {
                assemblyId: targetAssemblyId,
                pollingStationName: 'प्राथमिक विद्यालय सीतापुर',
                boothNumbers: '1, 2, 3',
                boothNumber: 1,
                vehicleType: 'ई-रिक्शा',
                vehicleNumber: 'UP35 ER 1024',
                driverName: 'रमेश चंद्र यादव',
                driverMobile: '9876543211',
                capacity: 5,
                status: 'ACTIVE',
                notes: 'गांव से पोलिंग स्टेशन तक फेरे'
            },
            {
                assemblyId: targetAssemblyId,
                pollingStationName: 'प्राथमिक विद्यालय सीतापुर',
                boothNumbers: '1, 2, 3',
                boothNumber: 1,
                vehicleType: 'ऑटो रिक्शा',
                vehicleNumber: 'UP35 T 2041',
                driverName: 'सुरेश कुमार पाल',
                driverMobile: '9876543210',
                capacity: 4,
                status: 'ACTIVE',
                notes: 'बूथ 1 के वृद्ध व महिला मतदाताओं हेतु'
            }
        ]
    });

    const all = await prisma.boothTransport.findMany({ where: { assemblyId: targetAssemblyId } });
    console.log('Inserted transports on assembly', targetAssemblyId, 'count:', all.length);
    all.forEach(t => console.log(' -', t.vehicleType, t.vehicleNumber, '| Driver:', t.driverName, '| Station:', t.pollingStationName));
}

main().catch(console.error).finally(() => process.exit(0));
