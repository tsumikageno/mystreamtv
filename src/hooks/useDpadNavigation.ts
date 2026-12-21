import { useEffect } from 'react';
import { findNextFocusableIndex, type DpadDirection } from '../lib/spatialNav';

interface UseDpadNavigationOptions {
  enabled: boolean;
  onEscape?: () => void;
}

const KEY_TO_DIRECTION: Record<string, DpadDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === 'hidden' || style.display === 'none') return false;
  return true;
}

export function useDpadNavigation({ enabled, onEscape }: UseDpadNavigationOptions): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onEscape) {
        onEscape();
        return;
      }

      const direction = KEY_TO_DIRECTION[event.key];
      if (!direction) return;

      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName?.toLowerCase();

      // Let native text input cursor movement work on Left/Right
      if (tag === 'input') {
        const inputType = (active as HTMLInputElement).type;
        if (
          (inputType === 'text' || inputType === 'search') &&
          (direction === 'left' || direction === 'right')
        ) {
          return;
        }
      }

      // Let native select dropdown keyboard controls work when open/focused on Up/Down
      if (tag === 'select' && (direction === 'up' || direction === 'down')) {
        return;
      }

      if (tag === 'textarea') return;

      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]')
      ).filter(isVisibleFocusable);

      if (candidates.length === 0) return;

      const currentIndex = active ? candidates.indexOf(active) : -1;
      const rects = candidates.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      });

      const nextIndex =
        currentIndex === -1
          ? 0
          : findNextFocusableIndex(rects, currentIndex, direction);

      if (nextIndex !== -1 && nextIndex !== currentIndex) {
        event.preventDefault();
        const target = candidates[nextIndex];
        target.focus({ preventScroll: false });
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onEscape]);
}
