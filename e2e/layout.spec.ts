import { expect, test } from '@playwright/test';
import { mockApi, routes } from './mock-api';
import { clippedContent, pageOverflow, settle, TEXT_SPACING_CSS } from './helpers';

const conditions = [
  { name: '320 px (400 % desde 1280)', viewport: { width: 320, height: 800 }, css: '' },
  { name: '640 px (200 % desde 1280)', viewport: { width: 640, height: 800 }, css: '' },
  { name: 'tablet vertical', viewport: { width: 768, height: 1024 }, css: '' },
  { name: 'tablet horizontal', viewport: { width: 1024, height: 768 }, css: '' },
  {
    name: 'texto al 200 %',
    viewport: { width: 1280, height: 800 },
    css: 'html { font-size: 200% !important; }',
  },
  {
    name: 'espaciado de texto en 320 px',
    viewport: { width: 320, height: 800 },
    css: TEXT_SPACING_CSS,
  },
  {
    name: 'espaciado de texto en escritorio',
    viewport: { width: 1280, height: 800 },
    css: TEXT_SPACING_CSS,
  },
];

for (const condition of conditions) {
  test.describe(condition.name, () => {
    test.use({ viewport: condition.viewport });
    for (const route of routes) {
      test(`${route.name} sin desplazamiento horizontal de página ni recortes`, async ({
        page,
      }) => {
        await mockApi(page);
        await page.goto(route.path);
        await settle(page);
        if (condition.css) await page.addStyleTag({ content: condition.css });
        await page.waitForTimeout(150);
        const overflow = await pageOverflow(page);
        expect(overflow, JSON.stringify(overflow)).toMatchObject({ horizontal: false });
        expect(overflow.culprits, `Desbordan: ${overflow.culprits.join(', ')}`).toEqual([]);
        const clipped = await clippedContent(page);
        expect(clipped, `Recortados: ${clipped.join(', ')}`).toEqual([]);
      });
    }
  });
}
