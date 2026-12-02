import { invitePath } from '@/shared/model/paths';

export function inviteUrl(inviteCode: string, origin: string): string {
  return new URL(invitePath(inviteCode), origin).toString();
}
