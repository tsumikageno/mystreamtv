import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from './Button';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface MultiSelectOption {
  value: string;
  label: string;
  prefix?: string;
  keywords?: string;
}

interface MultiSelectDropdownProps {
  id?: string;
  label: string;
  allLabel: string;
  pluralNoun: string;
  searchPlaceholder?: string;
  options: MultiSelectOption[];
  selectedValues: string[];
  onChange: (nextValues: string[]) => void;
  leadingIcon?: React.ReactNode;
  align?: 'left' | 'right';
  compact?: boolean;
  iconOnlyOnMobile?: boolean;
  showChips?: boolean;
  triggerTestId?: string;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  id,
  label,
  allLabel,
  pluralNoun,
  searchPlaceholder = 'Search...',
  options,
  selectedValues,
  onChange,
  leadingIcon,
  align = 'left',
  compact = false,
  iconOnlyOnMobile = false,
  showChips = false,
  triggerTestId,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  const optionByValue = useMemo(() => {
    const map = new Map<string, MultiSelectOption>();
    for (const opt of options) map.set(opt.value, opt);
    return map;
  }, [options]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? options.filter(
          (opt) =>
            opt.label.toLowerCase().includes(q) ||
            opt.value.toLowerCase().includes(q) ||
            (opt.keywords ? opt.keywords.toLowerCase().includes(q) : false)
        )
      : options;

    // Surface already-selected options at the top when not actively searching
    if (q || selectedSet.size === 0) return matched;
    const selected: MultiSelectOption[] = [];
    const rest: MultiSelectOption[] = [];
    for (const opt of matched) {
      if (selectedSet.has(opt.value)) {
        selected.push(opt);
      } else {
        rest.push(opt);
      }
    }
    return [...selected, ...rest];
  }, [options, query, selectedSet]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const toggleValue = (value: string) => {
    if (selectedSet.has(value)) {
      onChange(selectedValues.filter((v) => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const summaryText = useMemo(() => {
    if (selectedValues.length === 0) return allLabel;
    if (selectedValues.length === 1) {
      const match = optionByValue.get(selectedValues[0]);
      if (match) {
        return match.prefix ? `${match.prefix} ${match.label}` : match.label;
      }
      return selectedValues[0];
    }
    return `${selectedValues.length} ${pluralNoun}`;
  }, [selectedValues, optionByValue, allLabel, pluralNoun]);

  return (
    <div ref={containerRef} className={`relative ${compact ? 'shrink-0' : 'w-full sm:w-[280px]'}`}>
      <Button
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-testid={triggerTestId}
        data-tv-focusable="true"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-11 w-full rounded-xl border text-left flex items-center justify-between gap-2 transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          selectedValues.length > 0
            ? 'border-[#06B6D4]/50 text-[#FFFFFF]'
            : 'border-[#262626] text-[#FFFFFF] hover:border-[#3A3A3A]'
        } ${
          compact
            ? iconOnlyOnMobile
              ? 'h-11 w-11 rounded-full px-2 sm:w-auto sm:max-w-[210px] sm:rounded-xl sm:px-3.5 text-xs sm:text-sm font-medium'
              : 'px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium max-w-[138px] sm:max-w-[210px]'
            : 'px-3.5 text-sm font-medium'
        }`}
        variant="secondary"
        size="md"
      >
        <span className="flex items-center gap-2 min-w-0">
          {leadingIcon && (
            <span className={`text-[#A1A1AA] shrink-0 ${iconOnlyOnMobile ? 'inline-flex sm:hidden' : 'hidden sm:inline-flex'}`} aria-hidden="true">
              {leadingIcon}
            </span>
          )}
          <span className={iconOnlyOnMobile ? "hidden sm:inline truncate" : "truncate"}>{summaryText}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#A1A1AA] shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#22D3EE]' : ''
          }`}
          aria-hidden="true"
        />
      </Button>

      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute top-[calc(100%+8px)] z-50 w-72 sm:w-80 rounded-2xl bg-[#111111] border border-[#262626] shadow-2xl shadow-black/70 overflow-hidden ${
            align === 'right' ? 'right-0' : 'left-0 sm:left-auto sm:right-0'
          }`}
        >
          {/* Search */}
          <div className="p-2.5 border-b border-[#262626]">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#1A1A1A] border border-[#262626] text-sm text-[#FFFFFF] placeholder:text-[#A1A1AA]/70 focus:outline-none focus:border-[#06B6D4]"
              />
            </div>
          </div>

          {/* All / Clear header row */}
          <div className="px-2.5 py-2 border-b border-[#262626] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onChange([])}
              className={`inline-flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedValues.length === 0
                  ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                  : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded flex items-center justify-center border ${
                  selectedValues.length === 0
                    ? 'bg-[#06B6D4] border-[#06B6D4] text-[#000000]'
                    : 'border-[#3A3A3A] bg-[#1A1A1A]'
                }`}
              >
                {selectedValues.length === 0 && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              {allLabel}
            </button>

            {selectedValues.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="px-2 py-1 rounded-lg text-xs font-medium text-[#22D3EE] hover:bg-[#06B6D4]/10 transition-colors cursor-pointer"
              >
                Clear ({selectedValues.length})
              </button>
            )}
          </div>

          {/* Options list */}
          <div
            role="listbox"
            aria-multiselectable="true"
            className="max-h-64 overflow-y-auto p-1.5 space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-[#A1A1AA]">
                No matches for &ldquo;{query.trim()}&rdquo;
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedSet.has(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleValue(opt.value)}
                    className={`w-full px-2.5 py-2 rounded-lg text-sm flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#06B6D4]/15 text-[#FFFFFF]'
                        : 'text-[#FFFFFF]/90 hover:bg-[#1A1A1A]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded shrink-0 flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#06B6D4] border-[#06B6D4] text-[#000000]'
                          : 'border-[#3A3A3A] bg-[#1A1A1A]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">
                      {opt.prefix ? `${opt.prefix} ` : ''}
                      {opt.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {showChips && selectedValues.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5" data-testid={`${triggerTestId || id}-chips`}>
          {selectedValues.map((val) => {
            const match = optionByValue.get(val);
            const chipLabel = match
              ? `${match.prefix ? `${match.prefix} ` : ''}${match.label}`
              : val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => onChange(selectedValues.filter((v) => v !== val))}
                aria-label={`Remove ${match ? match.label : val}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#06B6D4]/12 border border-[#06B6D4]/30 hover:bg-[#06B6D4]/20 text-xs font-medium text-[#22D3EE] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>{chipLabel}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
