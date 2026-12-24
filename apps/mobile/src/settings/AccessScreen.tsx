import { errorMessage, fetchMembers, fetchShareLinks, formatVietnamTime, type Member, type ProfileSummary, revokeMember, revokeShareLink, type ShareLink } from '@smart-clinic/shared';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Text } from 'react-native';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { fonts, text } from '../theme';
import { themed } from '../themed';
import { BackButton, WebLink } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { type ConfirmProps, ConfirmSheet } from '../ui/ConfirmSheet';
import { LoadError } from '../ui/EmptyState';
import { List, ListRow } from '../ui/List';
import { Notice } from '../ui/Notice';
import { SkeletonList } from '../ui/Skeleton';

type Access = { members: Member[]; links: ShareLink[] };

type Revocation = Pick<ConfirmProps, 'title' | 'detail' | 'action'> & { revoke: () => Promise<void> };

const REVOKE = 'Thu hồi';

async function loadAccess(profileId: string): Promise<[string, Access]> {
  const [members, links] = await Promise.all([fetchMembers(supabase, profileId), fetchShareLinks(supabase, profileId)]);
  return [profileId, { members, links }];
}

export function AccessScreen() {
  const styles = useStyles();
  const { profiles, failed: profilesFailed, reload: reloadProfiles } = useProfiles();
  const owned = profiles?.filter(({ isOwner }) => isOwner) ?? [];
  const ids = owned.map(({ id }) => id).join();
  const { data, failed, reload } = useLoad(
    useCallback(async () => Object.fromEntries(await Promise.all((ids ? ids.split(',') : []).map(loadAccess))), [ids]),
  );
  const [target, setTarget] = useState<Revocation | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => foreground.remove();
  }, [reload]);

  function ask(revocation: Revocation) {
    setNotice('');
    setTarget(revocation);
  }

  async function revoke({ revoke: send }: Revocation) {
    try {
      await send();
    } catch (error) {
      console.warn(error);
      void reload();
      return errorMessage(error);
    }
    await reload();
    setNotice('Đã thu hồi quyền xem.');
  }

  function content() {
    if (!profiles && profilesFailed) return <LoadError message="Không tải được danh sách quyền xem." onRetry={reloadProfiles} />;
    if (failed) return <LoadError message="Không tải được danh sách quyền xem." onRetry={reload} />;
    if (!profiles || !data || owned.some(({ id }) => !data[id])) return <SkeletonList label="Đang tải danh sách quyền xem" />;
    return owned.map((profile) => <ProfileAccess key={profile.id} profile={profile} access={data[profile.id]!} onRevoke={ask} />);
  }

  return (
    <Screen top={<BackButton label="Cài đặt" />} title="Ai xem được hồ sơ">
      <Text style={styles.note}>Bác sĩ có lịch khám cũng xem được dữ liệu sức khỏe của người khám, đến 24 giờ sau khi khám xong.</Text>
      {notice ? <Notice key={notice} text={notice} /> : null}
      {content()}
      <WebLink label="Mời người thân hoặc tạo liên kết" path="/patient" />
      {target ? (
        <ConfirmSheet
          danger
          title={target.title}
          detail={target.detail}
          action={target.action}
          busy="Đang thu hồi…"
          cancel="Giữ lại"
          run={() => revoke(target)}
          onClose={() => setTarget(null)}
        />
      ) : null}
    </Screen>
  );
}

function ProfileAccess({ profile, access, onRevoke }: { profile: ProfileSummary; access: Access; onRevoke: (revocation: Revocation) => void }) {
  return (
    <Section title={profile.fullName}>
      <List>
        {access.members.map((member) => {
          const name = member.fullName ?? member.email;
          const active = member.status === 'ACTIVE';
          const state = active ? 'Đang xem được' : 'Chưa trả lời lời mời';
          return (
            <RevokeRow
              key={member.id}
              title={name}
              detail={member.fullName ? `${member.email} · ${state}` : state}
              onPress={() =>
                onRevoke({
                  title: active ? `Dừng chia sẻ với ${name}?` : `Hủy lời mời ${name}?`,
                  detail: active ? `${name} sẽ không xem được hồ sơ của ${profile.fullName} nữa.` : 'Lời mời sẽ không còn hiệu lực.',
                  action: active ? REVOKE : 'Hủy lời mời',
                  revoke: () => revokeMember(supabase, member.id),
                })
              }
            />
          );
        })}
        {access.links.map((link) => (
          <RevokeRow
            key={link.id}
            title="Liên kết chia sẻ"
            detail={`Hết hạn ${formatVietnamTime(link.expiresAt)} · ${link.viewCount ? `Đã xem ${link.viewCount} lần` : 'Chưa ai xem'}`}
            onPress={() =>
              onRevoke({
                title: 'Thu hồi liên kết chia sẻ?',
                detail: 'Ai đang giữ liên kết này sẽ không xem được hồ sơ nữa.',
                action: REVOKE,
                revoke: () => revokeShareLink(supabase, link.id),
              })
            }
          />
        ))}
        {access.members.length || access.links.length ? null : <ListRow title="Chỉ mình bạn" detail="Chưa chia sẻ với ai" />}
      </List>
    </Section>
  );
}

function RevokeRow({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <ListRow
      title={title}
      detail={detail}
      trailing={<Text style={styles.revoke}>{REVOKE}</Text>}
      accessibilityLabel={`${title}, ${detail}, ${REVOKE}`}
      onPress={onPress}
    />
  );
}

const useStyles = themed((colors) => ({
  note: { ...text.body, color: colors.muted },
  revoke: { ...text.body, fontFamily: fonts.bold, color: colors.danger },
}));
