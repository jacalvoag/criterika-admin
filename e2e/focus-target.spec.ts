import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockApi, routes } from './mock-api';
import { settle } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function obscuredFocus(page: Page, presses: number) {
  const failures: string[] = [];
  for (let index = 0; index < presses; index += 1) {
    await page.keyboard.press('Tab');
    const result = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const x = Math.min(Math.max(rect.left + rect.width / 2, 0), window.innerWidth - 1);
      const y = Math.min(Math.max(rect.top + rect.height / 2, 0), window.innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      const visible =
        top === element ||
        (top !== null && element.contains(top)) ||
        (top !== null &&
          top.contains(element) &&
          getComputedStyle(top).position !== 'sticky' &&
          getComputedStyle(top).position !== 'fixed');
      const label = `${element.tagName.toLowerCase()} "${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 30)}"`;
      return {
        visible,
        label,
        covering: top
          ? `${top.tagName.toLowerCase()}.${String(top.className).split(' ')[0]}`
          : 'nada',
      };
    });
    if (result && !result.visible) failures.push(`${result.label} cubierto por ${result.covering}`);
  }
  return failures;
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 320, height: 640 },
]) {
  test.describe(`foco no oculto ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });
    for (const route of routes) {
      test(route.name, async ({ page }) => {
        await mockApi(page);
        await page.goto(route.path);
        await settle(page);
        const failures = await obscuredFocus(page, 60);
        expect(failures).toEqual([]);
      });
    }
  });
}

test.describe('tamaño de objetivo 24x24', () => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 320, height: 800 },
  ]) {
    test.describe(`${viewport.width}`, () => {
      test.use({ viewport });
      for (const route of routes) {
        test(route.name, async ({ page }) => {
          await mockApi(page);
          await page.goto(route.path);
          await settle(page);
          const small = await page.evaluate(() => {
            const out: string[] = [];
            const selector =
              'a[href], button, input:not([type=hidden]), select, textarea, [role=tab], [role=button]';
            for (const element of Array.from(document.querySelectorAll(selector))) {
              if (element.closest('.visually-hidden')) continue;
              const style = getComputedStyle(element);
              if (style.display === 'inline' && element.tagName === 'A') continue;
              const rect = element.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) continue;
              if (rect.width < 24 || rect.height < 24) {
                out.push(
                  `${element.tagName.toLowerCase()} ${Math.round(rect.width)}x${Math.round(rect.height)} "${(element.textContent ?? '').trim().slice(0, 25)}"`,
                );
              }
            }
            return out;
          });
          expect(small).toEqual([]);
        });
      }
    });
  }
});

test.describe('axe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const route of routes) {
    test(route.name, async ({ page }) => {
      await mockApi(page);
      await page.goto(route.path);
      await settle(page);
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        results.violations.map(
          (violation) =>
            `${violation.id}: ${violation.nodes
              .map((node) => node.target.join(' '))
              .slice(0, 3)
              .join(' | ')}`,
        ),
      ).toEqual([]);
    });
  }
});
