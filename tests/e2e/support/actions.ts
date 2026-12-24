import { expect, type Page } from '@playwright/test';

const delays = new WeakMap<Page, { ms: number }>();

export async function delayActions(page: Page, ms: number) {
  const current = delays.get(page);
  if (current) {
    current.ms = ms;
    return;
  }
  if (ms <= 0) return;
  const state = { ms };
  delays.set(page, state);
  await page.route('http://localhost:3000/**', async (route) => {
    if (route.request().method() === 'POST' && state.ms > 0) {
      await new Promise((resolve) => setTimeout(resolve, state.ms));
    }
    await route.continue();
  });
}

export const configuredDelay = () => Number(process.env.E2E_ACTION_DELAY_MS ?? 0);

export async function submitExpectingErrors(page: Page, name = 'Lưu') {
  const button = page.getByRole('button', { name, exact: true }).filter({ visible: true });
  const response = page.waitForResponse((r) => r.request().method() === 'POST');
  await button.click();
  await response;
  await expect(button).toBeEnabled();
}

export async function chooseSlot(page: Page, date?: string) {
  const days = page.locator(date ? `input[name="day"][value="${date}"]` : 'input[name="day"]:not([disabled])');
  await days.filter({ visible: true }).last().check();
  const slot = page.locator('input[name="slot"]:not([disabled])').filter({ visible: true }).last();
  await slot.check();
  return (await slot.getAttribute('value'))!;
}
