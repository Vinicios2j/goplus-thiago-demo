import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'dist-prod', 'coverage', 'node_modules', 'test-results', 'playwright-report', 'qa'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Proíbe inserir HTML a partir de strings (o formulário só usa textContent).
      'no-restricted-properties': ['error',
        { property: 'innerHTML', message: 'Use textContent/DOM seguro.' },
        { property: 'outerHTML', message: 'Use textContent/DOM seguro.' },
        { property: 'insertAdjacentHTML', message: 'Use textContent/DOM seguro.' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  { files: ['scripts/**', 'tests/**'], rules: { 'no-console': 'off' } },
);
