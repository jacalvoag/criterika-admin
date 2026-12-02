import type { Page } from '@playwright/test';

export const TEXT_SPACING_CSS = `
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p { margin-bottom: 2em !important; }
`;

export async function settle(page: Page) {
  await page.waitForSelector('main h1, main [role="alert"], .auth-card', { timeout: 10_000 });
  await page.waitForLoadState('networkidle');
}

export async function pageOverflow(page: Page) {
  return page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement;
    const width = window.innerWidth;
    const scrollable = (element: Element | null) => {
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth)
          return true;
      }
      return false;
    };
    const culprits: string[] = [];
    for (const element of Array.from(document.body.querySelectorAll('*'))) {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (getComputedStyle(element).position === 'fixed') continue;
      if (element.closest('.visually-hidden')) continue;
      if (rect.right > width + 1 && !scrollable(element.parentElement)) {
        culprits.push(
          `${element.tagName.toLowerCase()}.${String(element.className).split(' ')[0]} (${Math.round(rect.right)}px)`,
        );
      }
    }
    return {
      horizontal: root.scrollWidth > width + 1,
      scrollWidth: root.scrollWidth,
      width,
      culprits: culprits.slice(0, 6),
    };
  });
}

export async function clippedContent(page: Page) {
  return page.evaluate(() => {
    const clipped: string[] = [];
    for (const element of Array.from(document.body.querySelectorAll('*'))) {
      if (element.closest('.visually-hidden')) continue;
      if (/^(input|textarea|select)$/i.test(element.tagName)) continue;
      const style = getComputedStyle(element);
      const hides = /(hidden|clip)/.test(style.overflowX) || /(hidden|clip)/.test(style.overflowY);
      if (!hides) continue;
      if (
        element.scrollWidth > element.clientWidth + 1 ||
        element.scrollHeight > element.clientHeight + 1
      ) {
        clipped.push(`${element.tagName.toLowerCase()}.${String(element.className).split(' ')[0]}`);
      }
    }
    return clipped.slice(0, 6);
  });
}
