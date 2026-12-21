'use client';

import { type SyntheticEvent, useState } from 'react';

import {
  Button,
  EditIcon,
  IconButton,
  TextField,
  TrashIcon,
} from '@team-cowork/design-system';

import { useRoadmapReferenceMutations } from '@/features/roadmap-edit/model/use-roadmap-mutations';
import {
  type ReferenceInput,
  type RoadmapReference,
} from '@/entities/roadmap/model/roadmap';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { isHttpUrl } from '@/shared/lib/is-http-url';

function ReferenceForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial?: ReferenceInput;
  submitLabel: string;
  pending: boolean;
  onSubmit: (input: ReferenceInput) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  // 서버가 스킴을 검사하지 않아 http·https 주소만 받는다.
  const canSubmit = title.trim() && isHttpUrl(url.trim());

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (canSubmit) onSubmit({ title: title.trim(), url: url.trim() });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 max-sm:grid-cols-1"
    >
      <TextField
        label="제목"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        disabled={pending}
      />
      <TextField
        label="링크"
        type="url"
        placeholder="https://"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        disabled={pending}
      />
      <div className="flex gap-1.5 pb-0.5">
        {onCancel && (
          <Button
            type="button"
            variant="weak"
            color="neutral"
            disabled={pending}
            onClick={onCancel}
          >
            취소
          </Button>
        )}
        <Button type="submit" disabled={pending || !canSubmit}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export interface RoadmapReferenceListProps {
  nodeId: number;
  references: RoadmapReference[];
  editable: boolean;
}

/** 노드의 관련 자료 링크. 편집할 수 있으면 추가·수정·삭제한다. */
export function RoadmapReferenceList({
  nodeId,
  references,
  editable,
}: RoadmapReferenceListProps) {
  const { create, update, remove } = useRoadmapReferenceMutations(nodeId);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);

  const error = create.error ?? update.error ?? remove.error;
  const sorted = [...references].sort((a, b) => a.position - b.position);

  return (
    <div className="flex flex-col gap-3">
      {sorted.length === 0 && !editable && (
        <p className="typography-subtext-medium text-on-surface-variant">
          관련 자료가 없어요.
        </p>
      )}
      {sorted.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {sorted.map((reference) =>
            editingId === reference.id ? (
              <li key={reference.id}>
                <ReferenceForm
                  initial={reference}
                  submitLabel="저장"
                  pending={update.isPending}
                  onCancel={() => setEditingId(null)}
                  onSubmit={(input) =>
                    update.mutate(
                      { id: reference.id, ...input },
                      { onSuccess: () => setEditingId(null) },
                    )
                  }
                />
              </li>
            ) : (
              <li
                key={reference.id}
                className="flex items-center gap-2 bg-surface-container-low px-3 py-2 pixel-notch"
              >
                {isHttpUrl(reference.url) ? (
                  <a
                    href={reference.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 truncate typography-label-small text-primary hover:underline"
                  >
                    {reference.title}
                  </a>
                ) : (
                  <span className="min-w-0 flex-1 truncate typography-label-small text-on-surface">
                    {reference.title}
                  </span>
                )}
                {editable && (
                  <>
                    <IconButton
                      size="S"
                      variant="clear"
                      aria-label={`${reference.title} 수정`}
                      onClick={() => setEditingId(reference.id)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="S"
                      variant="clear"
                      aria-label={`${reference.title} 삭제`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(reference.id)}
                    >
                      <TrashIcon />
                    </IconButton>
                  </>
                )}
              </li>
            ),
          )}
        </ul>
      )}
      {editable && (
        <ReferenceForm
          key={formKey}
          submitLabel="추가"
          pending={create.isPending}
          onSubmit={(input) =>
            create.mutate(input, {
              onSuccess: () => setFormKey((key) => key + 1),
            })
          }
        />
      )}
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(error, '관련 자료를 저장하지 못했어요.')}
        </p>
      )}
    </div>
  );
}
