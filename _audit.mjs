import fs from 'fs';
const html = fs.readFileSync('C:/Users/MEHEDI HASAN/Downloads/New folder (8)/mobile-accessories-catalog.html', 'utf8');

// Extract ALL element IDs from the HTML
const idPattern = /id=["']([^"']+)["']/g;
let match;
const htmlIds = new Set();
while ((match = idPattern.exec(html)) !== null) {
  htmlIds.add(match[1]);
}

// Extract ALL $('...') calls from script blocks
const scriptBlocks = [];
html.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (m, js) => { if(js.trim()) scriptBlocks.push(js); });

const dollarCalls = new Map(); // id -> count
const callPattern = /\$\(['"]`?([^'"`]+)`?['"]\)/g;

scriptBlocks.forEach((js, si) => {
  while ((match = callPattern.exec(js)) !== null) {
    const id = match[1];
    // Skip dynamic expressions
    if (id.includes('${')) continue;
    if (id.startsWith('#')) {
      const clean = id.replace('#', '');
      dollarCalls.set(clean, (dollarCalls.get(clean) || 0) + 1);
    } else if (!id.includes('.')) {
      dollarCalls.set(id, (dollarCalls.get(id) || 0) + 1);
    }
  }
});

console.log('=== MISSING IDs (referenced in $() but NOT in HTML) ===');
let missingCount = 0;
for (const [id, count] of dollarCalls) {
  if (!htmlIds.has(id)) {
    console.log(`❌ #${id} — referenced ${count} time(s) but NOT in HTML!`);
    missingCount++;
  }
}
console.log(`\nTotal missing: ${missingCount}`);

console.log('\n=== PRESENT IDs (referenced and found) ===');
let presentCount = 0;
for (const [id, count] of dollarCalls) {
  if (htmlIds.has(id)) {
    presentCount++;
  }
}
console.log(`Total present: ${presentCount}`);
console.log(`Total HTML IDs: ${htmlIds.size}`);
