const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
    },
  },
  {
    ignores: [
      'dist/*',
      'android/*',
      '.expo/*',
      '.agents/*',
      'node_modules/*',
      'test-results/*',
      'playwright-report/*',
    ],
  },
]);
