import sqlite3
import json
import re

conn = sqlite3.connect("/home/hello/voteraction/prisma/dev.db", timeout=30.0)
conn.execute("PRAGMA query_only = ON;")
c = conn.cursor()

def clean_village_name(v):
    if not v:
        return 'अन्य'
    v = v.strip()
    # Strip leading section numbers like "1- ", "2- ", etc.
    cleaned = re.sub(r'^[0-9०-९]+[-.\s/]+\s*', '', v).strip()
    # OCR normalization: धकमुबारक -> चकमुबारक
    if 'धकमुबारक मोहिउद्दीन' in cleaned:
        cleaned = 'चकमुबारक मोहिउद्दीन उर्फ जंजीरपुर'
    return cleaned if cleaned else v

def test_assembly_village_data(assembly_id):
    # 1. Get assembly info
    asm = c.execute("SELECT id, name, party, candidateName FROM Assembly WHERE id = ?", (assembly_id,)).fetchone()
    asm_party = asm[2] if asm else 'SP'
    candidate_party_code = 'SP'
    if 'BJP' in asm_party or 'भाजपा' in asm_party or 'भारतीय जनता' in asm_party:
        candidate_party_code = 'BJP'
    elif 'BSP' in asm_party or 'बसपा' in asm_party:
        candidate_party_code = 'BSP'
    elif 'INC' in asm_party or 'कांग्रेस' in asm_party:
        candidate_party_code = 'INC'
    
    print(f"\n================ ASSEMBLY {assembly_id}: {asm[1]} (Party: {asm_party} -> {candidate_party_code}) ================")

    # 2. Get booth historical stats
    booth_stats = {}
    for r in c.execute("SELECT number, totalVoters, historicalResults FROM Booth WHERE assemblyId = ? AND historicalResults IS NOT NULL", (assembly_id,)).fetchall():
        b_num, b_total, b_hist = r[0], r[1], r[2]
        try:
            hist = json.loads(b_hist)
            parties = hist.get('parties', [])
            cand_votes = 0
            opp_votes = 0
            for p in parties:
                p_code = p.get('partyCode') or p.get('party') or ''
                p_votes = p.get('votes', 0) or 0
                if p_code == candidate_party_code or candidate_party_code in p.get('partyNameHi', ''):
                    cand_votes += p_votes
                elif p_code in ['BJP', 'SP', 'BSP', 'INC', 'AAP'] and p_code != candidate_party_code:
                    opp_votes += p_votes
            
            electors = hist.get('totalElectors') or b_total or (cand_votes + opp_votes)
            neutral_votes = max(0, electors - cand_votes - opp_votes)
            booth_stats[b_num] = {
                'support': cand_votes,
                'against': opp_votes,
                'neutral': neutral_votes,
                'total': electors
            }
        except Exception as e:
            pass

    # 3. Get village voter counts & explicit voter support status
    village_data = {}
    voters = c.execute("SELECT village, boothNumber, supportStatus FROM Voter WHERE assemblyId = ?", (assembly_id,)).fetchall()
    
    for v_name, b_num, s_status in voters:
        village = clean_village_name(v_name)
        if village not in village_data:
            village_data[village] = {
                'village': village,
                'booths': set(),
                'totalVoters': 0,
                'explicitSupport': 0,
                'explicitAgainst': 0,
                'explicitNeutral': 0,
                'hasExplicit': False
            }
        
        village_data[village]['totalVoters'] += 1
        if b_num:
            village_data[village]['booths'].add(b_num)
        
        if s_status == 'Support':
            village_data[village]['explicitSupport'] += 1
            village_data[village]['hasExplicit'] = True
        elif s_status == 'Against':
            village_data[village]['explicitAgainst'] += 1
            village_data[village]['hasExplicit'] = True
        else:
            village_data[village]['explicitNeutral'] += 1

    # 4. Compute final support stats for each village
    results = []
    for v_name, v_info in village_data.items():
        booth_list = sorted(list(v_info['booths']))
        total_voters = v_info['totalVoters']
        
        if v_info['hasExplicit']:
            pos = v_info['explicitSupport']
            neg = v_info['explicitAgainst']
            neu = v_info['explicitNeutral']
        else:
            # Aggregate from booths
            pos = 0
            neg = 0
            neu = 0
            for b in booth_list:
                if b in booth_stats:
                    pos += booth_stats[b]['support']
                    neg += booth_stats[b]['against']
                    neu += booth_stats[b]['neutral']
            
            # If no booth stats, default all to neutral
            if (pos + neg + neu) == 0:
                neu = total_voters
            else:
                # Scale proportionally to actual voter count in this village if needed
                b_tot = pos + neg + neu
                if b_tot > 0:
                    pos = round((pos / b_tot) * total_voters)
                    neg = round((neg / b_tot) * total_voters)
                    neu = max(0, total_voters - pos - neg)

        tot = pos + neg + neu
        support_pct = round((pos / tot) * 100) if tot > 0 else 0
        results.append({
            'village': v_name,
            'booths': booth_list,
            'totalVoters': total_voters,
            'support': {'positive': pos, 'neutral': neu, 'negative': neg},
            'supportPercent': support_pct
        })

    # Sort alphabetically
    results.sort(key=lambda x: x['village'])
    print(f"Total Villages: {len(results)}")
    print("Sample Top 10 Villages:")
    for r in results[:10]:
        print(f"  • {r['village']}: बूथ {r['booths'][:3]} | कुल: {r['totalVoters']} | पक्ष: {r['support']['positive']}, तटस्थ: {r['support']['neutral']}, विरोध: {r['support']['negative']} | समर्थन: {r['supportPercent']}%")

    # Specific check for Sujanipur and Chakmubarak in Asm 14
    if assembly_id == 14:
        print("\nChecking Specific Target Villages in Asm 14:")
        for r in results:
            if 'सुजनीपुर' in r['village'] or 'चकमुबारक' in r['village']:
                print(f"  ★ {r['village']}: बूथ {r['booths']} | कुल: {r['totalVoters']} | पक्ष: {r['support']['positive']}, तटस्थ: {r['support']['neutral']}, विरोध: {r['support']['negative']} | समर्थन: {r['supportPercent']}%")

test_assembly_village_data(14) # Ghazipur Sadar
test_assembly_village_data(21) # Bhagwantnagar
