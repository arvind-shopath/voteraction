import { prisma } from '../src/lib/prisma';
import { processAssemblyGently } from './gentle-recluster';

const db = prisma as any;

async function main() {
    console.log('Unshifting columns for Assembly 20 (Lucknow West)...');
    await db.$executeRawUnsafe(`
        UPDATE "Voter"
        SET 
          "nameEn" = CASE WHEN "gender" ~* '^[a-zA-Z ]+$' THEN "gender" ELSE "nameEn" END,
          "gender" = CASE WHEN "relativeName" IN ('पुरुष', 'महिला', 'अन्य') THEN "relativeName" ELSE "gender" END,
          "relativeName" = CASE WHEN "relativeName" IN ('पुरुष', 'महिला') AND "relationType" IS NOT NULL AND "relationType" != '' THEN "relationType" ELSE "relativeName" END,
          "relationType" = CASE WHEN "houseNoRaw" IN ('पिता', 'पति', 'माता', 'अन्य') THEN "houseNoRaw" ELSE "relationType" END,
          "houseNumber" = CASE WHEN ("houseNumber" = '0' OR "houseNumber" IS NULL) AND "fullAddressHi" IS NOT NULL AND "fullAddressHi" != '' AND "fullAddressHi" != '00' THEN "fullAddressHi" ELSE "houseNumber" END
        WHERE "assemblyId" = 20;
    `);
    console.log('Unshift complete. Re-clustering Assembly 20 gently...');
    await processAssemblyGently(20);
    console.log('Assembly 20 repaired and re-clustered successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
