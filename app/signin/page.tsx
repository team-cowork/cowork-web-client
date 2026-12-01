import Link from 'next/link';

import { HOME_PATH } from '@/shared/model/paths';
import { CoworkLogo } from '@/shared/ui/icons/cowork-logo';

const DATAGSM_LOGO_RECTS = [
  [0, 0, 10],
  [0, 2, 4],
  [8, 2, 4],
  [0, 4, 4],
  [10, 4, 4],
  [0, 6, 4],
  [10, 6, 4],
  [0, 8, 4],
  [10, 8, 4],
  [0, 10, 4],
  [8, 10, 4],
  [0, 12, 10],
] as const;

const GITHUB_LOGO_PATH =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';

export default function SigninPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4">
      <div className="flex w-full max-w-[460px] flex-col items-center gap-5 rounded-3xl bg-surface px-12 pt-12 pb-10">
        <CoworkLogo className="h-14 w-auto text-primary" />

        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="typography-title-large text-on-surface">cowork</h1>
          <p className="typography-body-x-small break-keep text-on-surface-variant">
            광주소프트웨어마이스터고등학교 학생들이 만드는
            <br />
            협업 관리 플랫폼
          </p>
        </div>

        <div className="h-2 w-full" />

        <form action="/api/auth/signin" className="flex w-full flex-col gap-2">
          <button
            type="submit"
            name="provider"
            value="github"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-4 rounded-lg border border-[#24292F] bg-[#24292F] px-3 text-sm font-medium text-white transition-all duration-200 ease-in-out hover:bg-[#32383F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={GITHUB_LOGO_PATH} />
            </svg>
            GitHub로 로그인
          </button>
          <button
            type="submit"
            name="provider"
            value="datagsm"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-4 rounded-lg border border-[#E5E5E5] bg-[#EFEFEF] px-3 text-sm font-medium text-black transition-all duration-200 ease-in-out hover:bg-[#E5E5E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="currentColor"
              aria-hidden="true"
            >
              {DATAGSM_LOGO_RECTS.map(([x, y, w]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={w} height={2} />
              ))}
            </svg>
            DataGSM으로 로그인
          </button>
        </form>

        <p className="typography-subtext-medium text-on-surface-variant">
          GitHub 또는 DataGSM 계정으로 로그인하세요
        </p>
      </div>

      <Link
        href={HOME_PATH}
        className="typography-subtext-medium text-on-surface-variant transition-colors hover:text-on-surface"
      >
        cowork 소개 보기
      </Link>
    </div>
  );
}
