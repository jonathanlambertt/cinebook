// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Edge functions are Deno code, with npm: imports the app's rules can't resolve.
    ignores: ['dist/*', 'supabase/functions/**'],
  },
]);
