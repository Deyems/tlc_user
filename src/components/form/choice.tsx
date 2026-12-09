"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** Single-choice pills, laid out as a responsive grid. Native radios underneath. */
export function RadioPills({
  name,
  options,
  value,
  onChange,
  onBlur,
  invalid,
  columns = "grid-cols-2 sm:grid-cols-3",
}: {
  name: string;
  options: readonly string[];
  value?: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  columns?: string;
}) {
  return (
    <div className={`grid gap-2 ${columns}`}>
      {options.map((opt) => {
        const checked = value === opt;
        return (
          <label
            key={opt}
            className={`relative flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition select-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
              checked
                ? "border-pine-700 bg-pine-700 text-white shadow-sm"
                : invalid
                  ? "border-berry-500/60 bg-white text-ink hover:border-berry-500"
                  : "border-stone-300 bg-white text-ink hover:border-pine-400 hover:bg-pine-50/50"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={opt}
              checked={checked}
              onChange={() => onChange(opt)}
              onBlur={onBlur}
              className="sr-only"
            />
            {opt}
          </label>
        );
      })}
    </div>
  );
}

/** Large selectable card used for packages. */
export function RadioCards<T extends string>({
  name,
  options,
  value,
  onChange,
  onBlur,
  invalid,
}: {
  name: string;
  options: readonly { value: T; title: ReactNode; description: ReactNode; meta?: ReactNode }[];
  value?: string;
  onChange: (v: T) => void;
  onBlur?: () => void;
  invalid?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {options.map((opt) => {
        const checked = value === opt.value;
        return (
          <label
            key={opt.value}
            className={`relative flex cursor-pointer flex-col rounded-2xl border bg-white p-4 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20 ${
              checked
                ? "border-pine-700 ring-1 ring-pine-700"
                : invalid
                  ? "border-berry-500/60"
                  : "border-stone-300 hover:border-pine-400"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={checked}
              onChange={() => onChange(opt.value)}
              onBlur={onBlur}
              className="sr-only"
            />
            <span className="flex items-center justify-between gap-2">
              <span className="font-display text-lg font-semibold">{opt.title}</span>
              <span
                className={`inline-flex size-5 items-center justify-center rounded-full border transition ${
                  checked ? "border-pine-700 bg-pine-700 text-white" : "border-stone-300"
                }`}
              >
                {checked && <Check className="size-3" strokeWidth={3} aria-hidden />}
              </span>
            </span>
            {opt.meta && <span className="mt-0.5 text-xs font-medium text-pine-700">{opt.meta}</span>}
            <span className="mt-2 text-[13px] leading-relaxed text-stone-600">{opt.description}</span>
          </label>
        );
      })}
    </div>
  );
}

/** Checkbox presented as a card with an icon. */
export function ToggleCard({
  checked,
  onChange,
  icon,
  title,
  description,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white transition ${
        checked ? "border-pine-700 ring-1 ring-pine-700" : "border-stone-300 hover:border-pine-400"
      }`}
    >
      <label className="flex cursor-pointer items-start gap-3.5 p-4 has-[:focus-visible]:rounded-2xl has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pine-600/20">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <span
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition ${
            checked ? "bg-pine-700 text-white" : "bg-pine-50 text-pine-700"
          }`}
          aria-hidden
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-ink">{title}</span>
          {description && <span className="mt-0.5 block text-[13px] text-stone-500">{description}</span>}
        </span>
        <span
          className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-md border transition ${
            checked ? "border-pine-700 bg-pine-700 text-white" : "border-stone-300 bg-white"
          }`}
          aria-hidden
        >
          {checked && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </label>
      {checked && children && <div className="border-t border-stone-200 px-4 pt-3 pb-4">{children}</div>}
    </div>
  );
}
