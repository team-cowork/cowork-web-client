'use client';

import { type SyntheticEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Button,
  EditIcon,
  IconButton,
  LoadingPane,
  TextField,
  TrashIcon,
} from '@team-cowork/design-system';

import { useCalendarCategoryMutations } from '@/features/calendar-category/model/use-calendar-category-mutations';
import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import {
  CATEGORY_COLORS,
  type CalendarCategory,
} from '@/entities/calendar/model/calendar';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { cn } from '@/shared/lib/cn';

function ColorPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="색" className="flex flex-wrap gap-1.5">
      {CATEGORY_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={color}
          disabled={disabled}
          onClick={() => onChange(color)}
          className={cn(
            'size-7 cursor-pointer pixel-notch disabled:cursor-not-allowed',
            value === color && 'outline-2 outline-offset-2 outline-on-surface',
          )}
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

function CategoryForm({
  initial,
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  initial?: CalendarCategory;
  submitLabel: string;
  pending: boolean;
  error?: string | null;
  onSubmit: (input: { name: string; colorHex: string }) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState<string>(
    initial?.colorHex ?? CATEGORY_COLORS[5],
  );

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), colorHex: color });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label="이름"
        value={name}
        maxLength={50}
        onChange={(event) => setName(event.target.value)}
        disabled={pending}
      />
      <ColorPicker value={color} onChange={setColor} disabled={pending} />
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            size="S"
            variant="weak"
            color="neutral"
            disabled={pending}
            onClick={onCancel}
          >
            취소
          </Button>
        )}
        <Button type="submit" size="S" disabled={pending || !name.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** 프로젝트 일정 카테고리. 카테고리를 지워도 일정은 카테고리 없이 남는다. */
export function CalendarCategoryManager({ projectId }: { projectId: number }) {
  const { data: categories, isLoading } = useQuery(
    calendarQueries.categories(projectId),
  );
  const { create, update, remove } = useCalendarCategoryMutations(projectId);
  const [editingId, setEditingId] = useState<number | null>(null);
  // 새 카테고리를 만들 때마다 폼을 비운다.
  const [formKey, setFormKey] = useState(0);

  if (isLoading) return <LoadingPane label="카테고리를 불러오는 중" />;

  return (
    <div className="flex flex-col gap-5">
      {categories && categories.length > 0 && (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {categories.map((category) =>
            editingId === category.id ? (
              <li key={category.id} className="py-3">
                <CategoryForm
                  initial={category}
                  submitLabel="저장"
                  pending={update.isPending}
                  error={
                    update.error &&
                    getHttpErrorMessage(update.error, '저장하지 못했어요.')
                  }
                  onCancel={() => {
                    setEditingId(null);
                    update.reset();
                  }}
                  onSubmit={(input) =>
                    update.mutate(
                      { id: category.id, ...input },
                      { onSuccess: () => setEditingId(null) },
                    )
                  }
                />
              </li>
            ) : (
              <li key={category.id} className="flex items-center gap-3 py-2.5">
                <span
                  aria-hidden
                  className="size-3 shrink-0 pixel-notch-xs"
                  style={{ backgroundColor: category.colorHex }}
                />
                <span className="min-w-0 flex-1 truncate typography-label-small text-on-surface">
                  {category.name}
                </span>
                <IconButton
                  size="S"
                  variant="clear"
                  aria-label={`${category.name} 수정`}
                  onClick={() => setEditingId(category.id)}
                >
                  <EditIcon />
                </IconButton>
                <IconButton
                  size="S"
                  variant="clear"
                  aria-label={`${category.name} 삭제`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(category.id)}
                >
                  <TrashIcon />
                </IconButton>
              </li>
            ),
          )}
        </ul>
      )}
      {remove.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(remove.error, '삭제하지 못했어요.')}
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
        <h3 className="typography-label-x-small text-on-surface-variant">
          새 카테고리
        </h3>
        <CategoryForm
          key={formKey}
          submitLabel="추가"
          pending={create.isPending}
          error={
            create.error &&
            getHttpErrorMessage(create.error, '추가하지 못했어요.')
          }
          onSubmit={(input) =>
            create.mutate(input, {
              onSuccess: () => setFormKey((key) => key + 1),
            })
          }
        />
      </div>
    </div>
  );
}
