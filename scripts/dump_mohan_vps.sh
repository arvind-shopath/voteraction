#!/bin/bash
# Dumps Mohan (assemblyId=31) data from VPS PostgreSQL for local sync
DB="voteraction_db"
USER="voteraction_user"
OUTDIR="/tmp/mohan_dump"
mkdir -p "$OUTDIR"

echo "Dumping Booth..."
psql -U $USER -d $DB -c "\COPY (SELECT * FROM \"Booth\" WHERE \"assemblyId\"=31) TO '$OUTDIR/booths.csv' CSV HEADER"

echo "Dumping Voter..."
psql -U $USER -d $DB -c "\COPY (SELECT * FROM \"Voter\" WHERE \"assemblyId\"=31) TO '$OUTDIR/voters.csv' CSV HEADER"

echo "Dumping Household..."
psql -U $USER -d $DB -c "\COPY (SELECT * FROM \"Household\" WHERE \"assemblyId\"=31) TO '$OUTDIR/households.csv' CSV HEADER"

echo "Dumping ImportJob..."
psql -U $USER -d $DB -c "\COPY (SELECT * FROM \"ImportJob\" WHERE \"assemblyId\"=31) TO '$OUTDIR/importjobs.csv' CSV HEADER"

echo "Dumping Assembly row..."
psql -U $USER -d $DB -c "\COPY (SELECT * FROM \"Assembly\" WHERE id=31) TO '$OUTDIR/assembly.csv' CSV HEADER"

echo ""
echo "Row counts:"
psql -U $USER -d $DB -c "SELECT 'Assembly' as tbl, count(*) FROM \"Assembly\" WHERE id=31 UNION ALL SELECT 'Booth', count(*) FROM \"Booth\" WHERE \"assemblyId\"=31 UNION ALL SELECT 'Voter', count(*) FROM \"Voter\" WHERE \"assemblyId\"=31 UNION ALL SELECT 'Household', count(*) FROM \"Household\" WHERE \"assemblyId\"=31;"

echo "Done. Files in $OUTDIR"
ls -lh "$OUTDIR"
