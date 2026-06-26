/**
 * GSS Portal HTML Linter — custom linting for production readiness
 */
const fs = require('fs');
const path = require('path');

const GSS_DIR = process.argv[2] || 'C:\\Users\\User\\NEW_GSS';
const files = ['GSS.Portal.html', 'GSS.Clientportal.html', 'email_login.html'];

let totalErrors = 0;
let totalWarnings = 0;

function lint(filename) {
  const filepath = path.join(GSS_DIR, filename);
  if (!fs.existsSync(filepath)) {
    console.log(`\n❌ ${filename} — FILE NOT FOUND`);
    return;
  }
  
  const content = fs.readFileSync(filepath, 'utf8');
  const lines = content.split('\n');
  const errors = [];
  const warnings = [];

  // 1. Check DOCTYPE
  if (!content.trimStart().startsWith('<!DOCTYPE html>')) {
    errors.push({ line: 1, msg: 'Missing <!DOCTYPE html>' });
  }

  // 2. Check single </html> closing tag
  const htmlCloses = (content.match(/<\/html>/g) || []).length;
  if (htmlCloses !== 1) {
    errors.push({ line: 1, msg: `Expected 1 </html> tag, found ${htmlCloses}` });
  }

  // 3. Check script in head without defer/async
  const headContent = content.match(/<head>([\s\S]*?)<\/head>/i);
  if (headContent) {
    const headScripts = headContent[1].match(/<script[^>]*>/g) || [];
    headScripts.forEach(s => {
      if (!s.includes('defer') && !s.includes('async') && !s.includes('tailwind')) {
        warnings.push({ line: 0, msg: `Render-blocking script in head: ${s.substring(0, 80)}...` });
      }
    });
  }

  // 4. Check unclosed tags
  const tagPairs = [
    ['<div', '</div>'],
    ['<span', '</span>'],
    ['<table', '</table>'],
    ['<ul', '</ul>'],
    ['<ol', '</ol>'],
    ['<select', '</select>'],
    ['<form', '</form>'],
    ['<nav', '</nav>'],
    ['<main', '</main>'],
    ['<header', '</header>'],
    ['<footer', '</footer>'],
    ['<section', '</section>'],
  ];

  const selfClosing = /<(?:input|img|br|hr|meta|link|area|base|col|embed|source|track|wbr|i\s)/i;
  
  for (const [open, close] of tagPairs) {
    const openCount = (content.match(new RegExp(open + '(?![a-z])', 'gi')) || []).length;
    const closeCount = (content.match(new RegExp(close, 'gi')) || []).length;
    
    // Adjust for self-closing patterns and template literals
    if (Math.abs(openCount - closeCount) > 2) {
      errors.push({ line: 1, msg: `Tag mismatch: ${open} (${openCount}) vs ${close} (${closeCount})` });
    } else if (openCount !== closeCount) {
      warnings.push({ line: 1, msg: `Slight tag mismatch: ${open} (${openCount}) vs ${close} (${closeCount}) — may be template literals` });
    }
  }

  // 5. Check for common JS issues
  // Duplicate function definitions
  const funcDefs = content.match(/function\s+(\w+)\s*\(/g) || [];
  const funcCounts = {};
  funcDefs.forEach(f => {
    const name = f.replace('function ', '').replace('(', '').trim();
    funcCounts[name] = (funcCounts[name] || 0) + 1;
  });
  
  for (const [name, count] of Object.entries(funcCounts)) {
    if (count > 1) {
      errors.push({ line: 1, msg: `Duplicate function definition: ${name} defined ${count} times` });
    }
  }

  // 6. Check for console.log in production
  const consoleLogs = content.match(/console\.(log|debug)\(/g) || [];
  if (consoleLogs.length > 5) {
    warnings.push({ line: 1, msg: `${consoleLogs.length} console.log/debug calls — consider removing for production` });
  }

  // 7. Check for alert() usage
  const alerts = content.match(/alert\(/g) || [];
  if (alerts.length > 0) {
    warnings.push({ line: 1, msg: `${alerts.length} alert() calls — use toast notifications instead` });
  }

  // 8. Check CDN links use HTTPS
  const httpLinks = content.match(/http:\/\/(?!localhost)/gi) || [];
  if (httpLinks.length > 0) {
    errors.push({ line: 1, msg: `${httpLinks.length} non-HTTPS links: ${httpLinks.join(', ')}` });
  }

  // 9. Check inline event handlers (onclick=) vs addEventListener
  const inlineHandlers = content.match(/on\w+="[^"]*"/g) || [];
  if (inlineHandlers.length > 10) {
    warnings.push({ line: 1, msg: `${inlineHandlers.length} inline event handlers — consider addEventListener` });
  }

  // 10. Check meta viewport
  if (!content.includes('viewport')) {
    errors.push({ line: 1, msg: 'Missing viewport meta tag' });
  }

  // 11. Check charset
  if (!content.includes('charset')) {
    errors.push({ line: 1, msg: 'Missing charset declaration' });
  }

  // 12. Check id uniqueness
  const ids = content.match(/id="([^"]+)"/g) || [];
  const idValues = ids.map(id => id.match(/id="([^"]+)"/)[1]);
  const dupIds = idValues.filter((v, i) => idValues.indexOf(v) !== i);
  if (dupIds.length > 0) {
    errors.push({ line: 1, msg: `Duplicate IDs: ${[...new Set(dupIds)].join(', ')}` });
  }

  // Report
  const fileErrors = errors.length;
  const fileWarnings = warnings.length;
  totalErrors += fileErrors;
  totalWarnings += fileWarnings;

  const status = fileErrors === 0 ? '✅' : '❌';
  console.log(`\n${status} ${filename} — ${lines.length} lines, ${Math.round(content.length/1024)}KB`);
  
  errors.forEach(e => console.log(`   ❌ ERROR (line ~${e.line}): ${e.msg}`));
  warnings.forEach(w => console.log(`   ⚠️  WARN: ${w.msg}`));
  
  if (fileErrors === 0 && fileWarnings === 0) {
    console.log('   ✓ No issues found');
  }

  return { errors: fileErrors, warnings: fileWarnings };
}

console.log('═══════════════════════════════════');
console.log('  GSS Portal Production Lint');
console.log('═══════════════════════════════════');

files.forEach(lint);

console.log('\n═══════════════════════════════════');
const finalStatus = totalErrors === 0 ? '✅ PASS' : '❌ FAIL';
console.log(`  ${finalStatus} — ${totalErrors} errors, ${totalWarnings} warnings`);
console.log('═══════════════════════════════════');

process.exit(totalErrors > 0 ? 1 : 0);
