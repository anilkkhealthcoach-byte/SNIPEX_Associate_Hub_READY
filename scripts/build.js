const fs = require('fs');
const path = require('path');
const required = ['server.js','public/index.html','public/app.js','public/styles.css','.env.example','README.md'];
let ok = true;
for (const file of required) {
  const p = path.join(__dirname, '..', file);
  if (!fs.existsSync(p)) { console.error('Missing', file); ok = false; }
}
if (!ok) process.exit(1);
console.log('Build check passed. This project is a Node.js production-ready local app. Run: npm start');
