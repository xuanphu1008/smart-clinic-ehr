import { createHash } from 'node:crypto';
import { servePublicLookup } from '../_shared/public-lookup.ts';

const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

servePublicLookup({
  name: 'view-shared-profile',
  rpc: 'view_shared_profile',
  readArguments: (body) => {
    const token = (body as { token?: unknown } | null)?.token;
    if (typeof token !== 'string' || !TOKEN_FORMAT.test(token)) return null;
    return { p_token_hash: createHash('sha256').update(token).digest('hex') };
  },
  respond: ({ expires_at, profile }) => {
    const remaining = Math.floor((Date.parse(expires_at) - Date.now()) / 1000);
    return {
      expires_at,
      expires_in_seconds: Number.isFinite(remaining) ? Math.max(0, remaining) : 0,
      profile,
    };
  },
  invalidError: 'SHARE_LINK_INVALID',
  rateLimitedError: 'SHARE_RATE_LIMITED',
});
