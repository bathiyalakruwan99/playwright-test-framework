import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['playwright-report/', 'test-results/', 'blob-report/', '.demo-build/', 'tests/demo/features/']),
  tseslint.configs.recommended,
);
