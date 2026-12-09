"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * Searchable single-select for long lists (TLC centres, countries).
 * Keyboard: type to filter, ↑/↓ to move, Enter to choose, Esc to close.
 */
export function Combobox({
  id,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  searchPlaceholder = "Type to search…",
  invalid,
  describedBy,
  pinned,
  emptyText = "No matches",
}: {
  id: string;
  value?: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  options: readonly string[];
  placeholder: string;
  searchPlaceholder?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Option always shown at the end of the list, whatever the query. */
  pinned?: string;
  emptyText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const base = options.filter((o) => o !== pinned);
    const matches = q ? base.filter((o) => normalize(o).includes(q)) : base;
    // Rank "starts with" matches first so typing "Ab" surfaces Abuja before Lagos, Badagry.
    if (q) matches.sort((a, b) => Number(!normalize(a).startsWith(q)) - Number(!normalize(b).startsWith(q)));
    return pinned ? [...matches, pinned] : matches;
  }, [options, pinned, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, onBlur]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const openList = () => {
    setQuery("");
    const idx = value ? options.indexOf(value) : -1;
    setActive(Math.max(0, idx));
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const choose = (opt: string) => {
    onChange(opt);
    setOpen(false);
    onBlur?.();
    triggerRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
      onBlur?.();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            openList();
          }
        }}
        className="input-base flex items-center justify-between gap-2 text-left"
      >
        <span className={`truncate ${value ? "" : "text-stone-400"}`}>{value || placeholder}</span>
        <ChevronDown className={`size-4 shrink-0 text-stone-500 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl shadow-pine-950/10">
          <div className="flex items-center gap-2 border-b border-stone-200 px-3">
            <Search className="size-4 shrink-0 text-stone-400" aria-hidden />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${listId}-${active}` : undefined}
              aria-autocomplete="list"
              aria-label={searchPlaceholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent py-3 text-[15px] outline-none placeholder:text-stone-400"
            />
          </div>
          <ul ref={listRef} id={listId} role="listbox" className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
            {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-stone-500">{emptyText}</li>}
            {filtered.map((opt, i) => {
              const selected = opt === value;
              const isPinned = opt === pinned;
              return (
                <li
                  key={opt}
                  id={`${listId}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(opt)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[15px] ${
                    i === active ? "bg-pine-50 text-pine-900" : "text-ink"
                  } ${isPinned ? "mt-1 border-t border-stone-100 font-medium text-pine-700" : ""}`}
                >
                  <span className="truncate">{opt}</span>
                  {selected && <Check className="size-4 shrink-0 text-pine-700" aria-hidden />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
