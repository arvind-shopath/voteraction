export interface VoterSlipData {
    voterName: string;
    serialNo?: number | string | null;
    boothNumber?: number | string | null;
    boothName?: string | null;
    village?: string | null;
    epic?: string | null;
    mobile?: string | null;
    candidateName?: string | null;
    partyName?: string | null;
    symbolName?: string | null;
    candidateVoiceUrl?: string | null;
    assemblyId?: number | null;
    assemblyName?: string | null;
    customTemplate?: string | null;
}

/**
 * Builds standard, clean WhatsApp voter slip and voice note message text.
 */
export function generateWhatsAppVoterSlipText(data: VoterSlipData): string {
    const voterName = data.voterName || 'मतदाता';
    const candidateName = data.candidateName || 'आपके प्रत्याशी';
    const partyName = data.partyName || 'लोकप्रिय पार्टी';
    const symbolName = data.symbolName || 'चुनाव चिन्ह';
    const serialNo = data.serialNo ? String(data.serialNo) : '-';
    const partNo = data.boothNumber ? String(data.boothNumber) : '-';
    const pollingStation = data.boothName || (data.village ? `ग्राम/वार्ड: ${data.village}` : 'मतदान केंद्र');
    
    // Voice Appeal Link
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://voteraction.thefreelance.in';
    const voiceLink = data.assemblyId ? `${baseUrl}/listen/${data.assemblyId}` : (data.candidateVoiceUrl ? `${baseUrl}${data.candidateVoiceUrl}` : '');

    if (data.customTemplate && data.customTemplate.trim().length > 10) {
        return data.customTemplate
            .replace(/\{voter_name\}/g, voterName)
            .replace(/\{candidate_name\}/g, candidateName)
            .replace(/\{party_name\}/g, partyName)
            .replace(/\{symbol_name\}/g, symbolName)
            .replace(/\{serial_no\}/g, serialNo)
            .replace(/\{part_no\}/g, partNo)
            .replace(/\{polling_station_name\}/g, pollingStation)
            .replace(/\{candidate_voice_url\}/g, voiceLink)
            .replace(/\{epic\}/g, data.epic || '-');
    }

    let msg = `🏛️ *विधानसभा चुनाव 2027 - डिजिटल वोटर पर्ची* 🏛️\n\n`;
    msg += `सादर प्रणाम *${voterName}* जी,\n\n`;
    msg += `आपके अपने प्रत्याशी *${candidateName}* (${partyName}${symbolName ? ` - चुनाव चिन्ह: ${symbolName}` : ''}) की ओर से आपके परिवार के लिए विशेष अपील।\n\n`;
    msg += `📋 *आपकी मतदाता पर्ची:*\n`;
    msg += `▪️ मतदाता का नाम: *${voterName}*\n`;
    msg += `▪️ भाग / बूथ संख्या: *#${partNo}*\n`;
    msg += `▪️ बूथ का नाम (मतदान केंद्र): *${pollingStation}*\n`;
    msg += `▪️ क्रम संख्या (Sr No): *${serialNo}*\n`;
    if (data.epic) {
        msg += `▪️ पहचान पत्र (EPIC): *${data.epic}*\n`;
    }
    
    if (voiceLink) {
        msg += `\n🎙️ *प्रत्याशी का विशेष ऑडियो संदेश सुनने के लिए नीचे क्लिक करें:*\n`;
        msg += `🔗 ${voiceLink}\n`;
    }

    msg += `\nकृपया मतदान के दिन अपना बहुमूल्य वोट देकर सफल बनाएं! 🗳️`;
    return msg;
}

/**
 * Generates direct WhatsApp deep-link.
 */
export function getWhatsAppShareUrl(mobile: string | null | undefined, text: string): string {
    const encodedText = encodeURIComponent(text);
    const cleanMobile = mobile ? mobile.replace(/[^0-9]/g, '') : '';
    
    if (cleanMobile.length === 10) {
        return `https://wa.me/91${cleanMobile}?text=${encodedText}`;
    } else if (cleanMobile.length > 10) {
        return `https://wa.me/${cleanMobile}?text=${encodedText}`;
    }
    
    // Direct share intent (opens WhatsApp picker)
    return `https://wa.me/?text=${encodedText}`;
}
