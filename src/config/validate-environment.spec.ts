import { describe, expect, it } from '@jest/globals';
import { randomBytes } from 'node:crypto';
import { validateEnvironment } from './validate-environment';

describe('Authentication configuration', () => {
  const secret = randomBytes(32).toString('hex');

  it('requires a secret without including configuration values in the error', () => {
    expect(() => validateEnvironment({ JWT_EXPIRES_IN: '3600' })).toThrow('JWT_SECRET is required');
    expect(() => validateEnvironment({ JWT_SECRET: 'short', JWT_EXPIRES_IN: '3600' }))
      .toThrow('JWT_SECRET is required');
  });

  it.each([undefined, '', '0', '-1', '1h', '1.5', 'Infinity', '9007199254740992'])(
    'rejects an invalid JWT_EXPIRES_IN (%s)',
    (expiresIn) => {
      expect(() => validateEnvironment({ JWT_SECRET: secret, JWT_EXPIRES_IN: expiresIn }))
        .toThrow('JWT_EXPIRES_IN is required');
    },
  );

  it('converts expiration to seconds and preserves the other configuration', () => {
    expect(validateEnvironment({ JWT_SECRET: secret, JWT_EXPIRES_IN: '3600', CORS_ORIGINS: '' }))
      .toEqual({ JWT_SECRET: secret, JWT_EXPIRES_IN: 3600, CORS_ORIGINS: '' });
  });
});
