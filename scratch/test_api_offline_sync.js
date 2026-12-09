const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3005,
    path: '/api/offline-sync?chunk=0',
    method: 'GET',
    headers: {
        'Accept': 'application/json'
    }
};

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        console.log('Status code (unauthenticated):', res.statusCode);
        console.log('Response body:', data);
    });
});

req.on('error', (e) => console.error(e));
req.end();
