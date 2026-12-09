const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== SEARCHING FOR DATABASE FILES ON VPS ===');
const findDbCmd = 'find /var/www/voteraction -name " *.db*\ -o -name \*.sqlite*\ -o -name \*.bak*\ -o -name \*.sql*\';
try {
 const res = execSync(findDbCmd, { encoding: 'utf-8' });
 console.log(res);
} catch (e) {
 console.error(e);
}
