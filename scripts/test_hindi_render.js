const sharp = require('sharp');
const fs = require('fs');

const svg = Buffer.from(`
<svg width="600" height="200" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#ffffff"/>
  <text x="30" y="80" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Mangal', 'Segoe UI', Arial, sans-serif" font-size="32" fill="#1e293b" font-weight="bold">मतदाता मैनेजमेंट</text>
  <text x="30" y="140" font-family="'Nirmala UI', 'Noto Sans Devanagari', 'Mangal', 'Segoe UI', Arial, sans-serif" font-size="28" fill="#DC2626" font-weight="600">डमी ईवीएम व ऑनलाइन जनमत सर्वे</text>
</svg>
`);

sharp(svg).png().toFile('scratch/test_hindi.png')
  .then(r => console.log('success', r))
  .catch(e => console.error('err', e));
