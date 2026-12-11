#!/usr/bin/env node
// Ratchet on eslint-suppressions.json: the number of baselined violations per
// rule may only fall. ESLint itself fails on a new violation and on a stale
// suppression; this catches the remaining way to go green without fixing
// anything, which is re-running `eslint --suppress-all`.
//
//   node scripts/eslint-baseline.mjs            check, exit 1 on a rise
//   node scripts/eslint-baseline.mjs --update   record lower totals
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const rootFlag = args.indexOf('--root');
const root = rootFlag === -1 ? '.' : args[rootFlag + 1];
const totalsPath = join(root, '.eslint-baseline.json');
const write = (totals) => writeFileSync(totalsPath, `${JSON.stringify(totals, null, 2)}\n`);

const now = {};
for (const rules of Object.values(JSON.parse(readFileSync(join(root, 'eslint-suppressions.json'), 'utf8')))) {
  for (const [rule, { count }] of Object.entries(rules)) now[rule] = (now[rule] ?? 0) + count;
}
const sorted = Object.fromEntries(Object.entries(now).sort(([a], [b]) => a.localeCompare(b)));

if (!existsSync(totalsPath)) {
  write(sorted);
  console.log('eslint-baseline: wrote the first totals to .eslint-baseline.json', sorted);
  process.exit(0);
}

const base = JSON.parse(readFileSync(totalsPath, 'utf8'));
const rose = Object.entries(sorted).filter(([rule, count]) => count > (base[rule] ?? 0));
for (const [rule, count] of rose) {
  console.error(
    `eslint-baseline: suppressed ${rule} rose from ${base[rule] ?? 0} to ${count}: fix the new violation and restore eslint-suppressions.json; never add to it.`,
  );
}
if (rose.length > 0) process.exit(1);

const fell = Object.keys(base).some((rule) => (sorted[rule] ?? 0) < base[rule]);
if (fell && args.includes('--update')) {
  write(sorted);
  console.log('eslint-baseline: lowered totals', sorted);
} else if (fell) {
  console.log('eslint-baseline: ok; totals fell, run with --update to lock them in');
} else {
  console.log('eslint-baseline: ok', sorted);
}
