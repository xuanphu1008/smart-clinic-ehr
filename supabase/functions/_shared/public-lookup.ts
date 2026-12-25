import { createHmac } from 'node:crypto';
import { withSupabase } from '@supabase/server';
import { resolveEnv } from '@supabase/server/core';
import { corsHeaders } from '@supabase/supabase-js/cors';

type Lookup = {
  name: string;
  rpc: string;
  readArguments: (body: unknown) => Record<string, string> | null;
  respond: (data: any) => object;
  invalidError: string;
  rateLimitedError: string;
};

const MAX_BODY_BYTES = 1024;
const RESPONSE_HEADERS = {
  ...corsHeaders,
  'Access-Control-Allow-Methods': 'POST',
  'Cache-Control': 'no-store',
};

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function readBody(request: Request): Promise<unknown> {
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    for await (const chunk of request.body ?? []) {
      size += chunk.byteLength;
      if (size > MAX_BODY_BYTES) return null;
      text += decoder.decode(chunk, { stream: true });
    }
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function servePublicLookup({ name, rpc, readArguments, respond, invalidError, rateLimitedError }: Lookup) {
  const internalError = (code: string) => {
    console.error(name, code);
    return fail(500, 'INTERNAL_ERROR');
  };

  const lookup = withSupabase({ auth: 'publishable', cors: 'disabled' }, async (request, ctx) => {
    const args = readArguments(await readBody(request));
    if (!args) return fail(400, 'INVALID_REQUEST');

    const secretKey = resolveEnv().data?.secretKeys.default;
    if (!secretKey) return internalError('SECRET_KEY_MISSING');

    const address = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
    const { data, error } = await ctx.supabaseAdmin.rpc(rpc, {
      ...args,
      p_ip_hash: createHmac('sha256', secretKey).update(address).digest('hex'),
    });
    if (error) return internalError(error.code || 'RPC_FAILED');

    switch (data?.status) {
      case 'OK':
        return Response.json(respond(data));
      case 'INVALID':
        return fail(404, invalidError);
      case 'RATE_LIMITED':
        return fail(429, rateLimitedError);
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
      const response = await lookup(request);
      const gateError = response.headers.get('x-supabase-server-error');
      if (!gateError) return response;
      return response.status === 401 ? fail(401, 'UNAUTHORIZED') : internalError(gateError);
    } catch {
      return internalError('UNEXPECTED');
    }
  }

  Deno.serve(async (request) => {
    const response = await route(request);
    for (const [header, value] of Object.entries(RESPONSE_HEADERS)) response.headers.set(header, value);
    return response;
  });
}
