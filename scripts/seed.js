const fs = require('fs');
const path = require('path');
const db = path.join(__dirname, '..', 'data', 'db.json');
if (fs.existsSync(db)) fs.unlinkSync(db);
console.log('Database reset. Start the server once to auto-seed fresh data.');
