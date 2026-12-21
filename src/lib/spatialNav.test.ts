import test from 'node:test';
import assert from 'node:assert/strict';
import { findNextFocusableIndex, type FocusRect } from './spatialNav';

const grid2x2: FocusRect[] = [
  { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 },     // 0: top-left
  { left: 120, top: 0, right: 220, bottom: 100, width: 100, height: 100 },   // 1: top-right
  { left: 0, top: 120, right: 100, bottom: 220, width: 100, height: 100 },   // 2: bottom-left
  { left: 120, top: 120, right: 220, bottom: 220, width: 100, height: 100 }, // 3: bottom-right
];

test('findNextFocusableIndex navigates cleanly across a 2x2 grid', () => {
  assert.equal(findNextFocusableIndex(grid2x2, 0, 'right'), 1);
  assert.equal(findNextFocusableIndex(grid2x2, 0, 'down'), 2);
  assert.equal(findNextFocusableIndex(grid2x2, 3, 'left'), 2);
  assert.equal(findNextFocusableIndex(grid2x2, 3, 'up'), 1);
  assert.equal(findNextFocusableIndex(grid2x2, 0, 'left'), -1);
  assert.equal(findNextFocusableIndex(grid2x2, 0, 'up'), -1);
  assert.equal(findNextFocusableIndex(grid2x2, 3, 'right'), -1);
  assert.equal(findNextFocusableIndex(grid2x2, 3, 'down'), -1);
});

test('findNextFocusableIndex handles empty and out-of-bounds indices safely', () => {
  assert.equal(findNextFocusableIndex([], 0, 'down'), -1);
  assert.equal(findNextFocusableIndex(grid2x2, -1, 'down'), 0);
});
