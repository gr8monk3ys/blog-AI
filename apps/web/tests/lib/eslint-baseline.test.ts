import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const script = join(__dirname, '../../../../scripts/eslint-baseline.mjs');

function run(root: string, suppressed: number, ...flags: string[]) {
  writeFileSync(join(root, 'eslint-suppressions.json'), JSON.stringify({ 'a.ts': { complexity: { count: suppressed } } }));
  return execFileSync('node', [script, '--root', root, ...flags], { encoding: 'utf8', stdio: 'pipe' });
}

describe('scripts/eslint-baseline.mjs', () => {
  it('lets suppressed totals fall and refuses a rise', () => {
    const root = mkdtempSync(join(tmpdir(), 'eslint-baseline-'));
    run(root, 3);
    expect(run(root, 3)).toContain('ok');
    expect(() => run(root, 4)).toThrow(/complexity rose from 3 to 4/);
    run(root, 2, '--update');
    expect(JSON.parse(readFileSync(join(root, '.eslint-baseline.json'), 'utf8'))).toEqual({ complexity: 2 });
    expect(() => run(root, 3)).toThrow(/rose from 2 to 3/);
  });
});
