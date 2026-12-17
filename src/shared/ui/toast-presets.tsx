import {
  BearIllustration,
  CheckIcon,
  type ToastOptions,
} from '@team-cowork/design-system';

/** 요청이 끝났음을 알리는 토스트 */
export const SUCCESS_TOAST: ToastOptions = { icon: <CheckIcon /> };

/** PR 머지처럼 일을 끝낸 순간에만 쓰는 축하 토스트. 디자인 시스템 원칙상 곰돌이는 이런 순간에만 나온다. */
export const CELEBRATE_TOAST: ToastOptions = {
  icon: <BearIllustration pose="celebrate" size={32} animated decorative />,
};
