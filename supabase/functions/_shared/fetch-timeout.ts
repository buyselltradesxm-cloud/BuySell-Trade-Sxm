// Every outside call (Stripe, PayPal, Apple, Google, Resend, AI, our own REST API) gets a time limit,
// so a slow provider fails fast instead of holding the function until the platform kills it.
// A call that passes its own signal keeps it. Import first in each function: import "../_shared/fetch-timeout.ts";
export const FETCH_TIMEOUT_MS = 20000;

export function withTimeout(base: typeof fetch, ms: number): typeof fetch {
  return (input, init) => base(input, init?.signal ? init : { ...init, signal: AbortSignal.timeout(ms) });
}

globalThis.fetch = withTimeout(globalThis.fetch, FETCH_TIMEOUT_MS);
