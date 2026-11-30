import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MarkdownPreview } from './MarkdownPreview';
import { isSafeHref } from './parse';

describe('vista previa de Markdown', () => {
  it('renderiza encabezados, listas y énfasis', () => {
    render(<MarkdownPreview source={'# Título\n\n- uno\n- dos\n\nTexto **fuerte** y _suave_.'} />);
    expect(screen.getByRole('heading', { name: 'Título' })).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('fuerte').tagName).toBe('STRONG');
  });

  it('no ejecuta HTML incrustado y lo muestra como texto', () => {
    const { container } = render(
      <MarkdownPreview source={'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
  });

  it('descarta enlaces con esquemas inseguros y protege los permitidos', () => {
    const { container } = render(
      <MarkdownPreview source={'[malo](javascript:alert(1)) y [bueno](https://example.test/a)'} />,
    );
    const links = container.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('https://example.test/a');
    expect(links[0]?.getAttribute('rel')).toContain('noopener');
    expect(isSafeHref('data:text/html,x')).toBe(false);
  });
});
