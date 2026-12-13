import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from './database.types';

export type Member = {
  id: string;
  email: string;
  fullName: string | null;
  status: 'INVITED' | 'ACTIVE';
  invitedAt: string;
  acceptedAt: string | null;
};

export type Invitation = {
  id: string;
  profileFullName: string;
  ownerFullName: string;
  invitedAt: string;
};

const memberRows = z.array(
  z.object({
    id: z.guid(),
    email: z.string(),
    full_name: z.string().nullable(),
    status: z.enum(['INVITED', 'ACTIVE']),
    invited_at: z.string(),
    accepted_at: z.string().nullable(),
  }),
);

const invitationRows = z.array(
  z.object({
    id: z.guid(),
    profile_full_name: z.string(),
    owner_full_name: z.string(),
    invited_at: z.string(),
  }),
);

export async function fetchMembers(client: SupabaseClient<Database>, profileId: string): Promise<Member[]> {
  const { data, error } = await client.rpc('list_profile_members', { p_profile_id: profileId });
  if (error) throw error;

  const parsed = memberRows.safeParse(data);
  if (!parsed.success) throw new Error('PROFILE_MEMBERS_SHAPE');
  return parsed.data.map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    status: row.status,
    invitedAt: row.invited_at,
    acceptedAt: row.accepted_at,
  }));
}

export async function fetchInvitations(client: SupabaseClient<Database>): Promise<Invitation[]> {
  const { data, error } = await client.rpc('list_my_invitations');
  if (error) throw error;

  const parsed = invitationRows.safeParse(data);
  if (!parsed.success) throw new Error('INVITATIONS_SHAPE');
  return parsed.data.map((row) => ({
    id: row.id,
    profileFullName: row.profile_full_name,
    ownerFullName: row.owner_full_name,
    invitedAt: row.invited_at,
  }));
}

export async function inviteMember(client: SupabaseClient<Database>, profileId: string, email: string): Promise<void> {
  const { error } = await client.rpc('invite_profile_member', { p_profile_id: profileId, p_email: email });
  if (error) throw error;
}

export async function respondInvitation(
  client: SupabaseClient<Database>,
  invitationId: string,
  accept: boolean,
): Promise<void> {
  const { error } = await client.rpc('respond_profile_invitation', { p_member_id: invitationId, p_accept: accept });
  if (error) throw error;
}

export async function revokeMember(client: SupabaseClient<Database>, memberId: string): Promise<void> {
  const { error } = await client.rpc('revoke_profile_member', { p_member_id: memberId });
  if (error) throw error;
}
