import { Icon, type IconProps } from '@team-cowork/design-system';

import { type FileKind } from '@/shared/lib/file-kind';

// 디자인 시스템 FileIcon과 같은 16 그리드 문서 외곽선(접힌 모서리 포함)
const OUTLINE =
  'M3 1h6v1h-6zM3 2h1v12h-1zM8 2h2v1h-2zM8 3h1v2h-1zM10 3h1v1h-1zM11 4h1v1h-1zM8 5h5v1h-5zM12 6h1v8h-1zM3 14h10v1h-10z';

// 문서 안쪽(x 5–10, y 6–12)에 그릴 종류별 표시
const GLYPHS: Record<FileKind, string | null> = {
  image: 'M5 7h2v2h-2zM8 10h1v1h-1zM6 11h4v1h-4zM5 12h6v1h-6z',
  video: 'M7 8h1v5h-1zM8 9h1v3h-1zM9 10h1v1h-1z',
  audio: 'M9 7h1v5h-1zM10 8h1v1h-1zM7 11h2v2h-2z',
  archive: 'M7 6h1v1h-1zM8 7h1v1h-1zM7 8h1v1h-1zM8 9h1v1h-1zM7 10h2v3h-2z',
  code: 'M6 9h1v1h-1zM5 10h1v1h-1zM6 11h1v1h-1zM9 9h1v1h-1zM10 10h1v1h-1zM9 11h1v1h-1z',
  spreadsheet:
    'M5 8h6v1h-6zM5 10h6v1h-6zM5 12h6v1h-6zM5 9h1v1h-1zM5 11h1v1h-1zM7 9h1v1h-1zM7 11h1v1h-1zM10 9h1v1h-1zM10 11h1v1h-1z',
  document: 'M5 8h6v1h-6zM5 11h6v1h-6z',
  other: null,
};

export interface FileTypeIconProps extends IconProps {
  kind: FileKind;
}

/** 파일 종류에 맞는 표시를 얹은 16 그리드 픽셀 파일 아이콘 */
export function FileTypeIcon({ kind, ...props }: FileTypeIconProps) {
  const glyph = GLYPHS[kind];
  return (
    <Icon {...props}>
      <path d={glyph ? `${OUTLINE}${glyph}` : OUTLINE} />
    </Icon>
  );
}
