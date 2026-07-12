import fs from 'fs';

const pagePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\page.tsx';
const recoveredPath = 'd:\\Project\\sieu-noi-tro\\recovered_deleted_code.tsx';

let pageContent = fs.readFileSync(pagePath, 'utf8');
const recoveredContent = fs.readFileSync(recoveredPath, 'utf8');

const lines = pageContent.split('\n');

// Find the exact injection point.
// We know it's after `const [selectedHelper, setSelectedHelper] = useState<any>(null);`
// which is around line 77.
let injectIndex = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('const [selectedHelper, setSelectedHelper]')) {
    injectIndex = i + 1;
    break;
  }
}

if (injectIndex !== -1) {
  // Inject the recovered content
  // Since lines is an array, we can use splice
  // Let's remove any empty lines directly after injectIndex if they were part of the gap
  // But wait, there is a `  ` empty line. We'll just splice it in.
  
  // Actually, wait, when multi_replace_file_content deleted it, it deleted from `const [activeTab...`
  // so we can just inject `recoveredContent` directly at injectIndex.
  const newContent = [
    ...lines.slice(0, injectIndex),
    recoveredContent,
    ...lines.slice(injectIndex)
  ].join('\n');
  
  fs.writeFileSync(pagePath, newContent, 'utf8');
  console.log("Successfully injected recovered code.");
} else {
  console.log("Could not find injection point.");
}
