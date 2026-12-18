export default {
  // Code files: delegate to the project's own lint script — never call eslint directly.
  // The lint script runs per workspace, so return a fixed command (ignore the file list).
  '*.{ts,tsx,js,mjs,jsx}': () => 'npm run lint',
  // Non-code files: prettify only — there is nothing to lint.
  '*.{json,css}': 'prettier --write',
};
