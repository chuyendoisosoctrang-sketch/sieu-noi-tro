const fs = require('fs');
let content = fs.readFileSync('src/app/helper/page.tsx', 'utf8');

content = content.replaceAll('\\`', '\`');
content = content.replaceAll('\\$', '$');

fs.writeFileSync('src/app/helper/page.tsx', content);
