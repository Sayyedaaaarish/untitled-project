import "server-only";

/**
 * Keeps the provider calls in order and gives the free tier room to breathe.
 *
 * The free endpoint allows one reply every 45 seconds per network. A tool
 * that makes two calls in a row would otherwise spend its second call
 * waiting for a rejection, and then wait again to retry it.
 *
 * The queue learns the interval the provider actually advertises, so after
 * the first limit the next call waits the right amount of time instead of
 * being wasted.
 *
 * The slot is held until the caller says its call is finished, so a slow
 * provider never has another call pushed in front of it.
 */

type Waiter = {
  resolve: (release: () => void) => void;
};

const queue: Waiter[] = [];
let running = false;
let cooldownUntil = 0;
let lastCallStartedAt = 0;
/** The interval the provider told us about, once it has told us. */
let learnedIntervalMs = 0;

function minIntervalMs(): number {
  const raw = process.env.AI_MIN_INTERVAL_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  // A deployment with a key is not rate limited the same way, so it does not
  // need the gap. The free tier does, and learns the exact number below.
  return process.env.OPENAI_API_KEY || process.env.POLLINATIONS_API_KEY
    ? 0
    : learnedIntervalMs;
}

function now(): number {
  return Date.now();
}

function nextFreeSlot(): number {
  return Math.max(now(), cooldownUntil, lastCallStartedAt + minIntervalMs());
}

/** Hands the slot to the next caller, or marks the queue idle. */
function release(): void {
  const waiter = queue.shift();
  if (!waiter) {
    running = false;
    return;
  }
  running = true;
  lastCallStartedAt = now();
  waiter.resolve(release);
}

/** Starts the next queued call when its slot is free. */
function drain(): void {
  if (running) return;
  const waiter = queue[0];
  if (!waiter) return;

  const delay = Math.max(0, nextFreeSlot() - now());
  if (delay > 0) {
    running = true;
    setTimeout(() => {
      running = false;
      drain();
    }, delay);
    return;
  }

  running = true;
  release();
}

/**
 * Waits for this call's turn.
 *
 * The returned function gives the slot back. It must always be called, or
 * every later call will wait forever.
 */
export function acquireSlot(): Promise<() => void> {
  return new Promise<() => void>((resolve) => {
    queue.push({ resolve });
    drain();
  });
}

/**
 * Holds every later call back for a while.
 *
 * Used when the provider asks for a pause. The length it asks for is the
 * truth, so it is used as given.
 */
export function pushCooldown(seconds: number): void {
  const until = now() + Math.max(0, seconds) * 1000;
  if (until > cooldownUntil) cooldownUntil = until;
  drain();
}

/**
 * The interval the provider itself advertises.
 *
 * The free tier says "1 reply every 45 seconds per network", and its own
 * retry hint sometimes counts down faster than that. The advertised interval
 * is the safe one to wait for.
 */
export function advertisedIntervalSeconds(detail: string): number | undefined {
  const match = detail.match(/every (\d+) seconds/i);
  if (match) return Number.parseInt(match[1], 10);
  return undefined;
}

/**
 * Remembers the interval the provider advertises.
 *
 * After the first limit the queue waits that long between calls, so a call
 * is not spent being turned away.
 */
export function learnIntervalSeconds(detail: string): void {
  const seconds = advertisedIntervalSeconds(detail);
  if (!seconds || seconds <= 0) return;
  learnedIntervalMs = Math.max(learnedIntervalMs, seconds * 1000);
}
