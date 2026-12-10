import {
  APPLET_LIMITS,
  type AppletFile,
  appletFileKind,
} from '@/entities/applet/model/applet';

function toBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]!);
  }
  return btoa(binary);
}

/**
 * 폴더째 고른 파일의 경로. 브라우저는 맨 위 폴더 이름을 붙여 주므로 떼어 내
 * 번들 안의 경로(`index.html`, `assets/app.js`)로 만든다.
 */
function bundlePath(file: File): string {
  const relative = file.webkitRelativePath || file.name;
  const parts = relative.split('/');
  return parts.length > 1 ? parts.slice(1).join('/') : relative;
}

export interface ReadBundleResult {
  files: AppletFile[];
  /** 올릴 수 없어 뺀 파일과 이유 */
  skipped: { path: string; reason: string }[];
  /** 업로드 제한을 넘으면 이유 */
  error: string | null;
}

/** 서버 제한(이미지·폰트 10개, 파일당 256KB, 합계 1MB)을 미리 확인해 번들을 만든다. */
export async function readBundle(files: File[]): Promise<ReadBundleResult> {
  const result: ReadBundleResult = { files: [], skipped: [], error: null };
  let totalBytes = 0;
  let assets = 0;

  for (const file of files) {
    const path = bundlePath(file);
    // 숨김 파일(.DS_Store 등)은 조용히 뺀다.
    if (path.split('/').some((part) => part.startsWith('.'))) continue;

    const kind = appletFileKind(path);
    if (kind === 'unsupported') {
      result.skipped.push({ path, reason: '지원하지 않는 형식' });
      continue;
    }
    if (file.size > APPLET_LIMITS.maxAssetBytes) {
      result.skipped.push({ path, reason: '256KB 초과' });
      continue;
    }

    totalBytes += file.size;
    if (kind === 'binary') {
      assets += 1;
      result.files.push({
        path,
        content: toBase64(await file.arrayBuffer()),
        encoding: 'base64',
      });
    } else {
      result.files.push({ path, content: await file.text(), encoding: 'utf8' });
    }
  }

  if (assets > APPLET_LIMITS.maxAssets) {
    result.error = `이미지·폰트는 ${APPLET_LIMITS.maxAssets}개까지 올릴 수 있어요.`;
  } else if (totalBytes > APPLET_LIMITS.maxTotalBytes) {
    result.error = '번들 크기는 합계 1MB까지예요.';
  } else if (
    !result.files.some((file) => /(^|\/)index\.html?$/.test(file.path))
  ) {
    result.error = '번들 맨 위에 index.html이 있어야 해요.';
  }

  return result;
}
