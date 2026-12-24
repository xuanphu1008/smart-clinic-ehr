import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from './database.types';

export type DeletionRequest = { id: string; requestedAt: string };

export type PendingDeletion = DeletionRequest & { fullName: string; email: string };

const requestRow = z.object({ id: z.guid(), requested_at: z.string() });

const pendingRows = z.array(requestRow.extend({ users: z.object({ full_name: z.string(), email: z.string() }) }));

export async function fetchMyDeletionRequest(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<DeletionRequest | null> {
  const { data, error } = await client
    .from('account_deletion_requests')
    .select('id, requested_at')
    .eq('user_id', userId)
    .eq('status', 'PENDING')
    .maybeSingle();
  if (error) throw error;

  const parsed = requestRow.nullable().safeParse(data);
  if (!parsed.success) throw new Error('DELETION_REQUEST_SHAPE');
  return parsed.data && { id: parsed.data.id, requestedAt: parsed.data.requested_at };
}

export async function requestAccountDeletion(client: SupabaseClient<Database>): Promise<void> {
  const { error } = await client.rpc('request_account_deletion');
  if (error) throw error;
}

export async function cancelAccountDeletion(client: SupabaseClient<Database>): Promise<void> {
  const { error } = await client.rpc('cancel_account_deletion');
  if (error) throw error;
}

export async function fetchPendingDeletions(client: SupabaseClient<Database>): Promise<PendingDeletion[]> {
  const { data, error } = await client
    .from('account_deletion_requests')
    .select('id, requested_at, users!account_deletion_requests_user_id_fkey(full_name, email)')
    .eq('status', 'PENDING')
    .order('requested_at');
  if (error) throw error;

  const parsed = pendingRows.safeParse(data);
  if (!parsed.success) throw new Error('PENDING_DELETIONS_SHAPE');
  return parsed.data.map((row) => ({
    id: row.id,
    requestedAt: row.requested_at,
    fullName: row.users.full_name,
    email: row.users.email,
  }));
}

export async function completeAccountDeletion(client: SupabaseClient<Database>, requestId: string): Promise<void> {
  const { error } = await client.rpc('complete_account_deletion', { p_request_id: requestId });
  if (error) throw error;
}
