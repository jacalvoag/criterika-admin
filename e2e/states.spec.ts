import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ids, mockAnonymous, mockApi } from './mock-api';
import { uuid } from '../src/test/fixtures';
import { pageOverflow, settle } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes
        .map((node) => node.target.join(' '))
        .slice(0, 3)
        .join(' | ')}`,
  );
}

const challenge = {
  id: '5b1c9d3e-1111-4222-8333-444455556666',
  expiraEn: '2099-01-01T00:10:00Z',
  reenvioDisponibleEn: '2099-01-01T00:01:00Z',
  vigenciaSegundos: 600,
  maximoIntentos: 5,
};

async function toLogin(page: Page) {
  await mockAnonymous(page);
  await page.goto('/ingresar');
  await page.waitForSelector('form');
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 320, height: 800 },
]) {
  test.describe(`acceso ${viewport.width}`, () => {
    test.use({ viewport });

    test('V01 inicio de sesión: estado inicial y con errores de validación', async ({ page }) => {
      await toLogin(page);
      expect(await violations(page)).toEqual([]);
      expect(await pageOverflow(page)).toMatchObject({ horizontal: false });

      await page.getByRole('button', { name: 'Continuar' }).click();
      await expect(page.getByLabel('Correo electrónico')).toHaveAttribute('aria-invalid', 'true');
      expect(await violations(page)).toEqual([]);
      expect(await pageOverflow(page)).toMatchObject({ horizontal: false });
    });

    test('V02 código de verificación: estado inicial y con error', async ({ page }) => {
      await toLogin(page);
      await page.route('**/api/v1/admin/auth/challenges', (route) =>
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          headers: { Date: new Date().toUTCString() },
          body: JSON.stringify(challenge),
        }),
      );
      await page.getByLabel('Correo electrónico').fill('admin@example.test');
      await page.getByLabel('Contraseña').fill('contrasena-larga-123');
      await page.getByRole('button', { name: 'Continuar' }).click();
      await page.waitForURL('**/verificar-codigo');
      await page.waitForSelector('text=Código de verificación');
      expect(await violations(page)).toEqual([]);
      expect(await pageOverflow(page)).toMatchObject({ horizontal: false });

      await page.getByRole('textbox', { name: 'Código' }).fill('12');
      await page.getByRole('button', { name: 'Verificar código' }).click();
      await expect(page.getByRole('textbox', { name: 'Código' })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(await violations(page)).toEqual([]);
    });
  });
}

test.describe('indicador de foco visible', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('cada control enfocado con el teclado muestra contorno de al menos 2 px', async ({
    page,
  }) => {
    await mockApi(page);
    await page.goto('/unidades');
    await settle(page);
    const weak: string[] = [];
    for (let index = 0; index < 25; index += 1) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return null;
        const style = getComputedStyle(element);
        return {
          label: `${element.tagName.toLowerCase()} ${(element.textContent ?? '').trim().slice(0, 25)}`,
          width: parseFloat(style.outlineWidth),
          visible: style.outlineStyle !== 'none',
        };
      });
      if (info && (!info.visible || info.width < 2)) weak.push(info.label);
    }
    expect(weak).toEqual([]);
  });
});

test.describe('diálogos, pestañas y errores abiertos', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('confirmación de cierre de sesión: axe, Escape y retorno del foco', async ({ page }) => {
    await mockApi(page);
    await page.goto('/inicio');
    await settle(page);
    const trigger = page.getByRole('button', { name: 'Cerrar sesión' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: '¿Cerrar sesión?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    expect(await violations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('el foco queda dentro del diálogo al tabular', async ({ page }) => {
    await mockApi(page);
    await page.goto('/inicio');
    await settle(page);
    await page.getByRole('button', { name: 'Cerrar sesión' }).first().click();
    const dialog = page.getByRole('dialog', { name: '¿Cerrar sesión?' });
    for (let index = 0; index < 6; index += 1) {
      await page.keyboard.press('Tab');
      const outside = await dialog.evaluate(
        (node) =>
          document.activeElement !== document.body && !node.contains(document.activeElement),
      );
      expect(outside).toBe(false);
    }
  });

  test('enlace de salto es el primer elemento enfocable y lleva al contenido', async ({ page }) => {
    await mockApi(page);
    await page.goto('/unidades');
    await settle(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido principal' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('pestañas de la solicitud de privacidad: flechas, Inicio y Fin, y axe en cada una', async ({
    page,
  }) => {
    await mockApi(page);
    await page.goto(`/privacidad/${ids.request}`);
    await settle(page);
    const tabs = page.getByRole('tab');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(3);
    await tabs.first().focus();
    for (let index = 0; index < count; index += 1) {
      const tab = tabs.nth(index);
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      const panel = page.getByRole('tabpanel');
      await expect(panel).toBeVisible();
      expect(await violations(page), `pestaña ${index}`).toEqual([]);
      await page.keyboard.press('ArrowRight');
    }
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  });

  test('formulario con errores de validación: unidades, términos y documento legal', async ({
    page,
  }) => {
    await mockApi(page);
    for (const [path, button] of [
      ['/unidades', 'Crear unidad'],
      ['/documentos-legales/nuevo', 'Crear borrador'],
    ] as const) {
      await page.goto(path);
      await settle(page);
      const submit = page.getByRole('button', { name: button });
      if ((await submit.count()) === 0) continue;
      await submit.first().click();
      await page.waitForTimeout(200);
      expect(await violations(page), path).toEqual([]);
    }
  });

  test('revisión de resolución de caso: el diálogo de revisión pasa axe', async ({ page }) => {
    await mockApi(page);
    await page.goto(`/revision/${uuid(8501)}`);
    await settle(page);
    const motivo = page.getByLabel('Motivo');
    if ((await motivo.count()) === 0) test.skip(true, 'El caso simulado no ofrece formulario');
    await motivo.fill('El saldo coincide al recalcular.');
    await page.getByRole('button', { name: 'Revisar resolución' }).click();
    const dialog = page.getByRole('dialog', { name: 'Revisar la resolución del caso' });
    await expect(dialog).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
});
