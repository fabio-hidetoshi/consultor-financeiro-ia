import { afterEach, describe, expect, it, vi } from "vitest";
import { isRateLimited } from "./rate-limit";

// Each test uses its own key so they don't interfere via the module-level
// in-memory store.
let keyCounter = 0;
function uniqueKey() {
  return `test-user-${keyCounter++}`;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("isRateLimited", () => {
  it("allows requests up to the limit", () => {
    const key = uniqueKey();
    for (let i = 0; i < 5; i++) {
      expect(isRateLimited(key, 5)).toBe(false);
    }
  });

  it("blocks requests once the limit is exceeded", () => {
    const key = uniqueKey();
    for (let i = 0; i < 5; i++) isRateLimited(key, 5);
    expect(isRateLimited(key, 5)).toBe(true);
  });

  it("tracks separate keys independently", () => {
    const keyA = uniqueKey();
    const keyB = uniqueKey();
    for (let i = 0; i < 5; i++) isRateLimited(keyA, 5);
    expect(isRateLimited(keyA, 5)).toBe(true);
    expect(isRateLimited(keyB, 5)).toBe(false);
  });

  it("resets the count after the window elapses", () => {
    vi.useFakeTimers();
    const key = uniqueKey();
    for (let i = 0; i < 5; i++) isRateLimited(key, 5);
    expect(isRateLimited(key, 5)).toBe(true);

    vi.advanceTimersByTime(61_000);

    expect(isRateLimited(key, 5)).toBe(false);
  });
});
