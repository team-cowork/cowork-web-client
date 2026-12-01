const MAX_LENGTH = 500;

/**
 * 로그인 뒤에 돌아갈 주소로 써도 되는 경로만 돌려준다. 같은 사이트 안의 경로(`/...`)만 허용하고
 * `//host`, `/\host` 같은 다른 사이트 주소와 제어 문자는 버린다.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || value.length > MAX_LENGTH) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  if (value.includes('\\')) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;

  return value;
}
