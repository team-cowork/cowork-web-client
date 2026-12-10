'use client';

import { type SyntheticEvent, useState } from 'react';

import { Button, TextArea, TextField } from '@team-cowork/design-system';

export interface RoadmapFormValues {
  title: string;
  description: string;
  category: string;
}

export interface RoadmapFormProps {
  initial?: Partial<RoadmapFormValues>;
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  onSubmit: (values: RoadmapFormValues) => void;
  onCancel: () => void;
}

/** 로드맵 제목·종류·설명. 만들기와 수정에 함께 쓴다. */
export function RoadmapForm({
  initial,
  submitLabel,
  pending = false,
  error,
  onSubmit,
  onCancel,
}: RoadmapFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  const canSubmit = title.trim() && category.trim();

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="제목"
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
        disabled={pending}
      />
      <TextField
        label="종류"
        placeholder="예: 백엔드, 프론트엔드, 신입 온보딩"
        value={category}
        maxLength={100}
        onChange={(event) => setCategory(event.target.value)}
        disabled={pending}
      />
      <TextArea
        label="설명"
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={pending}
      />
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={pending}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending ? '저장 중…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
