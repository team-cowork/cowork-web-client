'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Button,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingPane,
  Modal,
  PlusIcon,
  SettingsIcon,
} from '@team-cowork/design-system';

import { CalendarCategoryManager } from '@/features/calendar-category/ui/calendar-category-manager';
import { CalendarEventDetailModal } from '@/features/calendar-event/ui/calendar-event-detail-modal';
import { CreateCalendarEventModal } from '@/features/calendar-event/ui/create-calendar-event-modal';
import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import {
  addDays,
  formatOccurrenceTime,
  isSameDay,
  monthGridDays,
  occurrenceKey,
  occurrencesOnDay,
} from '@/entities/calendar/lib/month-grid';
import {
  type CalendarOccurrence,
  type CalendarOwner,
} from '@/entities/calendar/model/calendar';
import { cn } from '@/shared/lib/cn';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

const WEEKDAY_HEADERS = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_CHIPS = 3;

function chipStyle(occurrence: CalendarOccurrence) {
  const color = occurrence.category?.colorHex;
  if (!color) return undefined;
  // 카테고리 색은 왼쪽 띠로 보이고, 바탕은 옅게만 깐다.
  return {
    backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
    boxShadow: `inset 3px 0 0 ${color}`,
  };
}

function chipClass(occurrence: CalendarOccurrence) {
  if (occurrence.category) return 'text-on-surface';
  return occurrence.source === 'PROJECT'
    ? 'bg-surface-container text-on-surface'
    : 'bg-secondary-container text-on-secondary-container';
}

