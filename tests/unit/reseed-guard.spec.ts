import { expect, test } from '@playwright/test';
import { guardApplies, msUntilSafeStart } from '../../fixtures/reseed-guard';

const at = (time: string) => new Date(`2026-01-01T${time}Z`);

test('starts immediately outside the reset window', () => {
  expect(msUntilSafeStart(at('10:05:00'))).toBe(0);
  expect(msUntilSafeStart(at('10:30:00'))).toBe(0);
  expect(msUntilSafeStart(at('10:56:59'))).toBe(0);
});

test('waits until hh:05 of the next hour when started from hh:57', () => {
  expect(msUntilSafeStart(at('10:57:00'))).toBe(8 * 60_000);
  expect(msUntilSafeStart(at('10:59:30'))).toBe(5 * 60_000 + 30_000);
});

test('waits until hh:05 of the same hour when started just after the reset', () => {
  expect(msUntilSafeStart(at('11:00:00'))).toBe(5 * 60_000);
  expect(msUntilSafeStart(at('11:04:59'))).toBe(1_000);
});

test('waits across midnight', () => {
  expect(msUntilSafeStart(new Date('2026-01-01T23:58:00Z'))).toBe(7 * 60_000);
});

test('applies only to the public demo and can be switched off', () => {
  const localSite = 'http://localhost:4200';
  const localApi = 'http://localhost:8000';
  expect(guardApplies({})).toBe(true);
  expect(guardApplies({ BASE_URL: 'https://practicesoftwaretesting.com', API_URL: localApi })).toBe(true);
  expect(guardApplies({ BASE_URL: 'https://notpracticesoftwaretesting.com', API_URL: localApi })).toBe(false);
  expect(guardApplies({ BASE_URL: localSite, API_URL: 'https://api.practicesoftwaretesting.com' })).toBe(true);
  expect(guardApplies({ BASE_URL: localSite })).toBe(true);
  expect(guardApplies({ BASE_URL: localSite, API_URL: localApi })).toBe(false);
  expect(guardApplies({ RESEED_GUARD: 'off' })).toBe(false);
});
