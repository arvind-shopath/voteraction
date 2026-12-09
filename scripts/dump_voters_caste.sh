#!/bin/bash
export PGPASSWORD=VoterAction_Secure_PgPass_2026
psql -h localhost -U voteraction_user -d voteraction_db -c 'COPY (SELECT id, caste, "casteCategory", "subCaste", religion, "updatedAt" FROM "Voter" WHERE caste IS NOT NULL) TO STDOUT WITH CSV HEADER;' | gzip -c > /tmp/voters_caste.csv.gz
