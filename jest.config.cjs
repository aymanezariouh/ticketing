module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/**/*.spec.ts', '<rootDir>/test/**/*.e2e-spec.ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: {
      module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2023',
      esModuleInterop: true, experimentalDecorators: true,
      emitDecoratorMetadata: true, strict: true, skipLibCheck: true,
    } }],
  },
};
