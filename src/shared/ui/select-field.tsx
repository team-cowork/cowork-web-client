import { type Ref, type SelectHTMLAttributes, useId } from 'react';

import { ChevronDownIcon } from '@team-cowork/design-system';

import { cn } from '@/shared/lib/cn';

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  ref?: Ref<HTMLSelectElement>;
}

/**
 * 디자인 시스템 TextField와 같은 픽셀 테두리를 두른 기본 select.
 * 디자인 시스템에 선택 상자가 생기면 그것으로 바꾼다.
 */
export function SelectField({
  label,
  id,
  className,
  children,
  ref,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label
          htmlFor={selectId}
          className="typography-label-x-small text-on-surface-variant"
        >
          {label}
        </label>
      )}
      <span className="relative block bg-outline p-px transition-colors pixel-notch focus-within:bg-primary not-focus-within:hover:bg-on-surface-variant/60 has-[:disabled]:opacity-40">
        <select
          ref={ref}
          id={selectId}
          className="block h-[46px] w-full cursor-pointer appearance-none border-0 bg-surface pr-10 pl-4 typography-subtext-large text-on-surface outline-none pixel-notch focus:shadow-[inset_0_0_0_2px_var(--cowork-semantic-primary-container)] disabled:cursor-not-allowed"
          {...props}
        >
          {children}
        </select>
        <ChevronDownIcon
          size={16}
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-on-surface-variant"
        />
      </span>
    </div>
  );
}
