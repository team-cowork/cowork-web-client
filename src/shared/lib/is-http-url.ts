/** http·https 주소인지. `javascript:` 같은 스킴이 링크로 열리지 않게 거른다. */
export function isHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}
