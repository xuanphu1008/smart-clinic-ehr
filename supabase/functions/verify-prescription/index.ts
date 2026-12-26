import { servePublicLookup } from '../_shared/public-lookup.ts';

const CODE_FORMAT = /^RX[0-9A-F]{10}$/;
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

servePublicLookup({
  name: 'verify-prescription',
  rpc: 'lookup_prescription',
  readArguments: (body) => {
    const { code, token } = (body ?? {}) as { code?: unknown; token?: unknown };
    if (typeof code !== 'string' || !CODE_FORMAT.test(code)) return null;
    if (typeof token !== 'string' || !TOKEN_FORMAT.test(token)) return null;
    return { p_code: code, p_token: token };
  },
  respond: ({ prescription }) => prescription,
  invalidError: 'PRESCRIPTION_LOOKUP_INVALID',
  rateLimitedError: 'PRESCRIPTION_LOOKUP_RATE_LIMITED',
});
