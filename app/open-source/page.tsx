import { publicPageMetadata } from '@/shared/lib/page-metadata';
import { OPEN_SOURCE_PATH } from '@/shared/model/paths';
import { OpenSourceDocument } from '@/widgets/promotion/ui/legal/legal-markdown-document';

export const metadata = publicPageMetadata({
  title: '오픈소스 사용 목록',
  description:
    'cowork 서비스와 앱이 사용하는 오픈소스 소프트웨어와 라이선스입니다.',
  path: OPEN_SOURCE_PATH,
});

export default function OpenSourcePage() {
  return <OpenSourceDocument title="오픈소스 사용 목록" />;
}
