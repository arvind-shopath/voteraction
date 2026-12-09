const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function update() {
  const features = JSON.stringify(["surveys", "evm_super_admin"]);

  // Update User 96 (Vinay Shukla)
  const user = await prisma.user.update({
    where: { id: 96 },
    data: { enabledFeatures: features }
  });
  console.log('Updated User 96:', user.name, user.enabledFeatures);

  // Update Assembly 30 (डमी विधानसभा) if it exists
  const a30 = await prisma.assembly.findUnique({ where: { id: 30 } });
  if (a30) {
    const updatedA30 = await prisma.assembly.update({
      where: { id: 30 },
      data: { enabledFeatures: features }
    });
    console.log('Updated Assembly 30:', updatedA30.name, updatedA30.enabledFeatures);
  }

  // Update Assembly 26 (मोहनलालगंज) if it exists
  const a26 = await prisma.assembly.findUnique({ where: { id: 26 } });
  if (a26) {
    const updatedA26 = await prisma.assembly.update({
      where: { id: 26 },
      data: { enabledFeatures: features }
    });
    console.log('Updated Assembly 26:', updatedA26.name, updatedA26.enabledFeatures);
  }
}

update().catch(console.error).finally(() => prisma.$disconnect());
