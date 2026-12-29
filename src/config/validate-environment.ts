export function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  const secret = config.JWT_SECRET;
  if (typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error('JWT_SECRET is required and must contain at least 32 characters');
  }

  const expiresIn = config.JWT_EXPIRES_IN;
  if (
    typeof expiresIn !== 'string' ||
    !/^\d+$/.test(expiresIn) ||
    !Number.isSafeInteger(Number(expiresIn)) ||
    Number(expiresIn) < 1
  ) {
    throw new Error('JWT_EXPIRES_IN is required and must be a positive integer in seconds');
  }

  return { ...config, JWT_SECRET: secret, JWT_EXPIRES_IN: Number(expiresIn) };
}
