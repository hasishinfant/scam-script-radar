import { describe, expect, it } from 'vitest';
import { isChunkLoadError } from '../src/components/ErrorBoundary';

describe('isChunkLoadError', () => {
  it('recognises a missing screen file in Chrome, Safari and Firefox', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/Coach-ab12.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: https://x/assets/Coach-ab12.js'))).toBe(true);
  });

  it('does not treat an ordinary crash as a stale deploy', () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'stage')"))).toBe(false);
  });
});
