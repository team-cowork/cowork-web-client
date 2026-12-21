import { Icon, type IconProps } from '@team-cowork/design-system';

/**
 * 스피커를 끈 헤드셋. 디자인 시스템에 없어 여기서 그린다.
 * HeadphonesIcon에 MicOffIcon · CameraOffIcon과 같은 방식으로 (1,1)–(14,14) 사선을 긋고,
 * 사선 오른쪽 한 칸을 비워 틈을 낸다.
 * 디자인 시스템에 추가되면(team-cowork/cowork-design-system#8) 이 파일을 지우고 패키지에서 가져온다.
 */
export const HeadphonesOffIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M1 1h1v1h-1zM2 2h1v1h-1zM4 2h8v1h-8zM3 3h1v1h-1zM12 3h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1zM13 4h1v1h-1zM2 5h1v1h-1zM5 5h1v1h-1zM13 5h1v1h-1zM2 6h1v1h-1zM6 6h1v1h-1zM13 6h1v1h-1zM2 7h1v1h-1zM7 7h1v1h-1zM13 7h1v1h-1zM2 8h1v1h-1zM8 8h1v1h-1zM13 8h1v1h-1zM2 9h3v1h-3zM9 9h1v1h-1zM11 9h3v1h-3zM2 10h3v1h-3zM10 10h1v1h-1zM12 10h2v1h-2zM2 11h3v1h-3zM11 11h1v1h-1zM13 11h1v1h-1zM2 12h3v1h-3zM11 12h2v1h-2zM2 13h3v1h-3zM11 13h3v1h-3zM14 14h1v1h-1z" />
  </Icon>
);
