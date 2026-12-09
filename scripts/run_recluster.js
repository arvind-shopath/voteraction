const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== STARTING INTELLIGENT FAMILY RECLUSTERING ===');
    
    // Set SQLite pragmas for high speed & lock avoidance
    await prisma.('PRAGMA journal_mode = WAL;');
    await prisma.('PRAGMA busy_timeout = 60000;');
    await prisma.('PRAGMA synchronous = NORMAL;');

    // 0. Ensure Indexes
    console.log('[1/5] Creating index on familyId and boothNumber...');
    await prisma.('CREATE INDEX IF NOT EXISTS " idx_voter_familyId\ ON \Voter\(\familyId\);');
 await prisma.('CREATE INDEX IF NOT EXISTS \idx_voter_booth_house\ ON \Voter\(\assemblyId\, \boothNumber\, \houseNumber\);');

 // 1. Pass 1: Valid Houses
 console.log('[2/5] Updating familyId for voters with valid house numbers...');
 await prisma.(\
 UPDATE \Voter\
 SET \familyId\ = 'FAM_' || \assemblyId\ || '_B' || COALESCE(\boothNumber\, 0) || '_H' || 
 LOWER(REPLACE(REPLACE(REPLACE(COALESCE(\houseNumber\, 'H1'), ' ', ''), '/', '_'), '-', '_')) || '_' ||
 LOWER(REPLACE(COALESCE(\religion\, 'H'), ' ', '')) || '_' ||
 LOWER(REPLACE(COALESCE(\caste\, 'GEN'), ' ', '')) || '_' ||
 LOWER(REPLACE(COALESCE(\surname\, 'S'), ' ', ''))
 WHERE \houseNumber\ IS NOT NULL 
 AND \houseNumber\ != '' 
 AND \houseNumber\ != '0' 
 AND \houseNumber\ != '-' 
 AND \houseNumber\ != 'NA'
 AND \houseNumber\ != 'null';
 \);

 // 2. Pass 2: Missing / Zero Houses
 console.log('[3/5] Updating familyId for voters with 0/empty house numbers (strict relative/caste/religion linkage)...');
 await prisma.(\
 UPDATE \Voter\
 SET \familyId\ = CASE 
 WHEN \relativeName\ IS NOT NULL AND TRIM(\relativeName\) != '' AND TRIM(\relativeName\) != 'NA' AND TRIM(\relativeName\) != '0'
 THEN 'FAM_' || \assemblyId\ || '_B' || COALESCE(\boothNumber\, 0) || '_REL_' || 
 LOWER(REPLACE(COALESCE(\religion\, 'H'), ' ', '')) || '_' ||
 LOWER(REPLACE(COALESCE(\caste\, 'GEN'), ' ', '')) || '_' ||
 LOWER(REPLACE(REPLACE(TRIM(\relativeName\), ' ', ''), '.', ''))
 ELSE 'FAM_' || \assemblyId\ || '_B' || COALESCE(\boothNumber\, 0) || '_INDIV_' || id
 END
 WHERE \houseNumber\ IS NULL 
 OR \houseNumber\ = '' 
 OR \houseNumber\ = '0' 
 OR \houseNumber\ = '-' 
 OR \houseNumber\ = 'NA'
 OR \houseNumber\ = 'null';
 \);

 // 3. Pass 3: Calculate accurate familySize
 console.log('[4/5] Calculating accurate familySize for all voters...');
 await prisma.(\
 UPDATE \Voter\
 SET \familySize\ = (
 SELECT COUNT(*) FROM \Voter\ v2 WHERE v2.\familyId\ = \Voter\.\familyId\
 )
 WHERE \familyId\ IS NOT NULL AND \familyId\ != '';
 \);

 // 4. Pass 4: Head of Family
 console.log('[5/5] Assigning single Head of Family (isHead = 1) per family...');
 await prisma.('UPDATE \Voter\ SET \isHead\ = 0 WHERE \familyId\ IS NOT NULL AND \familyId\ != \x27\x27;');

 await prisma.(\
 UPDATE \Voter\
 SET \isHead\ = 1
 WHERE id IN (
 SELECT MIN(v.id)
 FROM \Voter\ v
 INNER JOIN (
 SELECT \familyId\, MAX(age) as max_age
 FROM \Voter\
 WHERE \familyId\ IS NOT NULL AND \familyId\ != ''
 GROUP BY \familyId\
 ) fmax ON v.\familyId\ = fmax.\familyId\ AND v.age = fmax.max_age
 GROUP BY v.\familyId\
 );
 \);

 const sample = await prisma.voter.findFirst({
 where: { epic: 'AMX0173385' },
 select: { id: true, name: true, relativeName: true, caste: true, houseNumber: true, village: true, boothNumber: true, familyId: true, familySize: true, isHead: true }
 });
 console.log('=== CHECKING RAMESH CHANDRA MISHRA ===', sample);

 if (sample && sample.familyId) {
 const famMembers = await prisma.voter.findMany({
 where: { familyId: sample.familyId },
 select: { id: true, name: true, relativeName: true, caste: true, age: true, isHead: true }
 });
 console.log('=== RAMESH CHANDRA MISHRA NEW FAMILY MEMBERS COUNT ===', famMembers.length);
 console.log(famMembers);
 }

 console.log('=== RECLUSTERING COMPLETE ===');
}

main().catch(console.error).finally(() => prisma.());
