export interface Applet {
  appletId: string;
  ownerId: string;
  name: string;
  description: string;
  /** 없으면 소유자에게만 보인다. */
  publishedVersionId?: string | null;
  /** 앱 조회에서만 온다. 게시 버전이 요청하는 앱 권한 */
  permissions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppletFinding {
  ruleId: string;
  /** BLOCK이 있으면 버전이 거절된다. */
  severity: string;
  path?: string | null;
  line?: number | null;
}

export interface AppletVersion {
  versionId: string;
  number: number;
  findings: AppletFinding[];
  permissions: string[];
  createdAt: string;
}

export interface AppletFile {
  path: string;
  content: string;
  /** 텍스트는 utf8, 이미지·폰트는 base64 */
  encoding?: 'utf8' | 'base64' | null;
}

export interface AppletVariable {
  name: string;
  value: string;
  updatedAt: string;
}

/** 값은 서버가 돌려주지 않는다. */
export interface AppletSecret {
  name: string;
  updatedAt: string;
}

export interface AppletHttpTarget {
  host: string;
  headers: { name: string; value: string }[];
  query: { name: string; value: string }[];
  updatedAt: string;
}

export interface PlatformFunction {
  name: string;
  category: string;
  description: string;
  parameters: {
    name: string;
    type: string;
    required: boolean;
    description: string;
    allowedValues: string[];
  }[];
  returns: string;
  permission?: string | null;
}

export interface AppletInstallation {
  teamId: number;
  installedBy: string;
  installedAt: string;
  grantedPermissions: string[];
  applet: Applet;
}

/** 버전 업로드 제한 */
export const APPLET_LIMITS = {
  maxAssets: 10,
  maxAssetBytes: 256 * 1024,
  maxTotalBytes: 1024 * 1024,
} as const;

const TEXT_EXTENSIONS = ['html', 'htm', 'css', 'js', 'mjs', 'json'];
const BINARY_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'woff2'];

export type AppletFileKind = 'text' | 'binary' | 'unsupported';

export function appletFileKind(path: string): AppletFileKind {
  const extension = path.split('.').pop()?.toLowerCase() ?? '';
  if (TEXT_EXTENSIONS.includes(extension)) return 'text';
  if (BINARY_EXTENSIONS.includes(extension)) return 'binary';
  return 'unsupported';
}

/** 보안 검사에서 거절당한 버전인지 */
export const isRejectedVersion = (version: AppletVersion) =>
  version.findings.some((finding) => finding.severity === 'BLOCK');
