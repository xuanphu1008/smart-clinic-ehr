import { createHash, createHmac } from 'node:crypto';
import { withSupabase } from '@supabase/server';
import { resolveEnv } from '@supabase/server/core';
import { corsHeaders } from '@supabase/supabase-js/cors';

const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;
const MAX_BODY_BYTES = 1024;
const RESPONSE_HEADERS = {
  ...corsHeaders,
  'Access-Control-Allow-Methods': 'POST',
  'Cache-Control': 'no-store',
};

const fail = (status: number, error: string) => Response.json({ error }, { status });

function internalError(code: string) {
  console.error('view-shared-profile', code);
  return fail(500, 'INTERNAL_ERROR');
}

async function readToken(request: Request): Promise<string | null> {
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    for await (const chunk of request.body ?? []) {
      size += chunk.byteLength;
      if (size > MAX_BODY_BYTES) return null;
      text += decoder.decode(chunk, { stream: true });
    }
    const token = JSON.parse(text)?.token;
    return typeof token === 'string' && TOKEN_FORMAT.test(token) ? token : null;
  } catch {
    return null;
  }
}

const viewSharedProfile = withSupabase({ auth: 'publishable', cors: 'disabled' }, async (request, ctx) => {
  const token = await readToken(request);
  if (!token) return fail(400, 'INVALID_REQUEST');

  const secretKey = resolveEnv().data?.secretKeys.default;
  if (!secretKey) return internalError('SECRET_KEY_MISSING');

  const address = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
  const { data, error } = await ctx.supabaseAdmin.rpc('view_shared_profile', {
    p_token_hash: createHash('sha256').update(token).digest('hex'),
    p_ip_hash: createHmac('sha256', secretKey).update(address).digest('hex'),
  });
  if (error) return internalError(error.code || 'RPC_FAILED');

  switch (data?.status) {
    case 'OK': {
      const remaining = Math.floor((Date.parse(data.expires_at) - Date.now()) / 1000);
      return Response.json({
        expires_at: data.expires_at,
        expires_in_seconds: Number.isFinite(remaining) ? Math.max(0, remaining) : 0,
        profile: data.profile,
      });
    }
    case 'INVALID':
      return fail(404, 'SHARE_LINK_INVALID');
    case 'RATE_LIMITED':
      return fail(429, 'SHARE_RATE_LIMITED');
    default:
      return internalError('RPC_STATUS_UNKNOWN');
  }
});

async function route(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (request.method !== 'POST') {
    const response = fail(405, 'METHOD_NOT_ALLOWED');
    response.headers.set('Allow', 'POST, OPTIONS');
    return response;
  }
  try {
    const response = await viewSharedProfile(request);
    const gateError = response.headers.get('x-supabase-server-error');
    if (!gateError) return response;
    return response.status === 401 ? fail(401, 'UNAUTHORIZED') : internalError(gateError);
  } catch {
    return internalError('UNEXPECTED');
  }
}

Deno.serve(async (request) => {
  const response = await route(request);
  for (const [name, value] of Object.entries(RESPONSE_HEADERS)) response.headers.set(name, value);
  return response;
});
