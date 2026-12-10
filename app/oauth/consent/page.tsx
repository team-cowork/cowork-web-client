import { notFound } from 'next/navigation';

import { OAuthConsentView } from '@/features/oauth-consent/ui/oauth-consent-view';

/**
 * MCP 인가 서버가 `?request=<요청 ID>`를 붙여 보내는 동의 화면.
 * 로그인해야 볼 수 있어, 로그인하지 않았으면 로그인한 뒤 이 주소로 돌아온다.
 */
export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ request?: string | string[] }>;
}) {
  const { request } = await searchParams;
  if (typeof request !== 'string' || !request) notFound();

  return <OAuthConsentView requestId={request} />;
}
