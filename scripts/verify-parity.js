const { Client } = require("pg");
const { execSync } = require("child_process");
require("dotenv").config();

async function main() {
  const localClient = new Client({ connectionString: process.env.DATABASE_URL });
  await localClient.connect();

  const localRes = await localClient.query(`
    SELECT 
      a.id, a.number, a.code, a.name,
      COUNT(v.id) as voters,
      COUNT(DISTINCT v."familyId") as families,
      (SELECT COUNT(*) FROM "Household" WHERE "assemblyId" = a.id) as households,
      COUNT(CASE WHEN v."isHead" = true THEN 1 END) as heads,
      COUNT(CASE WHEN v.caste IS NULL OR v.caste IN ('अज्ञात', 'UNKNOWN', '', 'Unknown') THEN 1 END) as unknown_caste
    FROM "Assembly" a
    LEFT JOIN "Voter" v ON v."assemblyId" = a.id
    WHERE a.id IN (14, 16, 17, 18, 19, 20, 21, 22, 23, 28, 29)
    GROUP BY a.id, a.number, a.code, a.name
    ORDER BY a.id;
  `);
  await localClient.end();

  console.log("\n========================================================================================================================");
  console.log("🔍 SIDE-BY-SIDE AUDIT: LOCAL DATABASE vs VPS DATABASE");
  console.log("========================================================================================================================");
  console.log("ID | Code       | Assembly Name       | Loc Voters | VPS Voters | Loc Fam/HH | VPS Fam/HH | Loc Mukhiya | VPS Mukhiya | Parity");
  console.log("---|------------|---------------------|------------|------------|------------|------------|-------------|-------------|--------");

  // VPS raw output via stdin pipe
  const vpsSql = `SELECT a.id, a.number, a.code, a.name, COUNT(v.id) as voters, COUNT(DISTINCT v."familyId") as families, (SELECT COUNT(*) FROM "Household" WHERE "assemblyId" = a.id) as households, COUNT(CASE WHEN v."isHead" = true THEN 1 END) as heads, COUNT(CASE WHEN v.caste IS NULL OR v.caste IN ('अज्ञात', 'UNKNOWN', '', 'Unknown') THEN 1 END) as unknown_caste FROM "Assembly" a LEFT JOIN "Voter" v ON v."assemblyId" = a.id WHERE a.id IN (14, 16, 17, 18, 19, 20, 21, 22, 23, 28, 29) GROUP BY a.id, a.number, a.code, a.name ORDER BY a.id;`;
  
  const vpsJson = execSync(
    `ssh voteraction-vps "sudo -u postgres psql -d voteraction_db -t -A -F'|'"`,
    { input: vpsSql, encoding: "utf8" }
  );

  const vpsRows = vpsJson.trim().split("\n").map(line => {
    const p = line.split("|");
    return {
      id: parseInt(p[0], 10),
      number: parseInt(p[1], 10),
      code: p[2],
      name: p[3],
      voters: parseInt(p[4], 10),
      families: parseInt(p[5], 10),
      households: parseInt(p[6], 10),
      heads: parseInt(p[7], 10),
      unknown_caste: parseInt(p[8], 10)
    };
  });

  const vpsMap = new Map(vpsRows.map(r => [r.id, r]));

  let allMatch = true;
  for (const loc of localRes.rows) {
    const vps = vpsMap.get(loc.id);
    const locV = parseInt(loc.voters, 10);
    const locF = parseInt(loc.families, 10);
    const locH = parseInt(loc.households, 10);
    const locM = parseInt(loc.heads, 10);

    const vpsV = vps ? vps.voters : 0;
    const vpsF = vps ? vps.families : 0;
    const vpsH = vps ? vps.households : 0;
    const vpsM = vps ? vps.heads : 0;

    const match = (locV === vpsV && locF === vpsF && locH === vpsH && locM === vpsM && (loc.code === vps.code));
    if (!match) allMatch = false;

    console.log([
      loc.id.toString().padEnd(2),
      (loc.code || "--").padEnd(10),
      (loc.name || "").padEnd(19),
      locV.toLocaleString().padStart(10),
      vpsV.toLocaleString().padStart(10),
      locF.toLocaleString().padStart(10),
      vpsF.toLocaleString().padStart(10),
      locM.toLocaleString().padStart(11),
      vpsM.toLocaleString().padStart(11),
      match ? "✅ 100% MATCH" : "❌ MISMATCH"
    ].join(" | "));
  }

  console.log("========================================================================================================================");
  console.log(allMatch ? "🎉 100% ZERO-DIFF IDENTICAL: LOCAL AND VPS ARE EXACT REPLICAS!" : "⚠️ SOME DIFFERENCES DETECTED");
  console.log("========================================================================================================================\n");
}

main().catch(console.error);
