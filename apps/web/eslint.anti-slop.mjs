// Lint rules for the patterns coding agents over-produce. Existing violations
// are baselined in eslint-suppressions.json, whose totals may only fall
// (scripts/eslint-baseline.mjs); new code must be clean.
const STOPWORDS = new Set(
  'a an the this that these those to of for in on with and or is are be it its we our then now here new all each'.split(
    ' ',
  ),
);
const DIRECTIVE = /^\s*(?:eslint|ts-|@|istanbul|c8|v8|prettier|biome|webpack|#|\/|!)/i;
const MARKER = /^\s*[A-Z]{3,}\b/;

const words = (text) =>
  text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .match(/[a-z]+/g) ?? [];

const sameWord = (a, b) => a === b || `${a}s` === b || `${b}s` === a;

/** True when every meaningful word of the comment already appears in the code line below it. */
export function restates(comment, codeLine) {
  if (DIRECTIVE.test(comment) || MARKER.test(comment)) return false;
  const said = words(comment).filter((word) => !STOPWORDS.has(word));
  if (said.length === 0) return false;
  const code = words(codeLine);
  return said.every((word) => code.some((token) => sameWord(word, token)));
}

const noRestatingComment = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      restates:
        'This comment only repeats the code below it. Delete it, or replace it with the reason the code is this way.',
    },
  },
  create(context) {
    const { sourceCode } = context;
    return {
      Program() {
        for (const comment of sourceCode.getAllComments()) {
          const { start, end } = comment.loc;
          if (start.line !== end.line) continue;
          const before = sourceCode.lines[start.line - 1].slice(0, start.column).trim();
          const previous = (sourceCode.lines[start.line - 2] ?? '').trim();
          // Skip trailing comments and the last line of a multi-line // block.
          if ((before !== '' && before !== '{') || /^(?:\/\/|\*)/.test(previous)) continue;
          const next = sourceCode.lines[end.line] ?? '';
          if (restates(comment.value, next)) context.report({ loc: comment.loc, messageId: 'restates' });
        }
      },
    };
  },
};

const TESTS = ['**/*.{test,spec}.{ts,tsx,js,jsx,mjs}', 'e2e/**', 'tests/**'];

export default [
  {
    files: ['**/*.{ts,tsx,mts,js,jsx,mjs,cjs}'],
    plugins: { 'anti-slop': { rules: { 'no-restating-comment': noRestatingComment } } },
    rules: {
      // Size and branching: split the function or file instead of growing it.
      complexity: ['error', 15],
      'max-depth': ['error', 4],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 100, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],

      // Code that does nothing: delete it.
      'no-useless-catch': 'error',
      'no-useless-return': 'error',
      'no-useless-rename': 'error',
      'no-useless-computed-key': 'error',
      'no-useless-concat': 'error',
      'no-unneeded-ternary': 'error',
      'anti-slop/no-restating-comment': 'error',

      // Fallbacks and handlers that can never run, or that hide a failure.
      'no-empty': 'error',
      'no-constant-binary-expression': 'error',
      'no-useless-assignment': 'error',

      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportAllDeclaration',
          message:
            '`export *` hides what a module exposes. Export the names explicitly, or import from the module that defines them.',
        },
        {
          selector: 'CatchClause > BlockStatement[body.length=1] > ReturnStatement',
          message:
            'This catch swallows the error and returns a fallback. Report the error (log or capture it) before returning, or let it propagate.',
        },
        {
          selector:
            'TSAsExpression[expression.type="TSAsExpression"]:not([typeAnnotation.typeName.name="const"])',
          message:
            'A double cast (`as unknown as T`) bypasses the type checker. Parse or narrow the value, or fix the source type.',
        },
      ],
    },
  },
  {
    // The @typescript-eslint plugin is registered by the config this block is spread into.
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-useless-constructor': 'error',
      '@typescript-eslint/no-useless-empty-export': 'error',

      // `any` and unchecked casts: give the value its real type, or narrow it.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
      ],
    },
  },
  {
    // A describe() block is one long callback by design.
    files: TESTS,
    rules: { 'max-lines-per-function': 'off', 'max-lines': 'off' },
  },
];
