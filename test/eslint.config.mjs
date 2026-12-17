import tseslint from 'typescript-eslint';
import { readabilityRules } from '../packages/eslint-config/readability.mjs';

export default [
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: tseslint.parser },
    rules: readabilityRules,
  },
];
