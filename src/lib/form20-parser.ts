import * as XLSX from 'xlsx';

export interface CandidateResult {
    candidate: string;
    party: string;
    partyCode: string;
    partyColor: string;
    partyNameHi: string;
    votes: number;
    percent: number;
    rank: number;
}

export interface BoothHistoricalData {
    boothNumber: number;
    boothName?: string;
    totalElectors?: number;
    totalValidVotes: number;
    turnoutPercent: number;
    notaVotes?: number;
    electionName: string;
    parties: CandidateResult[]; // sorted by votes desc: #1, #2, #3, #4...
    winnerParty: string;
    winnerPartyCode: string;
    winnerPartyColor: string;
    winnerCandidate: string;
    marginVotes: number;
    marginPercent: number;
}

function cleanText(str: any): string {
    return String(str || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeParty(partyRaw?: string, candidateName?: string): { code: string; nameHi: string; color: string } {
    const raw = String(partyRaw || '').trim();
    const p = cleanText(partyRaw).toUpperCase();
    const c = cleanText(candidateName).toUpperCase();

    if (
        p.includes('BHARATIYA JANATA') || p.includes('BHARATIYA JANTA') || p.includes('BJP') || 
        p.includes('भाजपा') || p.includes('भारतीय जनता') || 
        c.includes('SANGEETA BALWANT') || c.includes('BRAJESH PATHAK')
    ) {
        return { code: 'BJP', nameHi: 'भाजपा (BJP)', color: '#F97316' }; // Saffron
    }
    if (
        p.includes('SAMAJWADI') || p.includes('SP') || p.includes('सपा') || p.includes('समाजवादी') || 
        c.includes('JAIKISHAN') || c.includes('AKHILESH') || c.includes('RAJU GANDHI') || c.includes('RAVIDAS MEHROTRA')
    ) {
        return { code: 'SP', nameHi: 'सपा (SP)', color: '#DC2626' }; // Red
    }
    if (
        p.includes('BAHUJAN SAMAJ') || p.includes('BAHUJAN') || p.includes('BSP') || p.includes('बसपा') || p.includes('बहुजन') || 
        c.includes('RAJ KUMAR SINGH') || c.includes('ANIL PANDEY') || c.includes('ASHISH SHARMA')
    ) {
        return { code: 'BSP', nameHi: 'बसपा (BSP)', color: '#2563EB' }; // Blue
    }
    if (
        p.includes('INDIAN NATIONAL CONGRESS') || p.includes('CONGRESS') || p.includes('INC') || p.includes('कांग्रेस') || 
        c.includes('LAUTAN') || c.includes('DILPREET SINGH') || c.includes('SADAQAT')
    ) {
        return { code: 'INC', nameHi: 'कांग्रेस (INC)', color: '#059669' }; // Green
    }
    if (
        p.includes('AAM AADMI') || p.includes('AAP') || p.includes('आप') || p.includes('आम आदमी') || 
        c.includes('BIHARI LAL') || c.includes('AJAY KUMAR') || c.includes('KHAWAR')
    ) {
        return { code: 'AAP', nameHi: 'आप (AAP)', color: '#0284C7' }; // Sky Blue
    }
    if (p.includes('RASHTRIYA LOK DAL') || p.includes('RLD') || p.includes('रालोद') || p.includes('राष्ट्रीय लोकदल')) {
        return { code: 'RLD', nameHi: 'रालोद (RLD)', color: '#16A34A' };
    }
    if (p.includes('SUHELDEV') || p.includes('SBSP') || p.includes('सुभासपा') || p.includes('सुहेलदेव')) {
        return { code: 'SBSP', nameHi: 'सुभासपा (SBSP)', color: '#EAB308' };
    }
    if (p.includes('COMMUNIST') || p.includes('CPI') || p.includes('CPM') || p.includes('भाकपा') || p.includes('माकपा') || c.includes('RUDRA DUTT')) {
        return { code: 'CPI', nameHi: 'भाकपा (CPI)', color: '#BE123C' };
    }
    if (p.includes('NISHAD') || p.includes('निषाद')) {
        return { code: 'NISHAD', nameHi: 'निषाद पार्टी', color: '#D97706' };
    }
    if (p.includes('AZAD SAMAJ') || p.includes('ASP') || p.includes('आज़ाद समाज')) {
        return { code: 'ASP', nameHi: 'आज़ाद समाज पार्टी', color: '#4338CA' };
    }
    if (p.includes('MAJLIS') || p.includes('AIMIM') || p.includes('AIMI') || p.includes('मजलिस') || c.includes('SAD ADIL') || c.includes('SALMAN')) {
        return { code: 'AIMIM', nameHi: 'AIMIM', color: '#0D9488' };
    }
    if (p.includes('NOTA') || p.includes('नोटा') || c.includes('NOTA')) {
        return { code: 'NOTA', nameHi: 'नोटा (NOTA)', color: '#94A3B8' };
    }
    if (p.includes('INDEPENDENT') || p.includes('IND') || p.includes('निर्दलीय')) {
        return { code: 'IND', nameHi: 'निर्दलीय (IND)', color: '#64748B' };
    }

    const shortCode = p.length > 0 && p.length <= 8 ? p : 'OTH';
    return { code: shortCode, nameHi: raw || 'अन्य', color: '#6B7280' };
}

export function parseForm20Excel(buffer: Buffer): {
    success: boolean;
    electionName: string;
    assemblyName?: string;
    booths: BoothHistoricalData[];
    error?: string;
} {
    try {
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        if (!sheet) {
            return { success: false, electionName: '', booths: [], error: 'शीर्षक शीट नहीं मिली' };
        }

        const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        if (rawRows.length < 5) {
            return { success: false, electionName: '', booths: [], error: 'एक्सेल में पर्याप्त डेटा पंक्तियाँ नहीं हैं' };
        }

        // 1. Detect Election Title & Assembly Name
        let electionName = 'विधानसभा चुनाव 2022';
        let assemblyName = '';

        for (let r = 0; r < Math.min(rawRows.length, 5); r++) {
            const rowStr = rawRows[r].join(' ');
            if (rowStr.toLowerCase().includes('election') || rowStr.includes('चुनाव') || rowStr.includes('VIDHAN SABHA')) {
                electionName = cleanText(rowStr);
            }
            if (rowStr.includes('Assembly Constituency') || rowStr.includes('Constituency') || rowStr.includes('विधानसभा')) {
                assemblyName = cleanText(rowStr);
            }
        }

        // 2. Identify Subheader Row with "Votes Secured", "Voter Secured", or "Party Affiliation"
        let subheaderRowIdx = -1;
        let boothColIdx = 1;
        let nameColIdx = 2;
        let electorsColIdx = 3;
        let maxMatches = 0;

        for (let r = 0; r < Math.min(rawRows.length, 10); r++) {
            const row = rawRows[r].map(cleanText);
            const matches = row.filter(c => {
                const low = c.toLowerCase();
                return (low.includes('vote') || low.includes('voter')) && 
                    (low.includes('secur') || low.includes('प्राप्त') || low.includes('मत'));
            }).length;
            if (matches > maxMatches) {
                maxMatches = matches;
                subheaderRowIdx = r;
            }
        }

        if (subheaderRowIdx === -1) subheaderRowIdx = 4;
        const candNameRowIdx = subheaderRowIdx - 1;

        // Detect Booth / Name / Electors column positions
        for (let r = 0; r <= subheaderRowIdx; r++) {
            const row = rawRows[r].map(cleanText);
            const bIdx = row.findIndex(c => c === 'No' || c === 'No.' || c === 'Polling Station No.' || c === 'बूथ संख्या' || c === 'Booth No');
            if (bIdx !== -1) boothColIdx = bIdx;
            const nIdx = row.findIndex(c => c === 'Name' || c.toLowerCase() === 'polling station name' || c.includes('मतदान'));
            if (nIdx !== -1) nameColIdx = nIdx;
            const eIdx = row.findIndex(c => c.toLowerCase().includes('elector') || c.includes('मतदाता'));
            if (eIdx !== -1) electorsColIdx = eIdx;
        }

        const maxCols = Math.max(...rawRows.slice(0, 10).map(r => r.length));

        interface CandidateColDef {
            votesColIdx: number;
            partyColIdx: number;
            candidateName: string;
            partyName: string;
        }

        const candidateCols: CandidateColDef[] = [];

        // Scan candidate triplets (S.No, Party Affiliation, Votes Secured)
        for (let c = 0; c < maxCols; c++) {
            const subCell = cleanText(rawRows[subheaderRowIdx]?.[c]).toLowerCase();
            const isVotesSecured = (subCell.includes('vote') || subCell.includes('voter')) && 
                (subCell.includes('secur') || subCell.includes('प्राप्त') || subCell.includes('मत'));

            if (isVotesSecured) {
                let candName = '';

                // Look for candidate name in header rows above (checking c-2, c-1, c)
                for (let r = 0; r < subheaderRowIdx; r++) {
                    const n1 = cleanText(rawRows[r]?.[c - 2]);
                    const n2 = cleanText(rawRows[r]?.[c - 1]);
                    const n3 = cleanText(rawRows[r]?.[c]);
                    const candidateText = n1 || n2 || n3;
                    if (candidateText && isNaN(Number(candidateText))) {
                        const low = candidateText.toLowerCase();
                        if (!low.includes('polling') && !low.includes('turnout') && !low.includes('election') && 
                            !low.includes('constituency') && !low.includes('district') && !low.includes('tendered') && 
                            !low.includes('epic') && !low.includes('s.no') && !low.includes('party affiliation') && 
                            !low.includes('total votes') && !low.includes('voter secured')) {
                            candName = candidateText;
                            break;
                        }
                    }
                }

                // Party Name is at (c - 1) if Party Affiliation column exists
                const partyAffCell = cleanText(rawRows[subheaderRowIdx]?.[c - 1]);
                const isPartyCol = partyAffCell.toLowerCase().includes('party');
                let partyColIdx = isPartyCol ? c - 1 : c;
                let partyName = cleanText(rawRows[subheaderRowIdx + 2]?.[c - 1]) || partyAffCell || candName;
                if (partyName.toLowerCase() === 'party affiliation' || partyName.toLowerCase() === 's.no.') {
                    partyName = candName;
                }

                if (candName.toLowerCase().includes('nota')) {
                    candName = 'NOTA';
                    partyName = 'NOTA';
                    partyColIdx = c;
                }

                candidateCols.push({
                    votesColIdx: c,
                    partyColIdx,
                    candidateName: candName || `प्रत्याशी ${candidateCols.length + 1}`,
                    partyName: partyName || candName
                });
            }
        }

        // Also check for NOTA if not already found
        for (let c = 0; c < maxCols; c++) {
            const h1 = cleanText(rawRows[subheaderRowIdx]?.[c]).toUpperCase();
            const h2 = cleanText(rawRows[candNameRowIdx]?.[c]).toUpperCase();
            if (h1 === 'NOTA' || h2 === 'NOTA') {
                if (!candidateCols.find(col => col.votesColIdx === c || col.candidateName === 'NOTA')) {
                    // Check if next column has the votes
                    const nextCell = cleanText(rawRows[subheaderRowIdx]?.[c + 1]).toLowerCase();
                    const targetVoteCol = (nextCell.includes('vote') || nextCell.includes('secur')) ? c + 1 : c;
                    candidateCols.push({
                        votesColIdx: targetVoteCol,
                        partyColIdx: targetVoteCol,
                        candidateName: 'NOTA',
                        partyName: 'NOTA'
                    });
                }
            }
        }

        // 3. Parse Data Rows
        const parsedBooths: BoothHistoricalData[] = [];
        const startDataRow = subheaderRowIdx + 2; // Data rows start after subheaders and numbering row

        for (let r = startDataRow; r < rawRows.length; r++) {
            const row = rawRows[r];
            if (!row || row.length === 0) continue;

            const boothNoRaw = cleanText(row[boothColIdx]);
            const boothNum = parseInt(boothNoRaw, 10);
            if (isNaN(boothNum) || boothNum <= 0) continue;

            const boothName = cleanText(row[nameColIdx]);
            const totalElectors = parseInt(cleanText(row[electorsColIdx])) || 0;

            const partyResults: CandidateResult[] = [];
            let totalValidVotes = 0;
            let notaVotes = 0;

            for (const cand of candidateCols) {
                const voteVal = parseInt(cleanText(row[cand.votesColIdx])) || 0;
                
                // Read row-specific party name from party column if available
                const rowParty = cleanText(row[cand.partyColIdx]) || cand.partyName;
                const norm = normalizeParty(rowParty || cand.partyName, cand.candidateName);

                if (norm.code === 'NOTA') {
                    notaVotes += voteVal;
                }

                partyResults.push({
                    candidate: cand.candidateName,
                    party: rowParty || cand.partyName,
                    partyCode: norm.code,
                    partyColor: norm.color,
                    partyNameHi: norm.nameHi,
                    votes: voteVal,
                    percent: 0,
                    rank: 0
                });
                totalValidVotes += voteVal;
            }

            // Aggregate multiple candidates for the same party if any (except IND / OTH)
            const partyAggMap = new Map<string, CandidateResult>();
            for (const pr of partyResults) {
                const key = pr.partyCode === 'IND' || pr.partyCode === 'OTH' ? `${pr.partyCode}_${pr.candidate}` : pr.partyCode;
                if (partyAggMap.has(key)) {
                    const existing = partyAggMap.get(key)!;
                    existing.votes += pr.votes;
                } else {
                    partyAggMap.set(key, { ...pr });
                }
            }

            const aggregatedParties = Array.from(partyAggMap.values());
            
            // Sort parties by votes desc (#1, #2, #3, #4...)
            aggregatedParties.sort((a, b) => b.votes - a.votes);

            // Calculate percentage & rank
            aggregatedParties.forEach((p, idx) => {
                p.rank = idx + 1;
                p.percent = totalValidVotes > 0 ? Math.round((p.votes / totalValidVotes) * 1000) / 10 : 0;
            });

            const winner = aggregatedParties[0] || { partyCode: 'OTH', partyColor: '#64748B', candidate: '', votes: 0, percent: 0, partyNameHi: 'अन्य' };
            const runnerUp = aggregatedParties[1] || { votes: 0, percent: 0 };
            const marginVotes = winner.votes - runnerUp.votes;
            const marginPercent = totalValidVotes > 0 ? Math.round(((winner.votes - runnerUp.votes) / totalValidVotes) * 1000) / 10 : 0;
            const turnoutPercent = totalElectors > 0 ? Math.round((totalValidVotes / totalElectors) * 1000) / 10 : 0;

            parsedBooths.push({
                boothNumber: boothNum,
                boothName,
                totalElectors,
                totalValidVotes,
                turnoutPercent,
                notaVotes,
                electionName,
                parties: aggregatedParties,
                winnerParty: winner.partyNameHi,
                winnerPartyCode: winner.partyCode,
                winnerPartyColor: winner.partyColor,
                winnerCandidate: winner.candidate,
                marginVotes,
                marginPercent
            });
        }

        return {
            success: true,
            electionName,
            assemblyName,
            booths: parsedBooths
        };
    } catch (err: any) {
        return {
            success: false,
            electionName: '',
            booths: [],
            error: err?.message || 'एक्सेल पार्स करने में त्रुटि'
        };
    }
}

export function parseForm20PdfText(text: string): {
    success: boolean;
    electionName: string;
    assemblyName?: string;
    booths: BoothHistoricalData[];
    error?: string;
} {
    try {
        const lines = text.split('\n');
        let electionName = 'विधानसभा चुनाव 2025';
        let assemblyName = '';

        for (let i = 0; i < Math.min(lines.length, 30); i++) {
            const line = lines[i];
            if (line.includes('Name of Assembly') || line.includes('Assembly Election') || line.includes('Constituency')) {
                const m = line.match(/\.{3,}(.+)$/);
                if (m) {
                    assemblyName = m[1].trim();
                    electionName = assemblyName;
                }
            }
        }

        const rawBoothRows: { boothNumber: number; tokens: number[] }[] = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const match = line.match(/^(\d{1,4})\s+(\d+[\s\d]+)$/);
            if (!match) continue;

            const bNum = parseInt(match[1], 10);
            if (bNum < 1 || bNum > 1500) continue;

            const tokens = line.split(/\s+/).map(t => parseInt(t, 10));
            if (tokens.some(t => isNaN(t))) continue;

            if (tokens.length >= 8 && tokens[0] === bNum) {
                rawBoothRows.push({ boothNumber: bNum, tokens });
            }
        }

        if (rawBoothRows.length === 0) {
            return {
                success: false,
                electionName: '',
                booths: [],
                error: 'पीडीएफ में कोई मान्य बूथ परिणाम पंक्ति नहीं मिली'
            };
        }

        const counts: { [k: number]: number } = {};
        for (const r of rawBoothRows) {
            counts[r.tokens.length] = (counts[r.tokens.length] || 0) + 1;
        }
        let dominantLen = 0;
        let maxCount = 0;
        for (const [lenStr, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                dominantLen = parseInt(lenStr, 10);
            }
        }

        const validBoothRows = rawBoothRows.filter(r => r.tokens.length === dominantLen);
        const numCandidates = dominantLen - 6;

        const parsedBooths: BoothHistoricalData[] = [];

        for (const row of validBoothRows) {
            const bNum = row.boothNumber;
            const candVotes = row.tokens.slice(1, 1 + numCandidates);
            const totalValidVotes = row.tokens[1 + numCandidates];
            const rejectedVotes = row.tokens[2 + numCandidates];
            const notaVotes = row.tokens[3 + numCandidates];
            const totalVotes = row.tokens[4 + numCandidates];

            const parties: CandidateResult[] = candVotes.map((votes, idx) => {
                const defaultName = `प्रत्याशी #${idx + 1}`;
                const norm = normalizeParty('', defaultName);
                const percent = totalValidVotes > 0 ? parseFloat(((votes / totalValidVotes) * 100).toFixed(2)) : 0;
                return {
                    candidate: defaultName,
                    party: norm.nameHi,
                    partyCode: norm.code,
                    partyColor: norm.color,
                    partyNameHi: norm.nameHi,
                    votes,
                    percent,
                    rank: 0
                };
            });

            parties.sort((a, b) => b.votes - a.votes);
            parties.forEach((p, idx) => { p.rank = idx + 1; });

            const winner = parties[0] || { party: 'OTH', partyCode: 'OTH', partyColor: '#6B7280', candidate: '', partyNameHi: 'अन्य', votes: 0 };
            const runnerUp = parties[1] || { votes: 0 };
            const marginVotes = winner.votes - runnerUp.votes;
            const marginPercent = totalValidVotes > 0 ? parseFloat(((marginVotes / totalValidVotes) * 100).toFixed(2)) : 0;

            parsedBooths.push({
                boothNumber: bNum,
                boothName: `बूथ #${bNum}`,
                totalElectors: totalVotes,
                totalValidVotes,
                turnoutPercent: 100,
                notaVotes,
                electionName,
                parties,
                winnerParty: winner.partyNameHi,
                winnerPartyCode: winner.partyCode,
                winnerPartyColor: winner.partyColor,
                winnerCandidate: winner.candidate,
                marginVotes,
                marginPercent
            });
        }

        return {
            success: true,
            electionName,
            assemblyName,
            booths: parsedBooths
        };
    } catch (err: any) {
        return {
            success: false,
            electionName: '',
            booths: [],
            error: err?.message || 'पीडीएफ पार्स करने में त्रुटि'
        };
    }
}

