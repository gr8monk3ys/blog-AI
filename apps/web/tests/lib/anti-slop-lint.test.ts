import { describe, expect, it } from 'vitest';
import { restates } from '../../eslint.anti-slop.mjs';

describe('anti-slop/no-restating-comment', () => {
  it('flags a comment whose words all appear in the next line', () => {
    expect(restates(' Get the user', 'const user = getUser(id);')).toBe(true);
    expect(restates(' Weeks ', '{data.weeks.map((week) => (')).toBe(true);
  });

  it('keeps a comment that adds a reason, and tool directives', () => {
    expect(restates(' Safari drops the cookie without this', 'res.cookies.set(name, value);')).toBe(false);
    expect(restates(' eslint-disable-next-line no-console', 'console.log(eslint, disable, next, line, no);')).toBe(false);
  });
});
