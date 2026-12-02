import { InviteJoinView } from './_ui/invite-join-view';

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  return <InviteJoinView inviteCode={code} />;
}
