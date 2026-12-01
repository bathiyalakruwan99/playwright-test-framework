// The public Toolshop demo deletes and recreates its data every hour at about hh:00 UTC.
// A run that overlaps that reset loses its users, carts and products and fails in several places at once.
// This global setup waits until the reset window has passed before any test starts. It only delays the start;
// it never retries or hides a failure. Set RESEED_GUARD=off to disable it, e.g. against a local copy.

const WINDOW_START_MINUTE = 57; // a full run takes about 1.5 minutes, so do not start just before the hour
const WINDOW_END_MINUTE = 5; // requests were still hanging 2.5 minutes after the reset

/** Milliseconds to wait before starting, given the current time. 0 means start now. */
export function msUntilSafeStart(now: Date): number {
  const minute = now.getUTCMinutes();
  if (minute >= WINDOW_END_MINUTE && minute < WINDOW_START_MINUTE) return 0;

  const safe = new Date(now);
  safe.setUTCMinutes(WINDOW_END_MINUTE, 0, 0);
  if (minute >= WINDOW_START_MINUTE) safe.setUTCHours(safe.getUTCHours() + 1);
  return safe.getTime() - now.getTime();
}

export function guardApplies(env: NodeJS.ProcessEnv): boolean {
  if (env.RESEED_GUARD === 'off') return false;
  const publicDomain = 'practicesoftwaretesting.com';
  return [
    env.BASE_URL ?? `https://${publicDomain}`,
    env.API_URL ?? `https://api.${publicDomain}`,
  ].some((target) => {
    const { hostname } = new URL(target);
    return hostname === publicDomain || hostname.endsWith(`.${publicDomain}`);
  });
}

export default async function reseedGuard(): Promise<void> {
  if (!guardApplies(process.env)) return;
  const wait = msUntilSafeStart(new Date());
  if (wait === 0) return;
  console.log(`Public demo resets at hh:00 UTC; waiting ${Math.ceil(wait / 1000)} s before starting the tests.`);
  await new Promise((resolve) => setTimeout(resolve, wait));
}
