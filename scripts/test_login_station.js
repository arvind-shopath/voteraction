const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));

async function run() {
  const host = 'https://voteraction.thefreelance.in';
  
  // 1. Get csrf token
  const csrfRes = await fetch(`${host}/api/auth/csrf`);
  const csrfData = await csrfRes.json();
  const cookies = csrfRes.headers.raw()['set-cookie'] || [];
  const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');
  console.log('CSRF:', csrfData.csrfToken);

  // 2. Sign in with 0000000005
  const body = new URLSearchParams({
    csrfToken: csrfData.csrfToken,
    mobile: '0000000005',
    password: 'demo123',
    redirect: 'false',
    callbackUrl: `${host}/dashboard`,
    json: 'true'
  });

  const loginRes = await fetch(`${host}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': cookieHeader
    },
    body: body.toString()
  });

  console.log('Login Status:', loginRes.status);
  const loginText = await loginRes.text();
  console.log('Login Response Text:', loginText);
  const loginCookies = loginRes.headers.raw()['set-cookie'] || [];
  console.log('Login Set-Cookie:', loginCookies);
  const cookieMap = {};
  for (const c of [...cookies, ...loginCookies]) {
    const [pair] = c.split(';');
    const [k, ...v] = pair.split('=');
    cookieMap[k.trim()] = v.join('=').trim();
  }
  const allCookies = Object.entries(cookieMap).map(([k, v]) => `${k}=${v}`).join('; ');
  console.log('Merged Cookie Header:', allCookies);
  
  // 3. Get session
  const sessionRes = await fetch(`${host}/api/auth/session`, {
    headers: { 'Cookie': allCookies }
  });
  const session = await sessionRes.json();
  console.log('Session User:', JSON.stringify(session, null, 2));

  // 4. Request /dashboard
  const dashRes = await fetch(`${host}/dashboard`, {
    headers: {
      'Cookie': allCookies,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  });
  console.log('Dashboard Status:', dashRes.status);
  const dashHtml = await dashRes.text();
  console.log('Dashboard HTML length:', dashHtml.length);
  if (dashHtml.includes('पेज रिफ्रेश किया जा रहा है')) {
    console.log('⚠️ HIT ERROR BOUNDARY!');
  } else {
    console.log('✓ Did not hit SSR error boundary in HTML');
  }
}

run().catch(console.error);
