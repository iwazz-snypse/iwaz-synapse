import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
    include: ['scripts/wiki_chat_corpus.test.ts'],
    testTimeout: 60_000,
  },
});
