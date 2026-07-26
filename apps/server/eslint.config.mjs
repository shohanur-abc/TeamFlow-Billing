import { config as baseConfig } from '@workspace/eslint-config/base';
import globals from 'globals';

export default [
    ...baseConfig,
    {
        files: ['src/**/*.ts', 'knexfile.ts'],
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            '@typescript-eslint/consistent-type-imports': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
        },
    },
];
