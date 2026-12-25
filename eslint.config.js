import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // Generated / vendored trees are never ours to lint. `.amplify` is
    // Amplify-generated, `.features-gen` is playwright-bdd output, `ios`/`android`
    // are Capacitor shells, `.claude` holds isolated agent worktrees.
    ignores: [
      'dist',
      'build-server',
      '.amplify-hosting',
      'coverage',
      '.amplify',
      '.features-gen',
      'playwright-report',
      'test-results',
      'ios',
      'android',
      '.claude',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Strict quality requirements: no `any`, ever — and no written `unknown`.
      // Model the shape (a typed guard or schema) instead of erasing it.
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSUnknownKeyword',
          message: 'Model the shape (zod schema or typed guard) instead of unknown.',
        },
      ],
      // Allow intentionally-unused args/vars prefixed with `_` (e.g. a
      // playwright-bdd step whose {string} placeholder must be in the signature).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Rendered on the server, where there is no fast refresh.
  { files: ['server/**/*.tsx'], rules: { 'react-refresh/only-export-components': 'off' } },
);
