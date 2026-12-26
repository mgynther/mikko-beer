import { defineConfig } from 'vitest/config'

const exclude = ['e2e', 'node_modules']

// Assigned here rather than in test.env, because a worker thread cannot
// change the timezone: test.env would set the variable and leave Date in
// the host's timezone. Far from UTC, so that noon UTC is already the next day
// here and code mixing up local and UTC time fails a test.
process.env.TZ = 'Pacific/Kiritimati'

// Component tests are .tsx by convention and need a DOM. theme-applier and
// confirm are the plain .ts tests that need window or document.
const domTests = [
  '**/*.test.tsx',
  'test/wiring/theme-applier.test.ts',
  'test/components/internal/confirm.test.ts',
]

// Constructing a jsdom instance costs about a second per test file so the
// tests that do not need one run in the node environment instead.
const nonDomTests = ['**/*.test.ts']

const shared = {
  globals: true,
  pool: 'threads',
  // Reusing the environment between test files avoids constructing a jsdom
  // instance and re-importing every module for each of them.
  isolate: false,
} as const

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...shared,
          name: 'dom',
          environment: 'jsdom',
          setupFiles: ['./test/setup.ts'],
          include: domTests,
          exclude,
        },
      },
      {
        test: {
          ...shared,
          name: 'node',
          environment: 'node',
          include: nonDomTests,
          exclude: [...exclude, ...domTests],
        },
      },
    ],
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['src/**/*.css'],
      skipFull: true,
      thresholds: {
        statements: 100,
        functions: 100,
        branches: 100,
        lines: 100,
      },
    },
  },
})
