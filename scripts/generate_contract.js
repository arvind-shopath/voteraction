const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const iconB64 = fs.readFileSync(path.join(rootDir, 'public', 'brand-icon.png')).toString('base64');
const logoB64 = fs.readFileSync(path.join(rootDir, 'public', 'brand-logo.png')).toString('base64');

const logoDataUri = `data:image/png;base64,${logoB64}`;
const iconDataUri = `data:image/png;base64,${iconB64}`;

// Generate HTML printable contract
const htmlContent = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>वोटरएक्शन सेवा अनुबंध - VoterAction Service Agreement</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Tiro+Devanagari+Hindi:ital@0;1&family=Inter:wght@400;600;700;800;900&display=swap');

    @page {
      size: A4;
      margin: 8mm 12mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      font-family: 'Inter', 'Tiro Devanagari Hindi', sans-serif;
      color: #0F172A;
      background: #E2E8F0;
      margin: 0;
      padding: 20px 0;
      font-size: 12.2px;
      line-height: 1.45;
    }

    .page {
      background: white;
      width: 210mm;
      min-height: 297mm;
      padding: 12mm 15mm;
      margin: 0 auto 20px auto;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    @media print {
      body {
        background: white;
        padding: 0;
      }
      .page {
        margin: 0;
        box-shadow: none;
        width: 100%;
        min-height: 100vh;
        page-break-after: always;
        padding: 8mm 12mm;
      }
      .no-print {
        display: none !important;
      }
    }

    /* Professional Letterhead Styles (Coloured Print Ready with Generous Breathing Room) */
    .letterhead-header {
      text-align: center;
      padding: 4px 20px 8px 20px;
      margin-bottom: 6px;
      position: relative;
    }

    .letterhead-logo-wrap {
      display: flex;
      justify-content: center;
      align-items: center;
      margin: 0 auto 6px auto;
      padding: 0 20px;
    }

    .letterhead-logo {
      height: 48px;
      width: auto;
      max-width: 260px;
      object-fit: contain;
      display: block;
      margin: 0 auto;
    }

    .letterhead-subtitle {
      font-size: 10.5px;
      font-weight: 800;
      color: #2563EB;
      letter-spacing: 1.8px;
      text-transform: uppercase;
      margin-top: 3px;
      margin-bottom: 5px;
    }

    .letterhead-contact {
      font-size: 10.5px;
      color: #334155;
      line-height: 1.4;
      background: #F8FAFC;
      padding: 5px 16px;
      border-radius: 6px;
      display: inline-block;
      border: 1px solid #CBD5E1;
      margin-top: 2px;
    }

    .letterhead-contact strong {
      color: #0F172A;
    }

    .letterhead-divider {
      height: 3px;
      background: linear-gradient(90deg, #1E3A8A 0%, #2563EB 55%, #C2410C 100%);
      margin: 10px 0 8px 0;
      border-radius: 2px;
    }

    /* Page 2 Header with proper margins & no squishing */
    .letterhead-p2 {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2px 4px 6px 4px;
      margin-bottom: 4px;
    }

    .p2-logo-group {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .p2-logo {
      height: 32px;
      width: auto;
      max-width: 180px;
      object-fit: contain;
      display: block;
    }

    .p2-text-group {
      border-left: 2px solid #CBD5E1;
      padding-left: 14px;
      text-align: left;
    }

    .doc-badge {
      display: inline-block;
      background: #EFF6FF;
      color: #1E40AF;
      border: 1px solid #BFDBFE;
      padding: 2.5px 12px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.3px;
    }

    h2.doc-title {
      font-size: 15px;
      font-weight: 900;
      text-align: center;
      color: #1E3A8A;
      margin: 4px 0 8px 0;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }

    .section-title {
      font-size: 12.8px;
      font-weight: 800;
      color: #1E3A8A;
      background: #F1F5F9;
      padding: 4px 10px;
      border-left: 3.5px solid #2563EB;
      margin: 8px 0 6px 0;
      border-radius: 0 4px 4px 0;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 5px 14px;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 11.5px;
      margin-bottom: 6px;
    }

    .info-item strong {
      color: #334155;
    }

    .highlight-box {
      background: #FEF3C7;
      border: 1.5px solid #F59E0B;
      border-radius: 6px;
      padding: 7px 12px;
      margin: 6px 0 7px 0;
      font-size: 11.5px;
      line-height: 1.45;
    }

    .highlight-box strong {
      color: #92400E;
    }

    ul.features-list {
      margin: 3px 0 5px 0;
      padding-left: 16px;
      font-size: 11.2px;
      line-height: 1.38;
    }

    ul.features-list li {
      margin-bottom: 2.5px;
    }

    .fee-card {
      background: #F8FAFC;
      border: 1.5px solid #CBD5E1;
      border-radius: 8px;
      padding: 12px 16px;
      margin: 8px 0 10px 0;
    }

    .sig-container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1.5px dashed #CBD5E1;
    }

    .sig-box {
      border: 1.5px solid #CBD5E1;
      background: #FAFAFA;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 11.8px;
      line-height: 1.65;
    }

    .sig-line {
      margin-top: 40px;
      border-top: 1.5px solid #475569;
      padding-top: 5px;
      font-weight: 800;
      color: #1E293B;
      text-align: center;
    }

    .footer-note {
      text-align: center;
      font-size: 9.5px;
      color: #64748B;
      border-top: 1px solid #E2E8F0;
      padding-top: 5px;
      margin-top: 6px;
    }

    .print-btn-bar {
      width: 210mm;
      margin: 0 auto 10px auto;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .print-btn {
      background: #1E3A8A;
      color: white;
      border: none;
      padding: 8px 20px;
      border-radius: 6px;
      font-weight: bold;
      font-size: 13px;
      cursor: pointer;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    }
  </style>
</head>
<body>

  <!-- Print Button Bar (Hidden in Print) -->
  <div class="print-btn-bar no-print">
    <button class="print-btn" onclick="window.print()">🖨️ कलर्ड 2-पेज अनुबंध प्रिंट / PDF सेव करें</button>
  </div>

  <!-- ==================== पृष्ठ 1 (PAGE 1 OF 2) ==================== -->
  <div class="page">
    <div>
      <!-- Centered Official Letterhead with Generous Padding -->
      <div class="letterhead-header">
        <div class="letterhead-logo-wrap">
          <img src="${logoDataUri}" alt="VoterAction Logo" class="letterhead-logo">
        </div>
        <div class="letterhead-subtitle">Election Campaign OS &bull; चुनाव अभियान प्रबंधन एवं मतदाता एनालिटिक्स प्लेटफॉर्म</div>
        <div class="letterhead-contact">
          <strong>कार्यालय:</strong> 56, समर विहार, आलमबाग, लखनऊ, 226005 &nbsp;|&nbsp; 
          <strong>ईमेल:</strong> voteraction1010@gmail.com &nbsp;|&nbsp; 
          <strong>मो.:</strong> +91 97233 38321
        </div>
        <div class="letterhead-divider"></div>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin: 4px 0 6px 0;">
        <span class="doc-badge">चुनावी सॉफ्टवेयर एवं डिजिटल प्रबंधन सेवा अनुबंध</span>
        <span style="font-size: 12px; font-weight: 800; color: #1E293B;">दिनांक: ____________________</span>
      </div>

      <h2 class="doc-title">SERVICE AGREEMENT (द्वि-पृष्ठीय मानक प्रारूप)</h2>

      <!-- 1. Parties -->
      <div class="section-title">1. पक्षकारों का विवरण (PARTIES)</div>
      <div class="info-grid">
        <div class="info-item"><strong>प्रथम पक्ष (कंपनी):</strong> वोटरएक्शन (VoterAction)</div>
        <div class="info-item"><strong>कार्यालय पता:</strong> 56, समर विहार, आलमबाग, लखनऊ, 226005</div>
        <div class="info-item"><strong>द्वितीय पक्ष (प्रत्याशी का नाम):</strong> _________________________________</div>
        <div class="info-item"><strong>प्रत्याशी की पार्टी:</strong> _________________________________</div>
        <div class="info-item" style="grid-column: span 2;">
          <strong>प्रत्याशी की विधानसभा (संख्या व नाम):</strong> __________________________________________________
        </div>
        <div class="info-item"><strong>मोबाइल नंबर:</strong> _________________________________</div>
        <div class="info-item"><strong>ईमेल:</strong> _________________________________</div>
      </div>

      <!-- 2. Single Candidate Exclusivity -->
      <div class="section-title">2. विधानसभा क्षेत्र का अनिवार्य अनन्य आवंटन (STRICT SINGLE-CANDIDATE EXCLUSIVITY)</div>
      <div class="highlight-box">
        <strong>⚠️ 100% एकल प्रत्याशी अनन्यता की वैधानिक गारंटी:</strong><br>
        1. <strong>एक विधानसभा = केवल एक प्रत्याशी:</strong> कंपनी वैधानिक एवं स्पष्ट रूप से यह वचन देती है कि उक्त <strong>अनुबंधित विधानसभा क्षेत्र</strong> के संपूर्ण भौगोलिक एवं निर्वाचन दायरे के लिए वोटरएक्शन प्लेटफॉर्म का आवंटन <strong>केवल और केवल द्वितीय पक्ष (प्रत्याशी) को ही विशेष (Exclusive) रूप से किया गया है।</strong><br>
        2. <strong>प्रतिद्वंद्वियों को आवंटन पर पूर्ण प्रतिबंध:</strong> अनुबंध अवधि के दौरान कंपनी संबंधित विधानसभा क्षेत्र के किसी भी अन्य प्रत्याशी (चाहे वह किसी भी राजनीतिक दल का हो अथवा निर्दलीय हो) को यह सॉफ्टवेयर, डैशबोर्ड या सेवा कदापि आवंटित नहीं करेगी।<br>
        3. क्षेत्र में प्रत्याशी को पूर्ण रणनीतिक गोपनीयता व विशिष्ट तकनीकी बढ़त का कानूनी संरक्षण प्राप्त रहेगा।
      </div>

      <!-- 3. Scope of Services -->
      <div class="section-title">3. सेवाओं एवं सॉफ्टवेयर सुविधाओं का दायरा (SCOPE OF SERVICES)</div>
      <ul class="features-list">
        <li><strong>मतदाता सूची व उन्नत खोज (Voter Directory):</strong> संपूर्ण विधानसभा की डिजिटल नामावली, त्वरित खोज, जातिगत समीकरण (Caste Equations), आयु, लिंग, मकान संख्या एवं EPIC फ़िल्टर।</li>
        <li><strong>बूथ व पन्ना प्रमुख प्रबंधन (Booth & Panna Management):</strong> बूथ अध्यक्षों की नियुक्ति, पन्ना प्रमुखों को 50-60 मतदाताओं का भौगोलिक व EPIC Proximity आधार पर ऑटो आवंटन एवं दैनिक प्रोग्रेस।</li>
        <li><strong>100% ऑफलाइन-फर्स्ट मोबाइल सिंक (Offline-First Engine):</strong> बिना इंटरनेट वाले ग्रामीण क्षेत्रों में भी 100% डेटा एक्सेस, वोटर पर्ची व फील्ड प्रोग्रेस; इंटरनेट मिलते ही स्वचालित बैकग्राउंड सिंक।</li>
        <li><strong>परिवार क्लस्टर (Household Mapping):</strong> परिवारवार मैपिंग, मुखिया पहचान एवं संयुक्त परिवार का एकमुश्त चुनावी विश्लेषण।</li>
        <li><strong>डिजिटल मॉक ईवीएम (EVM Simulator):</strong> प्रत्याशी के नाम, फोटो व चुनाव चिन्ह के साथ 16-स्लॉट डिजिटल ईवीएम सिमुलेटर द्वारा मतदाताओं को बटन दबाने का डिजिटल अभ्यास।</li>
        <li><strong>जनसंपर्क व रूट ट्रैकिंग (Jan Sampark & Routes):</strong> गांव-गांव, मजरा-टोला भ्रमण योजना, जनसमस्या पंजीकरण व समाधान स्थिति।</li>
        <li><strong>जनमत सर्वे (Poll Survey Engine):</strong> जमीनी ओपिनियन पोल, पार्टी रुझान व स्विंग वोटर्स (Swing Voters) की पहचान।</li>
        <li><strong>मतदान दिवस वॉर रूम (Poll Day Live War Room):</strong> मतदान के दिन प्रति घंटा वोटिंग प्रतिशत व टर्नआउट ट्रैकिंग।</li>
        <li><strong>ECI चुनाव व्यय प्रबंधन व सोशल सेना:</strong> ECI नियमानुसार दैनिक प्रचार खर्च का व्यवस्थित हिसाब व डिजिटल सोशल मीडिया टास्क।</li>
      </ul>
    </div>

    <div class="footer-note">
      पृष्ठ 1 / 2 — वोटरएक्शन (VoterAction) • 56, समर विहार, आलमबाग, लखनऊ - 226005 • हेल्पलाइन: +91 97233 38321
    </div>
  </div>

  <!-- ==================== पृष्ठ 2 (PAGE 2 OF 2) ==================== -->
  <div class="page">
    <div>
      <!-- Page 2 Header with proper margins & no squishing -->
      <div class="letterhead-p2">
        <div class="p2-logo-group">
          <img src="${logoDataUri}" alt="VoterAction" class="p2-logo">
          <div class="p2-text-group">
            <div style="font-size: 11.5px; font-weight: 800; color: #1E3A8A;">Election Campaign OS</div>
            <div style="font-size: 9.5px; color: #64748B;">56, समर विहार, आलमबाग, लखनऊ, 226005 | +91 97233 38321</div>
          </div>
        </div>
        <div style="text-align: right;">
          <span class="doc-badge" style="font-size: 10px; padding: 2px 10px;">सेवा अनुबंध (पृष्ठ 2/2)</span>
          <div style="font-size: 11px; font-weight: 700; color: #1E293B; margin-top: 2px;">विधानसभा: ____________________</div>
        </div>
      </div>
      <div class="letterhead-divider" style="margin-top: 4px; margin-bottom: 10px;"></div>

      <!-- 4. Commercial Terms (No Installments Table) -->
      <div class="section-title">4. व्यावसायिक शर्तें एवं कुल सेवा शुल्क (COMMERCIAL TERMS & SERVICE FEE)</div>
      <div class="fee-card">
        <div style="font-size: 13px; font-weight: 800; color: #1E3A8A; margin-bottom: 6px;">
          कुल सेवा शुल्क (Total Service Fee): ₹ _____________________ <span style="font-size: 12px; font-weight: normal; color: #475569;">(अक्षरों में: ______________________________________)</span>
        </div>
        <div style="font-size: 11.5px; color: #334155; line-height: 1.55;">
          &bull; <strong>भुगतान का माध्यम:</strong> आधिकारिक भुगतान केवल कंपनी के अधिकृत UPI ID (<code>voteraction@slc</code>) अथवा अधिकृत बैंक खाते में ही मान्य होगा।<br>
          &bull; <strong>सेवा दायरा:</strong> इस सेवा शुल्क में अनुबंधित विधानसभा क्षेत्र हेतु संपूर्ण सॉफ्टवेयर एक्सेस, मतदाता डेटा प्रोसेसिंग, कस्टमाइजेशन एवं चुनाव संपन्न होने तक निरंतर तकनीकी सहायता सम्मिलित है।
        </div>
      </div>

      <!-- 5. Data Ownership & NDA -->
      <div class="section-title">5. 100% डेटा स्वामित्व एवं सख्त गोपनीयता (DATA OWNERSHIP & NDA)</div>
      <div style="font-size: 11.8px; line-height: 1.45; margin-bottom: 8px;">
        1. <strong>प्रत्याशी का स्वामित्व:</strong> प्रत्याशी व उसकी टीम द्वारा दर्ज समस्त रणनीतिक डेटा (जाति रुझान, पन्ना प्रमुख सूची, संपर्क नंबर व फीडबैक) पर <strong>100% केवल प्रत्याशी का अनन्य मालिकाना हक</strong> रहेगा।<br>
        2. <strong>सख्त गोपनीयता:</strong> कंपनी यह कानूनी वचन देती है कि प्रत्याशी का डेटा किसी तीसरे पक्ष, विरोधी दल या मीडिया को कभी साझा नहीं किया जाएगा। यह गैर-प्रकटीकरण दायित्व अनुबंध समाप्ति के बाद भी अनवरत लागू रहेगा।<br>
        3. <strong>क्लाउड सुरक्षा:</strong> संपूर्ण डेटा आधुनिक एन्क्रिप्शन एवं सुरक्षित VPS सर्वर पर पूर्णतः संरक्षित रहेगा।
      </div>

      <!-- 6. Support & Term -->
      <div class="section-title">6. तकनीकी सहयोग, अनुबंध की अवधि एवं क्षेत्राधिकार (TERM & JURISDICTION)</div>
      <div style="font-size: 11.8px; line-height: 1.45; margin-bottom: 10px;">
        1. <strong>तकनीकी सहयोग:</strong> कंपनी 99.5% सर्वर अपटाइम, समयबद्ध बग-फिक्सिंग और चुनाव तक समर्पित तकनीकी सहायता प्रदान करेगी।<br>
        2. <strong>अनुबंध अवधि:</strong> यह अनुबंध निष्पादन तिथि से प्रभावी होकर विधानसभा चुनाव परिणाम घोषित होने तक लागू रहेगा।<br>
        3. <strong>विवाद समाधान:</strong> किसी भी विवाद का निपटारा आपसी सुलह अथवा मध्यस्थता (Arbitration) द्वारा होगा। विधिक क्षेत्राधिकार सक्षम न्यायालय लखनऊ (उत्तर प्रदेश) रहेगा।
      </div>

      <!-- 7. Signatures -->
      <div class="section-title">7. साक्ष्य एवं अधिकृत हस्ताक्षर (SIGNATURES)</div>
      <div style="font-size: 11px; color: #475569; margin-bottom: 4px;">
        उपरोक्त सभी नियमों, शर्तों तथा <strong>एकल प्रत्याशी अनन्य आवंटन (धारा 2)</strong> को स्वीकार कर दोनों पक्षों ने अपने अधिकृत हस्ताक्षर किए:
      </div>

      <div class="sig-container">
        <!-- First Party -->
        <div class="sig-box">
          <strong style="color: #1E3A8A; font-size: 12.5px;">प्रथम पक्ष की ओर से (कंपनी):</strong><br>
          संस्था: <strong>वोटरएक्शन (VoterAction)</strong><br>
          कार्यालय: 56, समर विहार, आलमबाग, लखनऊ, 226005<br>
          हस्ताक्षरकर्ता का नाम: ________________________<br>
          पद: अधिकृत प्रतिनिधि<br>
          दिनांक: _____ / _____ / 202___<br>
          <div class="sig-line">अधिकृत हस्ताक्षर (कंपनी प्रतिनिधि)</div>
        </div>

        <!-- Second Party -->
        <div class="sig-box">
          <strong style="color: #1E3A8A; font-size: 12.5px;">द्वितीय पक्ष की ओर से (प्रत्याशी):</strong><br>
          प्रत्याशी का नाम: ________________________<br>
          प्रत्याशी की पार्टी: ________________________<br>
          विधानसभा: ________________________<br>
          मोबाइल नंबर: ________________________<br>
          दिनांक: _____ / _____ / 202___<br>
          <div class="sig-line">प्रत्याशी के हस्ताक्षर</div>
        </div>
      </div>
    </div>

    <div class="footer-note">
      पृष्ठ 2 / 2 — वोटरएक्शन (VoterAction) • 56, समर विहार, आलमबाग, लखनऊ - 226005 • हेल्पलाइन: +91 97233 38321
    </div>
  </div>

</body>
</html>
`;

fs.writeFileSync(path.join(rootDir, 'docs', 'contract_print.html'), htmlContent, 'utf-8');
console.log('contract_print.html updated with perfect logo spacing!');

// Generate Markdown
const mdContent = `# 🏛️ वोटरएक्शन (VOTERACTION) - चुनावी सॉफ्टवेयर एवं प्रबंधन सेवा अनुबंध
### (ELECTION CAMPAIGN MANAGEMENT & SOFTWARE SERVICE AGREEMENT)

---

<!-- ==================== पृष्ठ 1 (PAGE 1 OF 2) ==================== -->

<div style="text-align: center; padding: 6px 20px 10px 20px; margin-bottom: 10px; border-bottom: 3px solid #1E3A8A;">
  <div style="display: flex; justify-content: center; align-items: center; margin: 0 auto 6px auto;">
    <img src="${logoDataUri}" alt="VoterAction Logo" style="height: 48px; width: auto; max-width: 260px; object-fit: contain;" />
  </div>
  <div style="font-size: 11px; font-weight: 800; color: #2563EB; letter-spacing: 1.8px; text-transform: uppercase; margin-top: 3px; margin-bottom: 5px;">
    Election Campaign OS &bull; चुनाव अभियान प्रबंधन एवं मतदाता एनालिटिक्स प्लेटफॉर्म
  </div>
  <div style="font-size: 10.5px; color: #334155; background: #F8FAFC; padding: 5px 16px; border-radius: 6px; display: inline-block; border: 1px solid #CBD5E1;">
    <strong>कार्यालय:</strong> 56, समर विहार, आलमबाग, लखनऊ, 226005 &nbsp;|&nbsp; 
    <strong>ईमेल:</strong> voteraction1010@gmail.com &nbsp;|&nbsp; 
    <strong>मो.:</strong> +91 97233 38321
  </div>
</div>

<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
  <span style="background: #EFF6FF; color: #1E40AF; padding: 3px 14px; border-radius: 20px; font-size: 11px; font-weight: 800; border: 1px solid #BFDBFE;">
    आधिकारिक सेवा अनुबंध (द्वि-पृष्ठीय मानक प्रारूप)
  </span>
  <span style="font-size: 12px; font-weight: 800; color: #1E293B;">दिनांक: \`[...../...../202...]\`</span>
</div>

### **1. पक्षकारों का विवरण (PARTIES)**

* **प्रथम पक्ष (सेवा प्रदाता):**  
  **वोटरएक्शन (VoterAction)** — डिजिटल चुनाव अभियान प्रबंधन प्लेटफॉर्म  
  **कार्यालय पता:** 56, समर विहार, आलमबाग, लखनऊ, 226005  
  *(जिसे आगे अनुबंध में **"कंपनी"** कहा जाएगा)*

* **द्वितीय पक्ष (ग्राहक / प्रत्याशी):**  
  * **प्रत्याशी का नाम:** \`[प्रत्याशी का पूरा नाम]\`  
  * **प्रत्याशी की पार्टी:** \`[संबद्ध राजनीतिक दल का नाम / निर्दलीय]\`  
  * **प्रत्याशी की विधानसभा:** \`[विधानसभा संख्या एवं नाम, जैसे: 148 - लहरपुर (सीतापुर)]\`  
  * **मोबाइल नंबर:** \`[10-अंकीय मोबाइल नंबर]\`  
  * **ईमेल (यदि उपलब्ध हो):** \`[ईमेल आईडी]\`  
  *(जिसे आगे अनुबंध में **"प्रत्याशी"** कहा जाएगा)*

---

### **2. विधानसभा क्षेत्र का अनिवार्य अनन्य (एक्सक्लूसिव) आवंटन**
> **(STRICT SINGLE-CANDIDATE EXCLUSIVITY GUARANTEE)**

1. **एक विधानसभा = केवल एक प्रत्याशी:** कंपनी यह पूर्ण, स्पष्ट और वैधानिक वचन देती है कि उक्त **अनुबंधित विधानसभा क्षेत्र** के संपूर्ण भौगोलिक एवं प्रशासनिक दायरे के लिए वोटरएक्शन प्लेटफॉर्म का आवंटन **केवल और केवल द्वितीय पक्ष (प्रत्याशी) को ही विशेष (Exclusive) रूप से किया गया है।**
2. **प्रतिद्वंद्वियों को आवंटन पर पूर्ण प्रतिबंध:** अनुबंध की सक्रिय अवधि के दौरान कंपनी संबंधित विधानसभा क्षेत्र के किसी भी अन्य प्रत्याशी (चाहे वह किसी भी दल का हो अथवा निर्दलीय हो) को यह सॉफ्टवेयर, डैशबोर्ड या सेवा कदापि आवंटित नहीं करेगी।
3. **रणनीतिक सुरक्षा:** चुनावी संवेदनशीलता को देखते हुए क्षेत्र में प्रत्याशी को 100% तकनीकी व चुनावी डेटा एक्सक्लूसिविटी का संरक्षण प्राप्त रहेगा।

---

### **3. सेवाओं एवं सॉफ्टवेयर सुविधाओं का दायरा (SCOPE OF SERVICES)**

कंपनी प्रत्याशी को चुनाव अभियान के सफल संचालन हेतु निम्नलिखित तकनीकी सुविधाएं प्रदान करेगी:
* **मतदाता सूची व उन्नत खोज (Voter Directory):** संपूर्ण विधानसभा की डिजिटल नामावली, त्वरित खोज, जातिगत समीकरण (Caste Equations), आयु, लिंग, मकान संख्या एवं EPIC फिल्टर।
* **बूथ व पन्ना प्रमुख प्रबंधन (Booth & Panna Management):** बूथ-वार विभाजन, पन्ना प्रमुखों को 50-60 मतदाताओं का भौगोलिक/EPIC आधार पर ऑटो आवंटन एवं दैनिक ट्रैकिंग।
* **100% ऑफलाइन-फर्स्ट मोबाइल सिंक (Offline-First Engine):** कमजोर या बिना इंटरनेट वाले ग्रामीण क्षेत्रों में भी 100% डेटा एक्सेस, वोटर पर्ची व फील्ड प्रोग्रेस; इंटरनेट मिलते ही ऑटो-सिंक।
* **परिवार क्लस्टर (Household Mapping):** परिवारवार मैपिंग, मुखिया पहचान एवं संयुक्त परिवार विश्लेषण।
* **डिजिटल मॉक ईवीएम (EVM Simulator):** प्रत्याशी के नाम, फोटो व चुनाव चिन्ह के साथ 16-स्लॉट डिजिटल ईवीएम सिमुलेटर द्वारा मतदाताओं को बटन दबाने का डिजिटल अभ्यास।
* **जनसंपर्क व रूट ट्रैकिंग (Jan Sampark & Routes):** गांव/मोहल्ला भ्रमण योजना, जनसमस्या पंजीकरण व निस्तारण।
* **जनमत सर्वे (Poll Survey Engine):** जमीनी सर्वे, पार्टी रुझान व स्विंग वोटर्स (Swing Voters) की पहचान।
* **मतदान दिवस वॉर रूम (Poll Day Live War Room):** मतदान के दिन प्रति घंटा वोटिंग प्रतिशत व टर्नआउट ट्रैकिंग।
* **ECI खर्च प्रबंधन व सोशल सेना:** भारत निर्वाचन आयोग की सीमा अनुसार दैनिक प्रचार खर्च व सोशल मीडिया टास्क।

*(पृष्ठ 1 समाप्त — शेष नियम, व्यावसायिक शर्तें व अधिकृत हस्ताक्षर पृष्ठ 2 पर)*

\\pagebreak

---

<!-- ==================== पृष्ठ 2 (PAGE 2 OF 2) ==================== -->

<div style="border-bottom: 3px solid #1E3A8A; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
  <div style="display: flex; align-items: center; gap: 16px;">
    <img src="${logoDataUri}" alt="VoterAction Logo" style="height: 32px; width: auto; max-width: 180px; object-fit: contain;" />
    <div style="border-left: 2px solid #CBD5E1; padding-left: 14px;">
      <div style="font-size: 11.5px; font-weight: 800; color: #1E3A8A;">Election Campaign OS</div>
      <div style="font-size: 9.5px; color: #64748B;">56, समर विहार, आलमबाग, लखनऊ, 226005 | +91 97233 38321</div>
    </div>
  </div>
  <div style="text-align: right;">
    <span style="font-size: 10.5px; color: #64748B; font-weight: 700;">सेवा अनुबंध (पृष्ठ 2/2)</span>
    <div style="font-size: 11px; color: #1E293B; font-weight: 700;"><strong>विधानसभा:</strong> \`[विधानसभा संख्या व नाम]\`</div>
  </div>
</div>

### **4. व्यावसायिक शर्तें एवं कुल सेवा शुल्क (COMMERCIAL TERMS & SERVICE FEE)**

* **कुल सेवा शुल्क (Total Service Fee):** ₹ \`[...........................]\` (अक्षरों में: \`[..................................................]\`)
* **भुगतान का माध्यम:** आधिकारिक भुगतान केवल कंपनी के अधिकृत UPI ID (\`voteraction@slc\`) अथवा अधिकृत बैंक खाते में ही मान्य होगा।
* **सेवा दायरा:** इस सेवा शुल्क में अनुबंधित विधानसभा क्षेत्र हेतु संपूर्ण सॉफ्टवेयर एक्सेस, मतदाता डेटा प्रोसेसिंग, कस्टमाइजेशन एवं चुनाव परिणाम घोषित होने तक निरंतर तकनीकी सहायता सम्मिलित है।

---

### **5. 100% डेटा स्वामित्व एवं सख्त गोपनीयता (DATA OWNERSHIP & NDA)**

1. **प्रत्याशी का स्वामित्व:** प्रत्याशी एवं उसकी टीम द्वारा सिस्टम में दर्ज किए गए सभी रणनीतिक डेटा (जाति समीकरण, पन्ना प्रमुख सूची, संपर्क नंबर, समर्थन स्थिति) पर **100% केवल प्रत्याशी का अनन्य स्वामित्व** रहेगा।
2. **सख्त गोपनीयता (Non-Disclosure):** कंपनी यह कानूनी वचन देती है कि प्रत्याशी का डेटा किसी तीसरे पक्ष, विरोधी दल या मीडिया को कभी साझा नहीं किया जाएगा। यह गोपनीयता अनुबंध समाप्ति के बाद भी अनवरत लागू रहेगी।
3. **सुरक्षित क्लाउड इंफ्रास्ट्रक्चर:** डेटा को आधुनिक एन्क्रिप्शन एवं सुरक्षित VPS सर्वर पर पूर्णतः संरक्षित रखा जाएगा।

---

### **6. तकनीकी सहयोग एवं अनुबंध की अवधि (SUPPORT & TERM)**

1. **तकनीकी सहयोग:** कंपनी 99.5% सर्वर अपटाइम, डेटा बैकअप, समय पर बग-फिक्सिंग और चुनाव तक समर्पित सहायता देगी।
2. **अवधि (Term):** यह अनुबंध निष्पादन तिथि से प्रभावी होकर संबंधित विधानसभा चुनाव के परिणाम घोषित होने तक मान्य रहेगा।
3. **विवाद समाधान एवं क्षेत्राधिकार:** किसी भी विवाद की स्थिति में समाधान आपसी सुलह अथवा मध्यस्थता (*Arbitration*) द्वारा किया जाएगा, जिसका विधिक क्षेत्राधिकार केवल सक्षम न्यायालय लखनऊ (उत्तर प्रदेश) रहेगा।

---

### **7. साक्ष्य एवं अधिकृत हस्ताक्षर (SIGNATURES)**

उपरोक्त सभी नियमों, शर्तों तथा **एकल प्रत्याशी अनन्य आवंटन (धारा 2)** को भली-भांति समझकर दोनों पक्षों ने बिना किसी दबाव के अपनी स्वतंत्र सहमति से यह अनुबंध निष्पादित किया है:

<br />

| **प्रथम पक्ष की ओर से (कंपनी)** | **द्वितीय पक्ष की ओर से (प्रत्याशी)** |
| :--- | :--- |
| **संस्था:** वोटरएक्शन (VoterAction) | **प्रत्याशी का नाम:** \`[प्रत्याशी का पूरा नाम]\` |
| **कार्यालय:** 56, समर विहार, आलमबाग, लखनऊ, 226005 | **प्रत्याशी की पार्टी:** \`[राजनीतिक दल का नाम / निर्दलीय]\` |
| **हस्ताक्षरकर्ता का नाम:** ........................................................... | **विधानसभा क्षेत्र:** \`[विधानसभा संख्या व नाम]\` |
| **पद:** अधिकृत प्रतिनिधि, वोटरएक्शन | **मोबाइल नंबर:** \`[10-अंकीय मोबाइल नंबर]\` |
| **दिनांक:** ..... / ..... / 202... | **दिनांक:** ..... / ..... / 202... |
| <br /><br />......................................................................<br />**अधिकृत हस्ताक्षर (कंपनी प्रतिनिधि)** | <br /><br />......................................................................<br />**प्रत्याशी के हस्ताक्षर** |

*(अनुबंध पूर्ण — कुल 2 पृष्ठ)*
`;

fs.writeFileSync(path.join(rootDir, 'docs', 'VOTERACTION_SERVICE_CONTRACT_HINDI.md'), mdContent, 'utf-8');
console.log('VOTERACTION_SERVICE_CONTRACT_HINDI.md updated!');

// Regenerate PDF
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFile = path.join(rootDir, 'docs', 'contract_print.html');
const pdfFile = path.join(rootDir, 'docs', 'VOTERACTION_SERVICE_CONTRACT.pdf');
const tempProfileDir = path.join(os.tmpdir(), 'chrome_pdf_headless_' + Date.now());
fs.mkdirSync(tempProfileDir, { recursive: true });

const fileUrl = 'file:///' + htmlFile.replace(/\\/g, '/');

const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-extensions',
    `--user-data-dir=${tempProfileDir}`,
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfFile}`,
    fileUrl
];

spawnSync(chromePath, args, { encoding: 'utf8', timeout: 30000 });
try {
    fs.rmSync(tempProfileDir, { recursive: true, force: true });
} catch (e) {}

if (fs.existsSync(pdfFile)) {
    const stats = fs.statSync(pdfFile);
    console.log('PDF Generated successfully! Size:', stats.size, 'bytes');
}
