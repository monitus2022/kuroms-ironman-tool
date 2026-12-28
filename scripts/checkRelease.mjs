import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), 'utf8');
const checks = [];

function expectMatch(name, text, pattern) {
  const match = text.match(pattern);
  if (!match) throw new Error(`${name}: expected version marker not found (${pattern})`);
  checks.push({ name, version: match[1] });
}

const pkg = JSON.parse(read('package.json'));
const version = pkg.version;
checks.push({ name: 'package.json', version });
expectMatch('src/App.tsx', read('src/App.tsx'), /const APP_VERSION = '([0-9]+\.[0-9]+\.[0-9]+)';/);
expectMatch('README.md', read('README.md'), /\*\*Current version: `v([0-9]+\.[0-9]+\.[0-9]+)`\*\*/);
expectMatch('docs/requirements.md', read('docs/requirements.md'), /> \*\*Version:\*\* v([0-9]+\.[0-9]+\.[0-9]+)/);
const versioning = read('docs/versioning.md');
expectMatch('docs/versioning.md current', versioning, /Release history for KuroMS Ironman Tool\. Current version: `v([0-9]+\.[0-9]+\.[0-9]+)`\./);
expectMatch('docs/versioning.md newest release', versioning, /^## v([0-9]+\.[0-9]+\.[0-9]+)/m);
expectMatch('src/domain/patchNotes.test.ts', read('src/domain/patchNotes.test.ts'), /expect\(releases\[0\]\.version\)\.toBe\('v([0-9]+\.[0-9]+\.[0-9]+)'\);/);

const mismatches = checks.filter((entry) => entry.version !== version);
if (mismatches.length > 0) {
  console.error(`Release version mismatch (package.json is ${version}):`);
  for (const entry of mismatches) console.error(`- ${entry.name}: ${entry.version}`);
  process.exit(1);
}
console.log(`Release version check passed: v${version}`);
