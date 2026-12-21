export type DpadDirection = 'up' | 'down' | 'left' | 'right';

export interface FocusRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/**
 * Pure 2D spatial navigation solver for TV remote / D-pad arrow keys.
 * Returns the index of the best target rect in `direction`, or -1 if none qualifies.
 */
export function findNextFocusableIndex(
  rects: FocusRect[],
  currentIndex: number,
  direction: DpadDirection
): number {
  if (currentIndex < 0 || currentIndex >= rects.length) {
    return rects.length > 0 ? 0 : -1;
  }

  const current = rects[currentIndex];
  const cx = current.left + current.width / 2;
  const cy = current.top + current.height / 2;

  let bestIndex = -1;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 0; i < rects.length; i += 1) {
    if (i === currentIndex) continue;
    const target = rects[i];
    if (target.width <= 0 || target.height <= 0) continue;

    const tx = target.left + target.width / 2;
    const ty = target.top + target.height / 2;

    const dx = tx - cx;
    const dy = ty - cy;

    let isCandidate = false;
    let primaryDist = 0;
    let crossDist = 0;

    switch (direction) {
      case 'left':
        isCandidate = tx < cx - 4;
        primaryDist = Math.abs(dx);
        crossDist = Math.abs(dy);
        break;
      case 'right':
        isCandidate = tx > cx + 4;
        primaryDist = Math.abs(dx);
        crossDist = Math.abs(dy);
        break;
      case 'up':
        isCandidate = ty < cy - 4;
        primaryDist = Math.abs(dy);
        crossDist = Math.abs(dx);
        break;
      case 'down':
        isCandidate = ty > cy + 4;
        primaryDist = Math.abs(dy);
        crossDist = Math.abs(dx);
        break;
    }

    if (!isCandidate) continue;

    // Heavily favor elements aligned along the axis of travel
    const score = primaryDist + crossDist * 2.4;
    if (score < bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  return bestIndex;
}
