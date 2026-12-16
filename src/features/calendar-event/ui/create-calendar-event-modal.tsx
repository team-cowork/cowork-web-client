'use client';

import { Modal } from '@team-cowork/design-system';

import { useCreateCalendarEvent } from '@/features/calendar-event/model/use-calendar-event-mutations';
import {
  CalendarEventForm,
  newEventInitial,
} from '@/features/calendar-event/ui/calendar-event-form';
import { type CalendarOwner } from '@/entities/calendar/model/calendar';
import { getHttpErrorMessage } from '@/shared/api/http-error';

export interface CreateCalendarEventModalProps {
  owner: CalendarOwner;
  teamId: number;
  /** 열려 있으면 일정을 만들 날 */
  day: Date | null;
  onClose: () => void;
}

export function CreateCalendarEventModal({
  owner,
  teamId,
  day,
  onClose,
}: CreateCalendarEventModalProps) {
  const create = useCreateCalendarEvent(owner);

  const close = () => {
    onClose();
    create.reset();
  };

  return (
    <Modal
      open={day !== null}
      onClose={close}
      title="일정 만들기"
      className="w-[560px]"
    >
      {day && (
        <CalendarEventForm
          key={day.getTime()}
          owner={owner}
          teamId={teamId}
          initial={newEventInitial(day)}
          submitLabel="만들기"
          pending={create.isPending}
          error={
            create.error &&
            getHttpErrorMessage(create.error, '일정을 만들지 못했어요.')
          }
          onCancel={close}
          onSubmit={(input) => create.mutate(input, { onSuccess: close })}
        />
      )}
    </Modal>
  );
}
