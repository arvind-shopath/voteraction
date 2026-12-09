const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function generateOgImage() {
    const width = 1200;
    const height = 630;

    // Feature items: 2 rows of 4 columns
    const featuresRow1 = [
        { title: 'मतदाता मैनेजमेंट', subtitle: 'वोटर लिस्ट व जाति समीकरण', color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE', icon: 'users' },
        { title: 'बूथ मैनेजमेंट', subtitle: 'बूथ वॉरियर्स व पन्ना प्रमुख', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', icon: 'booth' },
        { title: 'कार्यकर्ता मैनेजमेंट', subtitle: 'टीम ट्रैकिंग व कामकाज', color: '#DC2626', bg: '#FEF2F2', border: '#FECACA', icon: 'flag' },
        { title: 'इवेंट मैनेजमेंट', subtitle: 'सभा, रैली व चुनावी कार्यक्रम', color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE', icon: 'calendar' },
    ];

    const featuresRow2 = [
        { title: 'डमी ईवीएम', subtitle: 'वोटिंग सिमुलेटर व ट्रेनिंग', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', icon: 'evm' },
        { title: 'ऑनलाइन जनमत सर्वे', subtitle: 'लाइव ओपिनियन व रुझान', color: '#4F46E5', bg: '#EEF2FF', border: '#C7D2FE', icon: 'chart' },
        { title: 'जनसंपर्क', subtitle: 'डोर-टू-डोर व फीडबैक', color: '#EA580C', bg: '#FFF7ED', border: '#FED7AA', icon: 'handshake' },
        { title: 'समस्या रिपोर्टिंग', subtitle: 'क्षेत्रीय मुद्दे व समाधान', color: '#0D9488', bg: '#F0FDFA', border: '#99F6E4', icon: 'alert' },
    ];

    function getIconSvg(type, color, cx, cy) {
        if (type === 'users') {
            // Users icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <circle cx="${cx}" cy="${cy - 4}" r="5" fill="${color}"/>
            <path d="M${cx - 9} ${cy + 9}c0-3.5 4-5.5 9-5.5s9 2 9 5.5" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
            `;
        } else if (type === 'booth') {
            // Booth / Building icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <path d="M${cx - 7} ${cy + 7}v-11l7-4 7 4v11H${cx - 7}z" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
            <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy + 7}" stroke="${color}" stroke-width="2.2"/>
            `;
        } else if (type === 'flag') {
            // Flag / Worker icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <path d="M${cx - 6} ${cy + 8}V${cy - 8}m0 1h10l-2.5 4.5 2.5 4.5h-10" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            `;
        } else if (type === 'calendar') {
            // Calendar icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <rect x="${cx - 7}" y="${cy - 6}" width="14" height="13" rx="2" fill="none" stroke="${color}" stroke-width="2"/>
            <line x1="${cx - 4}" y1="${cy - 8}" x2="${cx - 4}" y2="${cy - 5}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
            <line x1="${cx + 4}" y1="${cy - 8}" x2="${cx + 4}" y2="${cy - 5}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
            <line x1="${cx - 7}" y1="${cy - 2}" x2="${cx + 7}" y2="${cy - 2}" stroke="${color}" stroke-width="1.6"/>
            `;
        } else if (type === 'evm') {
            // EVM / Check box
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <rect x="${cx - 7}" y="${cy - 6}" width="14" height="12" rx="2" fill="none" stroke="${color}" stroke-width="2"/>
            <path d="M${cx - 3} ${cy}l2.5 2.5 4.5-4.5" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            `;
        } else if (type === 'chart') {
            // Survey / Chart icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <line x1="${cx - 6}" y1="${cy + 7}" x2="${cx - 6}" y2="${cy - 1}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
            <line x1="${cx}" y1="${cy + 7}" x2="${cx}" y2="${cy - 7}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
            <line x1="${cx + 6}" y1="${cy + 7}" x2="${cx + 6}" y2="${cy + 2}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
            `;
        } else if (type === 'handshake') {
            // Public relation / hands
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <path d="M${cx - 7} ${cy + 2}l4-4 4 4 4-4" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="${cx}" cy="${cy + 5}" r="2" fill="${color}"/>
            `;
        } else {
            // Alert / issue icon
            return `
            <circle cx="${cx}" cy="${cy}" r="16" fill="${color}" opacity="0.12"/>
            <path d="M${cx} ${cy - 7}l7.5 13.5h-15z" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
            <line x1="${cx}" y1="${cy - 1}" x2="${cx}" y2="${cy + 2}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
            <circle cx="${cx}" cy="${cy + 4.5}" r="1" fill="${color}"/>
            `;
        }
    }

    const cardLeft = 60;
    const cardTop = 40;
    const cardWidth = 1080;
    const cardHeight = 550;

    // Feature pills layout
    const pillWidth = 236;
    const pillHeight = 78;
    const pillGap = 16;
    const startX = cardLeft + 36; // 60 + 36 = 96
    const row1Y = 296;
    const row2Y = 398;

    let featureCardsSvg = '';

    featuresRow1.forEach((f, i) => {
        const x = startX + i * (pillWidth + pillGap);
        const y = row1Y;
        const iconSvg = getIconSvg(f.icon, f.color, x + 26, y + 39);

        featureCardsSvg += `
        <!-- Pill ${i} -->
        <g>
          <rect x="${x}" y="${y}" width="${pillWidth}" height="${pillHeight}" rx="14" fill="${f.bg}" stroke="${f.border}" stroke-width="1.6"/>
          ${iconSvg}
          <text x="${x + 52}" y="${y + 35}" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif" font-size="17" font-weight="700" fill="#0F172A">${f.title}</text>
          <text x="${x + 52}" y="${y + 57}" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="500" fill="#64748B">${f.subtitle}</text>
        </g>
        `;
    });

    featuresRow2.forEach((f, i) => {
        const x = startX + i * (pillWidth + pillGap);
        const y = row2Y;
        const iconSvg = getIconSvg(f.icon, f.color, x + 26, y + 39);

        featureCardsSvg += `
        <!-- Pill ${i + 4} -->
        <g>
          <rect x="${x}" y="${y}" width="${pillWidth}" height="${pillHeight}" rx="14" fill="${f.bg}" stroke="${f.border}" stroke-width="1.6"/>
          ${iconSvg}
          <text x="${x + 52}" y="${y + 35}" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif" font-size="17" font-weight="700" fill="#0F172A">${f.title}</text>
          <text x="${x + 52}" y="${y + 57}" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="500" fill="#64748B">${f.subtitle}</text>
        </g>
        `;
    });

    const svgOverlay = Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#090E17"/>
          <stop offset="50%" stop-color="#111827"/>
          <stop offset="100%" stop-color="#1E293B"/>
        </linearGradient>
        <linearGradient id="brandBar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#DC2626"/>
          <stop offset="50%" stop-color="#EA580C"/>
          <stop offset="100%" stop-color="#F59E0B"/>
        </linearGradient>
        <filter id="cardShadow" x="-5%" y="-5%" width="110%" height="115%">
          <feDropShadow dx="0" dy="18" stdDeviation="28" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
        <linearGradient id="badgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FEE2E2"/>
          <stop offset="100%" stop-color="#FFEDD5"/>
        </linearGradient>
      </defs>

      <!-- Background Canvas -->
      <rect width="100%" height="100%" fill="url(#bgGrad)"/>
      <rect x="0" y="0" width="100%" height="8" fill="url(#brandBar)"/>

      <!-- Ambient Glows -->
      <circle cx="1120" cy="90" r="300" fill="#DC2626" opacity="0.14"/>
      <circle cx="90" cy="560" r="260" fill="#EA580C" opacity="0.10"/>

      <!-- Main White Card -->
      <rect x="${cardLeft}" y="${cardTop}" width="${cardWidth}" height="${cardHeight}" rx="22" fill="#FFFFFF" filter="url(#cardShadow)"/>
      <rect x="${cardLeft}" y="${cardTop}" width="${cardWidth}" height="6" rx="3" fill="url(#brandBar)"/>

      <!-- Section Divider -->
      <line x1="${cardLeft + 36}" y1="248" x2="${cardLeft + cardWidth - 36}" y2="248" stroke="#E2E8F0" stroke-width="1.5"/>

      <!-- Feature Section Header Badge -->
      <rect x="${width / 2 - 165}" y="233" width="330" height="30" rx="15" fill="url(#badgeGrad)" stroke="#FCA5A5" stroke-width="1"/>
      <text x="${width / 2}" y="253" text-anchor="middle" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#991B1B">★ सम्पूर्ण विधानसभा चुनाव प्रबंधन प्लेटफ़ॉर्म</text>

      <!-- Feature Cards Grid -->
      ${featureCardsSvg}

      <!-- Bottom Verified Badge / Footer inside card -->
      <text x="${width / 2}" y="${cardTop + cardHeight - 20}" text-anchor="middle" font-family="'Nirmala UI', 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="600" fill="#94A3B8">100% SECURE • CANDIDATE WAR ROOM • PANNA PRAMUKH APP • LIVE DEMO</text>
    </svg>
    `);

    // Scale brand logo to fit cleanly at the top of the card
    const brandLogo = await sharp(path.join(__dirname, '../public/brand-logo.png'))
        .resize({ width: 620 })
        .toBuffer();

    const finalImage = await sharp(svgOverlay)
        .composite([
            {
                input: brandLogo,
                top: 56,
                left: 290
            }
        ])
        .png({ quality: 90, compressionLevel: 8 })
        .toBuffer();

    const outputPath = path.join(__dirname, '../public/og-image.png');
    fs.writeFileSync(outputPath, finalImage);
    console.log(`Updated OG Image generated at ${outputPath}, size: ${finalImage.length} bytes`);
}

generateOgImage().catch(console.error);
