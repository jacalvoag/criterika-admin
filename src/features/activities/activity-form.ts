import { z } from 'zod';
import type { ServerFieldMap } from '@/shared/forms/server-paths';
import type { Schema } from '@/api/types';

export const ACTIVITY_TYPES = [
  'MEMORAMA',
  'PREGUNTAS',
  'SOPA_LETRAS',
  'CRUCIGRAMA',
  'RELACIONAR',
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const activityTypeLabels: Record<ActivityType, string> = {
  MEMORAMA: 'Memorama',
  PREGUNTAS: 'Preguntas',
  SOPA_LETRAS: 'Sopa de letras',
  CRUCIGRAMA: 'Crucigrama',
  RELACIONAR: 'Relacionar',
};

export const activityTypeOptions = ACTIVITY_TYPES.map((value) => ({
  value,
  label: activityTypeLabels[value],
}));

export function activityTypeLabel(tipo: string) {
  return activityTypeLabels[tipo as ActivityType] ?? tipo;
}

export type PairForm = { itemId: string; izquierda: string; derecha: string };
export type OptionForm = { itemId: string; texto: string };
export type QuestionForm = {
  itemId: string;
  enunciado: string;
  opciones: OptionForm[];
  opcionCorrectaId: string;
  explicacion: string;
  pista: string;
};
export type WordForm = { itemId: string; palabra: string; pista: string };

export type ActivityForm = {
  tipo: ActivityType;
  instrucciones: string;
  memorama: PairForm[];
  relacionar: PairForm[];
  preguntas: QuestionForm[];
  palabras: WordForm[];
  tablero: { filas: number; columnas: number };
  erroresPorPareja: number;
  porcentajeMinimo: number;
  comprobaciones: number;
  erroresPermitidos: number;
};

const newId = () => crypto.randomUUID();

export const emptyPair = (): PairForm => ({ itemId: newId(), izquierda: '', derecha: '' });
export const emptyOption = (): OptionForm => ({ itemId: newId(), texto: '' });
export const emptyWord = (): WordForm => ({ itemId: newId(), palabra: '', pista: '' });
export const emptyQuestion = (): QuestionForm => {
  const options = [emptyOption(), emptyOption()];
  return {
    itemId: newId(),
    enunciado: '',
    opciones: options,
    opcionCorrectaId: options[0]?.itemId ?? '',
    explicacion: '',
    pista: '',
  };
};

export function emptyActivityForm(tipo: ActivityType = 'MEMORAMA'): ActivityForm {
  return {
    tipo,
    instrucciones: '',
    memorama: [emptyPair(), emptyPair()],
    relacionar: [emptyPair(), emptyPair()],
    preguntas: [emptyQuestion()],
    palabras: [emptyWord(), emptyWord()],
    tablero: { filas: 10, columnas: 10 },
    erroresPorPareja: 2,
    porcentajeMinimo: 80,
    comprobaciones: 3,
    erroresPermitidos: 3,
  };
}

const text = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Máximo ${max} caracteres.`);

const int = (min: number, max: number) =>
  z
    .number({ error: 'Escribe un número.' })
    .int('Escribe un número entero.')
    .min(min, `Mínimo ${min}.`)
    .max(max, `Máximo ${max}.`);

const pair = (max: number) =>
  z.object({
    itemId: z.string(),
    izquierda: text(max, 'Escribe el texto.'),
    derecha: text(max, 'Escribe el texto.'),
  });

const word = z.object({
  itemId: z.string(),
  palabra: z
    .string()
    .trim()
    .min(2, 'Mínimo 2 caracteres.')
    .max(60, 'Máximo 60 caracteres.')
    .regex(/^[\p{L}]+$/u, 'Usa solo letras, sin espacios ni números.'),
  pista: text(2000, 'Escribe la pista.'),
});

const board = z.object({ filas: int(2, 20), columnas: int(2, 20) });

const question = z
  .object({
    itemId: z.string(),
    enunciado: text(2000, 'Escribe el enunciado.'),
    opciones: z
      .array(z.object({ itemId: z.string(), texto: text(500, 'Escribe la opción.') }))
      .min(2, 'Mínimo 2 opciones.')
      .max(6, 'Máximo 6 opciones.'),
    opcionCorrectaId: z.string(),
    explicacion: text(2000, 'Escribe la explicación.'),
    pista: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  })
  .refine((value) => value.opciones.some((option) => option.itemId === value.opcionCorrectaId), {
    path: ['opcionCorrectaId'],
    message: 'Elige la opción correcta.',
  });

const byType = {
  MEMORAMA: z.object({
    memorama: z.array(pair(300)).min(2, 'Mínimo 2 parejas.').max(12, 'Máximo 12 parejas.'),
    erroresPorPareja: int(1, 5),
  }),
  RELACIONAR: z.object({
    relacionar: z.array(pair(500)).min(2, 'Mínimo 2 parejas.').max(12, 'Máximo 12 parejas.'),
    erroresPermitidos: int(1, 20),
  }),
  PREGUNTAS: z.object({
    preguntas: z.array(question).min(1, 'Mínimo 1 pregunta.').max(30, 'Máximo 30 preguntas.'),
    porcentajeMinimo: int(1, 100),
  }),
  SOPA_LETRAS: z.object({
    palabras: z.array(word).min(1, 'Mínimo 1 palabra.').max(20, 'Máximo 20 palabras.'),
    tablero: board,
  }),
  CRUCIGRAMA: z.object({
    palabras: z.array(word).min(2, 'Mínimo 2 palabras.').max(20, 'Máximo 20 palabras.'),
    tablero: board,
    comprobaciones: int(1, 10),
  }),
} as const;

export const activityFormSchema = z
  .object({
    tipo: z.enum(ACTIVITY_TYPES),
    instrucciones: text(2000, 'Escribe las instrucciones.'),
  })
  .loose()
  .superRefine((values, context) => {
    const result = byType[values.tipo].safeParse(values);
    if (result.success) return;
    for (const issue of result.error.issues) {
      context.addIssue({ code: 'custom', message: issue.message, path: issue.path });
    }
  });

export type ActivityInput = Schema<'ActivityInput'>;
type Content = Schema<'AdminActivityContent'>;
type Criteria = Schema<'Criteria'>;

export function toActivityInput(values: ActivityForm): ActivityInput {
  const instrucciones = values.instrucciones.trim();
  const clean = (value: string) => value.trim();
  const pairs = (list: PairForm[]) =>
    list.map((item) => ({
      id: item.itemId,
      izquierda: clean(item.izquierda),
      derecha: clean(item.derecha),
    }));
  const words = () =>
    values.palabras.map((item) => ({
      id: item.itemId,
      palabra: clean(item.palabra),
      pista: clean(item.pista),
    }));
  let contenido: Content;
  let criterio: Criteria;
  switch (values.tipo) {
    case 'MEMORAMA':
      contenido = { tipo: 'MEMORAMA', parejas: pairs(values.memorama) };
      criterio = { tipo: 'MEMORAMA', erroresPorPareja: values.erroresPorPareja };
      break;
    case 'RELACIONAR':
      contenido = { tipo: 'RELACIONAR', parejas: pairs(values.relacionar) };
      criterio = { tipo: 'RELACIONAR', erroresPermitidos: values.erroresPermitidos };
      break;
    case 'PREGUNTAS':
      contenido = {
        tipo: 'PREGUNTAS',
        preguntas: values.preguntas.map((item) => ({
          id: item.itemId,
          enunciado: clean(item.enunciado),
          opciones: item.opciones.map((option) => ({
            id: option.itemId,
            texto: clean(option.texto),
          })),
          opcionCorrectaId: item.opcionCorrectaId,
          explicacion: clean(item.explicacion),
          pista: clean(item.pista) === '' ? null : clean(item.pista),
        })),
      };
      criterio = { tipo: 'PREGUNTAS', porcentajeMinimo: values.porcentajeMinimo };
      break;
    case 'SOPA_LETRAS':
      contenido = { tipo: 'SOPA_LETRAS', palabras: words(), tablero: { ...values.tablero } };
      criterio = { tipo: 'SOPA_LETRAS' };
      break;
    case 'CRUCIGRAMA':
      contenido = { tipo: 'CRUCIGRAMA', palabras: words(), tablero: { ...values.tablero } };
      criterio = { tipo: 'CRUCIGRAMA', comprobacionesIncorrectasPermitidas: values.comprobaciones };
      break;
  }
  return { instrucciones, contenido, criterio };
}

const toPairForm = (item: { id: string; izquierda: string; derecha: string }): PairForm => ({
  itemId: item.id,
  izquierda: item.izquierda,
  derecha: item.derecha,
});

const toWordForm = (item: { id: string; palabra: string; pista: string }): WordForm => ({
  itemId: item.id,
  palabra: item.palabra,
  pista: item.pista,
});

export function activityToForm(activity: {
  instrucciones: string;
  contenido: Content;
  criterio: Criteria;
}): ActivityForm {
  const form = emptyActivityForm(activity.contenido.tipo);
  form.instrucciones = activity.instrucciones;
  const { contenido, criterio } = activity;
  switch (contenido.tipo) {
    case 'MEMORAMA':
      form.memorama = contenido.parejas.map(toPairForm);
      if (criterio.tipo === 'MEMORAMA') form.erroresPorPareja = criterio.erroresPorPareja;
      break;
    case 'RELACIONAR':
      form.relacionar = contenido.parejas.map(toPairForm);
      if (criterio.tipo === 'RELACIONAR') form.erroresPermitidos = criterio.erroresPermitidos;
      break;
    case 'PREGUNTAS':
      form.preguntas = contenido.preguntas.map((item) => ({
        itemId: item.id,
        enunciado: item.enunciado,
        opciones: item.opciones.map((option) => ({ itemId: option.id, texto: option.texto })),
        opcionCorrectaId: item.opcionCorrectaId,
        explicacion: item.explicacion,
        pista: item.pista ?? '',
      }));
      if (criterio.tipo === 'PREGUNTAS') form.porcentajeMinimo = criterio.porcentajeMinimo;
      break;
    case 'SOPA_LETRAS':
      form.palabras = contenido.palabras.map(toWordForm);
      form.tablero = { ...contenido.tablero };
      break;
    case 'CRUCIGRAMA':
      form.palabras = contenido.palabras.map(toWordForm);
      form.tablero = { ...contenido.tablero };
      if (criterio.tipo === 'CRUCIGRAMA') {
        form.comprobaciones = criterio.comprobacionesIncorrectasPermitidas;
      }
      break;
  }
  return form;
}

const pairRules = (form: 'memorama' | 'relacionar'): ServerFieldMap => [
  { server: 'contenido.parejas', form: `${form}.root` },
  { server: 'contenido.parejas.*.izquierda', form: `${form}.*.izquierda` },
  { server: 'contenido.parejas.*.derecha', form: `${form}.*.derecha` },
];

const wordRules: ServerFieldMap = [
  { server: 'contenido.palabras', form: 'palabras.root' },
  { server: 'contenido.palabras.*.palabra', form: 'palabras.*.palabra' },
  { server: 'contenido.palabras.*.pista', form: 'palabras.*.pista' },
  { server: 'contenido.tablero.filas', form: 'tablero.filas' },
  { server: 'contenido.tablero.columnas', form: 'tablero.columnas' },
];

const buildServerMap = (tipo: ActivityType): ServerFieldMap => {
  const common: ServerFieldMap = ['instrucciones'];
  switch (tipo) {
    case 'MEMORAMA':
      return [
        ...common,
        ...pairRules('memorama'),
        { server: 'criterio.erroresPorPareja', form: 'erroresPorPareja' },
      ];
    case 'RELACIONAR':
      return [
        ...common,
        ...pairRules('relacionar'),
        { server: 'criterio.erroresPermitidos', form: 'erroresPermitidos' },
      ];
    case 'PREGUNTAS':
      return [
        ...common,
        { server: 'contenido.preguntas', form: 'preguntas.root' },
        { server: 'contenido.preguntas.*.enunciado', form: 'preguntas.*.enunciado' },
        { server: 'contenido.preguntas.*.explicacion', form: 'preguntas.*.explicacion' },
        { server: 'contenido.preguntas.*.pista', form: 'preguntas.*.pista' },
        { server: 'contenido.preguntas.*.opciones', form: 'preguntas.*.opciones.root' },
        { server: 'contenido.preguntas.*.opciones.*.texto', form: 'preguntas.*.opciones.*.texto' },
        { server: 'contenido.preguntas.*.opcionCorrectaId', form: 'preguntas.*.opcionCorrectaId' },
        { server: 'criterio.porcentajeMinimo', form: 'porcentajeMinimo' },
      ];
    case 'SOPA_LETRAS':
      return [...common, ...wordRules];
    case 'CRUCIGRAMA':
      return [
        ...common,
        ...wordRules,
        { server: 'criterio.comprobacionesIncorrectasPermitidas', form: 'comprobaciones' },
      ];
  }
};

const SERVER_MAPS: Record<ActivityType, ServerFieldMap> = {
  MEMORAMA: buildServerMap('MEMORAMA'),
  RELACIONAR: buildServerMap('RELACIONAR'),
  PREGUNTAS: buildServerMap('PREGUNTAS'),
  SOPA_LETRAS: buildServerMap('SOPA_LETRAS'),
  CRUCIGRAMA: buildServerMap('CRUCIGRAMA'),
};

export const activityServerMap = (tipo: ActivityType): ServerFieldMap => SERVER_MAPS[tipo];
