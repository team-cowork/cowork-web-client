import { type ReactElement } from 'react';

import {
  BellIcon,
  EditIcon,
  FolderIcon,
  HashIcon,
  HeadphonesIcon,
  type IconProps,
  LockIcon,
} from '@team-cowork/design-system';

import {
  type ChannelViewType,
  toChannelViewType,
} from '@/entities/channel/model/channel';

const CHANNEL_VIEW_TYPE_ICON: Record<
  ChannelViewType,
  (props: IconProps) => ReactElement
> = {
  TEXT: HashIcon,
  VOICE: HeadphonesIcon,
  WEBHOOK: BellIcon,
  ACCOUNT_SHARE: LockIcon,
  FILE_SHARE: FolderIcon,
  MEETING_NOTE: EditIcon,
};

export interface ChannelIconProps extends IconProps {
  viewType: string;
}

export function ChannelIcon({ viewType, ...props }: ChannelIconProps) {
  const Component = CHANNEL_VIEW_TYPE_ICON[toChannelViewType(viewType)];

  return <Component {...props} />;
}
