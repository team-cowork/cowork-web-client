'use client';

import { type SyntheticEvent, useState } from 'react';

import {
  Button,
  SegmentedControl,
  TextArea,
  TextField,
} from '@team-cowork/design-system';

import { type RoadmapNodeInput } from '@/entities/roadmap/model/roadmap';
import { Markdown } from '@/shared/ui/markdown';

export interface RoadmapNodeFormProps {
  initial?: Partial<RoadmapNodeInput>;
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  onSubmit: (values: RoadmapNodeInput) => void;
  onCancel: () => void;
}

/** 노드 제목과 마크다운 본문, 원본 문서. 본문은 미리보기로 확인할 수 있다. */
export function RoadmapNodeForm({
  initial,
  submitLabel,
  pending = false,
  error,
  onSubmit,
  onCancel,
}: RoadmapNodeFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [sourceTitle, setSourceTitle] = useState(initial?.sourceTitle ?? '');
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? '');
  const [tab, setTab] = useState<'write' | 'preview'>('write');

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      content,
      sourceTitle: sourceTitle.trim(),
      sourceUrl: sourceUrl.trim(),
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
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <p className="typography-label-x-small text-on-surface-variant">
            본문 (Markdown)
          </p>
          <SegmentedControl
            options={[
              { label: '작성', value: 'write' },
              { label: '미리보기', value: 'preview' },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
        {tab === 'write' ? (
          <TextArea
            rows={10}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            disabled={pending}
            className="font-mono"
          />
        ) : (
          <div className="min-h-40 bg-surface-container-low p-4 pixel-notch">
            {content.trim() ? (
              <Markdown variant="document">{content}</Markdown>
            ) : (
              <p className="typography-subtext-medium text-on-surface-variant">
                미리 볼 본문이 없어요.
              </p>
            )}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <TextField
          label="원본 문서 제목"
          value={sourceTitle}
          onChange={(event) => setSourceTitle(event.target.value)}
          disabled={pending}
        />
        <TextField
          label="원본 문서 주소"
          type="url"
          placeholder="https://"
          value={sourceUrl}
          onChange={(event) => setSourceUrl(event.target.value)}
          disabled={pending}
        />
      </div>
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
        <Button type="submit" disabled={pending || !title.trim()}>
          {pending ? '저장 중…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
