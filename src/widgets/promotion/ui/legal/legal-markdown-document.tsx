import ReactMarkdown, { type Components } from 'react-markdown';

import { connection } from 'next/server';

import { getOpenSourceDocument } from '@/widgets/promotion/api/get-legal-document';
import { LegalLoadError } from '@/widgets/promotion/ui/legal/legal-load-error';
import { PromotionLayout } from '@/widgets/promotion/ui/promotion-layout';

import './legal.css';

/** 문서 안 링크는 모두 외부 저장소라 새 탭으로 연다. */
const COMPONENTS: Components = {
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

/**
 * Gateway가 마크다운으로 주는 오픈소스 사용 목록.
 * 원문은 서버가 관리하지만 외부 리소스를 부르지 않도록 이미지와 HTML은 그리지 않는다.
 */
export async function OpenSourceDocument({ title }: { title: string }) {
  // 빌드 때 Gateway에 닿지 못해 실패 화면이 굳지 않도록 요청 시점에 그린다.
  await connection();
  const markdown = await getOpenSourceDocument();

  return (
    <PromotionLayout>
      <article className="legal legal-markdown" lang="en">
        {markdown ? (
          <ReactMarkdown
            disallowedElements={['img']}
            unwrapDisallowed
            skipHtml
            components={COMPONENTS}
          >
            {markdown}
          </ReactMarkdown>
        ) : (
          <LegalLoadError title={title} />
        )}
      </article>
    </PromotionLayout>
  );
}