function OccurrenceChip({
  occurrence,
  onClick,
}: {
  occurrence: CalendarOccurrence;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        // 칸을 고르는 클릭과 겹치지 않게 한다.
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        'w-full cursor-pointer truncate px-1.5 py-0.5 text-left typography-subtext-small pixel-notch-xs hover:brightness-95',
        chipClass(occurrence),
      )}
      style={chipStyle(occurrence)}
    >
      {!occurrence.allDay && (
        <span className="mr-1 text-on-surface-variant">
          {new Date(occurrence.startAt).toLocaleTimeString('ko-KR', {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </span>
      )}
      {occurrence.title}
    </button>
  );
}

export interface CalendarViewProps {
  owner: CalendarOwner;
  /** 참석자 후보를 받을 팀 */
  teamId: number;
  title: string;
  description?: string;
}

/** 한 달을 6주 칸으로 보여주는 캘린더. 칸을 고르면 그 날 일정을 아래에 펼친다. */
export function CalendarView({
  owner,
  teamId,
  title,
  description,
}: CalendarViewProps) {
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));
  const [selected, setSelected] = useState(today);
  const [createDay, setCreateDay] = useState<Date | null>(null);
  const [opened, setOpened] = useState<CalendarOccurrence | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const days = monthGridDays(month.year, month.month);
  const range = {
    from: days[0]!.toISOString(),
    to: addDays(days[days.length - 1]!, 1).toISOString(),
  };
  const {
    data: occurrences,
    isLoading,
    error,
    refetch,
  } = useQuery(calendarQueries.occurrences(owner, range));

  const moveMonth = (delta: number) =>
    setMonth(({ year, month: current }) => {
      const next = new Date(year, current + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });

  const goToday = () => {
    setMonth({ year: today.getFullYear(), month: today.getMonth() });
    setSelected(today);
  };

  const selectedOccurrences = occurrencesOnDay(occurrences ?? [], selected);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-8 py-8 max-md:px-4 max-md:py-5">
        <header className="flex flex-wrap items-center gap-3">
          <MobileNavButton />
          <span className="flex size-10 shrink-0 items-center justify-center bg-secondary-container text-on-secondary-container pixel-notch">
            <CalendarIcon size={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate typography-title-medium text-on-surface">
              {title}
            </h1>
            {description && (
              <p className="truncate typography-subtext-medium text-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          {owner.kind === 'project' && (
            <Button
              type="button"
              size="S"
              variant="weak"
              color="neutral"
              onClick={() => setCategoriesOpen(true)}
            >
              <SettingsIcon />
              카테고리
            </Button>
          )}
          <Button type="button" size="S" onClick={() => setCreateDay(selected)}>
            <PlusIcon />
            일정 추가
          </Button>
        </header>

        <div className="flex items-center gap-2">
          <IconButton
            size="S"
            variant="border"
            aria-label="이전 달"
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            size="S"
            variant="border"
            aria-label="다음 달"
            onClick={() => moveMonth(1)}
          >
            <ChevronRightIcon />
          </IconButton>
          <h2 className="ml-1 typography-title-small text-on-surface">
            {month.year}년 {month.month + 1}월
          </h2>
          <Button
            type="button"
            size="S"
            variant="weak"
            color="neutral"
            className="ml-auto"
            onClick={goToday}
          >
            오늘
          </Button>
        </div>

        {error ? (
          <ErrorState
            title="일정을 불러오지 못했어요"
            description="잠시 후 다시 시도해 주세요."
            action={
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() => void refetch()}
              >
                다시 시도
              </Button>
            }
          />
        ) : (
          <div
            className={cn(
              'grid grid-cols-7 gap-px bg-outline-variant p-px pixel-notch',
              isLoading && 'opacity-60',
            )}
            aria-busy={isLoading}
          >
            {WEEKDAY_HEADERS.map((label, index) => (
              <div
                key={label}
                className={cn(
                  'bg-surface-container-low py-1.5 text-center typography-label-x-small',
                  index === 0
                    ? 'text-error'
                    : index === 6
                      ? 'text-primary'
                      : 'text-on-surface-variant',
                )}
              >
                {label}
              </div>
            ))}
            {days.map((day) => {
              const inMonth = day.getMonth() === month.month;
              const dayOccurrences = occurrencesOnDay(occurrences ?? [], day);
              const isSelected = isSameDay(day, selected);
              const isToday = isSameDay(day, today);

              return (
                <div
                  key={day.toISOString()}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${day.getMonth() + 1}월 ${day.getDate()}일, 일정 ${dayOccurrences.length}개`}
                  onClick={() => setSelected(day)}
                  onDoubleClick={() => setCreateDay(day)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelected(day);
                    }
                  }}
                  className={cn(
                    'flex min-h-24 cursor-pointer flex-col gap-1 bg-surface p-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset max-md:min-h-14',
                    !inMonth && 'bg-surface-container-low',
                    isSelected && 'ring-2 ring-primary ring-inset',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center typography-label-x-small',
                      isToday
                        ? 'bg-primary text-on-primary pixel-notch-xs'
                        : inMonth
                          ? 'text-on-surface'
                          : 'text-on-surface-variant/60',
                    )}
                  >
                    {day.getDate()}
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5 max-md:hidden">
                    {dayOccurrences.slice(0, MAX_CHIPS).map((occurrence) => (
                      <OccurrenceChip
                        key={occurrenceKey(occurrence)}
                        occurrence={occurrence}
                        onClick={() => setOpened(occurrence)}
                      />
                    ))}
                    {dayOccurrences.length > MAX_CHIPS && (
                      <span className="px-1.5 typography-subtext-small text-on-surface-variant">
                        +{dayOccurrences.length - MAX_CHIPS}
                      </span>
                    )}
                  </div>
                  {dayOccurrences.length > 0 && (
                    <span
                      aria-hidden
                      className="hidden size-1.5 self-center bg-primary max-md:block"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="typography-label-medium text-on-surface">
            {selected.getMonth() + 1}월 {selected.getDate()}일 일정
          </h2>
          {isLoading ? (
            <LoadingPane label="일정을 불러오는 중" />
          ) : error ? null : selectedOccurrences.length === 0 ? (
            <EmptyState
              title="일정이 없어요"
              action={
                <Button
                  size="S"
                  variant="weak"
                  color="neutral"
                  onClick={() => setCreateDay(selected)}
                >
                  이 날에 일정 추가
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {selectedOccurrences.map((occurrence) => (
                <li key={occurrenceKey(occurrence)}>
                  <button
                    type="button"
                    onClick={() => setOpened(occurrence)}
                    className="flex w-full cursor-pointer items-center gap-3 bg-surface px-4 py-3 text-left pixel-notch hover:bg-surface-container"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'h-8 w-1 shrink-0',
                        !occurrence.category &&
                          (occurrence.source === 'PROJECT'
                            ? 'bg-outline'
                            : 'bg-secondary'),
                      )}
                      style={
                        occurrence.category
                          ? { backgroundColor: occurrence.category.colorHex }
                          : undefined
                      }
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate typography-label-small text-on-surface">
                        {occurrence.title}
                      </span>
                      <span className="typography-subtext-small text-on-surface-variant">
                        {formatOccurrenceTime(occurrence)}
                        {occurrence.recurring && ' · 반복'}
                        {occurrence.category &&
                          ` · ${occurrence.category.name}`}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <CreateCalendarEventModal
        owner={owner}
        teamId={teamId}
        day={createDay}
        onClose={() => setCreateDay(null)}
      />
      <CalendarEventDetailModal
        owner={owner}
        teamId={teamId}
        occurrence={opened}
        onClose={() => setOpened(null)}
      />
      {owner.kind === 'project' && (
        <Modal
          open={categoriesOpen}
          onClose={() => setCategoriesOpen(false)}
          title="일정 카테고리"
          className="w-[480px]"
        >
          {categoriesOpen && (
            <CalendarCategoryManager projectId={owner.projectId} />
          )}
        </Modal>
      )}
    </div>
  );
}
