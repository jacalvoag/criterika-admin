import { describe, expect, it } from 'vitest';
import { planServerIssues, type ServerFieldMap } from './server-paths';

const map: ServerFieldMap = [
  'nombre',
  { server: 'finalidades', form: 'finalidades.root' },
  { server: 'finalidades.*.id', form: 'finalidades.*.purposeId' },
  { server: 'finalidades.*.descripcion', form: 'finalidades.*.descripcion' },
  { server: 'ids.*', form: 'lista' },
];

const issue = (path: string, message = 'Mensaje.') => ({ path, code: 'X', message });

describe('planServerIssues', () => {
  it('asocia un campo simple', () => {
    expect(planServerIssues([issue('nombre')], map).matched).toEqual([
      { formPath: 'nombre', message: 'Mensaje.' },
    ]);
  });

  it('conserva índice y propiedad en campos anidados con nombre distinto', () => {
    const plan = planServerIssues([issue('finalidades.1.id', 'Repetida.')], map);
    expect(plan.matched).toEqual([{ formPath: 'finalidades.1.purposeId', message: 'Repetida.' }]);
    expect(plan.unmatched).toEqual([]);
  });

  it('asocia el segundo elemento de un arreglo sin tocar el primero', () => {
    const plan = planServerIssues([issue('finalidades.1.descripcion')], map);
    expect(plan.matched.map((item) => item.formPath)).toEqual(['finalidades.1.descripcion']);
  });

  it('asocia el error del grupo completo al grupo', () => {
    expect(planServerIssues([issue('finalidades')], map).matched[0]?.formPath).toBe(
      'finalidades.root',
    );
  });

  it('puede colapsar elementos de lista en un solo campo', () => {
    expect(planServerIssues([issue('ids.3')], map).matched[0]?.formPath).toBe('lista');
  });

  it('conserva las rutas desconocidas y las rutas anidadas sin regla', () => {
    const plan = planServerIssues(
      [issue('otro'), issue('nombre.extra'), issue('finalidades.x.id')],
      map,
    );
    expect(plan.matched).toEqual([]);
    expect(plan.unmatched.map((item) => item.path)).toEqual([
      'otro',
      'nombre.extra',
      'finalidades.x.id',
    ]);
  });

  it('separa errores reconocidos de no reconocidos', () => {
    const plan = planServerIssues([issue('nombre'), issue('desconocido')], map);
    expect(plan.matched).toHaveLength(1);
    expect(plan.unmatched).toHaveLength(1);
  });
});
