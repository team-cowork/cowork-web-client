import { getHttpStatus } from '@/shared/api/http-error';

/** PR 보드·상세·변경 파일을 불러오지 못했을 때 서버 상태에 맞는 안내. */
export function pullErrorDescription(error: unknown): string {
  switch (getHttpStatus(error)) {
    case 403:
      return '이 프로젝트의 PR 을 볼 권한이 없어요.';
    case 404:
      return 'PR 또는 저장소를 찾을 수 없어요. 삭제됐거나 아직 동기화되지 않았을 수 있어요.';
    case 502:
      return 'GitHub 응답에 문제가 있어요. 잠시 후 다시 시도해 주세요.';
    case 503:
      return 'GitHub 정보를 동기화하는 중이에요. 잠시 후 다시 시도해 주세요.';
    default:
      return '잠시 후 다시 시도해 주세요.';
  }
}
