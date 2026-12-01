import { AuthErrorView } from './_ui/auth-error-view';
import {
  isLoginFailureReason,
  LOGIN_FAILURE_MESSAGES,
} from '@/shared/model/login-failure';

const DEFAULT_MESSAGE = '인증 도중 문제가 발생했어요. 다시 시도해 주세요.';

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const message = isLoginFailureReason(reason)
    ? LOGIN_FAILURE_MESSAGES[reason]
    : DEFAULT_MESSAGE;

  return <AuthErrorView message={message} />;
}
