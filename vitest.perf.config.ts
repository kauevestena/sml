import { defineConfig } from 'vitest/config';

/** Testes de desempenho, sem instrumentação de cobertura (`npm run perf`). */
export default defineConfig({
  test: {
    include: ['tests/perf/**/*.test.ts'],
    environment: 'node',
  },
});
