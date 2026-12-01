export type LoginFailureReason = 'conflict' | 'rate-limited' | 'unavailable';

export const LOGIN_FAILURE_MESSAGES: Record<LoginFailureReason, string> = {
  conflict:
    '이미 다른 계정에 연결된 로그인 수단이에요. 이전에 로그인할 때 쓴 GitHub 계정으로 로그인해 주세요.',
  'rate-limited': '로그인 시도가 너무 많아요. 잠시 뒤에 다시 시도해 주세요.',
  unavailable:
    '인증 서버가 잠시 응답하지 않아요. 잠시 뒤에 다시 시도해 주세요.',
};

export function isLoginFailureReason(
  value: string | undefined,
): value is LoginFailureReason {
  return value !== undefined && Object.hasOwn(LOGIN_FAILURE_MESSAGES, value);
}
