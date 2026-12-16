import { AppletDetail } from '@/widgets/applet-console/ui/applet-detail';

export default async function AppDetailPage({
  params,
}: {
  params: Promise<{ appletId: string }>;
}) {
  const { appletId } = await params;

  return (
    <AppletDetail key={appletId} appletId={decodeURIComponent(appletId)} />
  );
}
