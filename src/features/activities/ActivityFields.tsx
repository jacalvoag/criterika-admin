import {
  useFieldArray,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormReturn,
} from 'react-hook-form';
import { TextAreaField } from '@/shared/ui/TextAreaField';
import { TextField } from '@/shared/ui/TextField';
import {
  emptyOption,
  emptyPair,
  emptyQuestion,
  emptyWord,
  type ActivityForm,
} from './activity-form';

type Form = UseFormReturn<ActivityForm>;

function arrayMessage(errors: FieldErrors<ActivityForm>, name: keyof ActivityForm) {
  const entry = errors[name] as { message?: string; root?: { message?: string } } | undefined;
  return entry?.message ?? entry?.root?.message;
}

function RemoveButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="button button--secondary"
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

function PairFields({
  form,
  name,
  min,
  max,
  leftLabel,
  rightLabel,
  legend,
}: {
  form: Form;
  name: 'memorama' | 'relacionar';
  min: number;
  max: number;
  leftLabel: string;
  rightLabel: string;
  legend: string;
}) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name });
  const errors = form.formState.errors;
  const message = arrayMessage(errors, name);
  return (
    <fieldset className="panel">
      <legend>{legend}</legend>
      {message ? <p className="field__error">{message}</p> : null}
      {fields.map((field, index) => (
        <div key={field.id} className="stack">
          <TextField
            label={`${leftLabel} ${index + 1}`}
            error={errors[name]?.[index]?.izquierda?.message}
            {...form.register(`${name}.${index}.izquierda`)}
          />
          <TextField
            label={`${rightLabel} ${index + 1}`}
            error={errors[name]?.[index]?.derecha?.message}
            {...form.register(`${name}.${index}.derecha`)}
          />
          <RemoveButton
            label={`Quitar pareja ${index + 1}`}
            disabled={fields.length <= min}
            onClick={() => remove(index)}
          />
        </div>
      ))}
      <button
        type="button"
        className="button button--secondary"
        disabled={fields.length >= max}
        onClick={() => append(emptyPair())}
      >
        Agregar pareja
      </button>
    </fieldset>
  );
}

function WordFields({ form, min, max }: { form: Form; min: number; max: number }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'palabras' });
  const errors = form.formState.errors;
  const message = arrayMessage(errors, 'palabras');
  return (
    <fieldset className="panel">
      <legend>Palabras y pistas</legend>
      {message ? <p className="field__error">{message}</p> : null}
      {fields.map((field, index) => (
        <div key={field.id} className="stack">
          <TextField
            label={`Palabra ${index + 1}`}
            error={errors.palabras?.[index]?.palabra?.message}
            {...form.register(`palabras.${index}.palabra`)}
          />
          <TextAreaField
            label={`Pista ${index + 1}`}
            error={errors.palabras?.[index]?.pista?.message}
            {...form.register(`palabras.${index}.pista`)}
          />
          <RemoveButton
            label={`Quitar palabra ${index + 1}`}
            disabled={fields.length <= min}
            onClick={() => remove(index)}
          />
        </div>
      ))}
      <button
        type="button"
        className="button button--secondary"
        disabled={fields.length >= max}
        onClick={() => append(emptyWord())}
      >
        Agregar palabra
      </button>
    </fieldset>
  );
}

function BoardFields({ form }: { form: Form }) {
  const errors = form.formState.errors;
  return (
    <fieldset className="panel">
      <legend>Dimensiones del tablero</legend>
      <p className="field__hint">
        Cambiar palabras o dimensiones invalida el tablero aprobado; habrá que generarlo y aprobarlo
        de nuevo.
      </p>
      <TextField
        label="Filas"
        type="number"
        inputMode="numeric"
        error={errors.tablero?.filas?.message}
        {...form.register('tablero.filas', { valueAsNumber: true })}
      />
      <TextField
        label="Columnas"
        type="number"
        inputMode="numeric"
        error={errors.tablero?.columnas?.message}
        {...form.register('tablero.columnas', { valueAsNumber: true })}
      />
    </fieldset>
  );
}

function OptionFields({
  control,
  register,
  errors,
  questionIndex,
}: {
  control: Control<ActivityForm>;
  register: UseFormRegister<ActivityForm>;
  errors: FieldErrors<ActivityForm>;
  questionIndex: number;
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `preguntas.${questionIndex}.opciones`,
  });
  const questionErrors = errors.preguntas?.[questionIndex];
  const optionsMessage = questionErrors?.opciones as
    { message?: string; root?: { message?: string } } | undefined;
  return (
    <fieldset>
      <legend>Opciones de la pregunta {questionIndex + 1}</legend>
      {(optionsMessage?.message ?? optionsMessage?.root?.message) ? (
        <p className="field__error">{optionsMessage?.message ?? optionsMessage?.root?.message}</p>
      ) : null}
      {fields.map((field, index) => (
        <div key={field.id} className="stack">
          <TextField
            label={`Opción ${index + 1} de la pregunta ${questionIndex + 1}`}
            error={questionErrors?.opciones?.[index]?.texto?.message}
            {...register(`preguntas.${questionIndex}.opciones.${index}.texto`)}
          />
          <label>
            <input
              type="radio"
              value={field.itemId}
              aria-label={`Marcar opción ${index + 1} de la pregunta ${questionIndex + 1} como correcta`}
              {...register(`preguntas.${questionIndex}.opcionCorrectaId`)}
            />{' '}
            Respuesta correcta
          </label>
          <RemoveButton
            label={`Quitar opción ${index + 1} de la pregunta ${questionIndex + 1}`}
            disabled={fields.length <= 2}
            onClick={() => remove(index)}
          />
        </div>
      ))}
      {questionErrors?.opcionCorrectaId?.message ? (
        <p className="field__error">{questionErrors.opcionCorrectaId.message}</p>
      ) : null}
      <button
        type="button"
        className="button button--secondary"
        disabled={fields.length >= 6}
        onClick={() => append(emptyOption())}
      >
        Agregar opción a la pregunta {questionIndex + 1}
      </button>
    </fieldset>
  );
}

function QuestionFields({ form }: { form: Form }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'preguntas' });
  const errors = form.formState.errors;
  const message = arrayMessage(errors, 'preguntas');
  return (
    <div className="stack">
      <TextField
        label="Porcentaje mínimo para aprobar"
        type="number"
        inputMode="numeric"
        error={errors.porcentajeMinimo?.message}
        {...form.register('porcentajeMinimo', { valueAsNumber: true })}
      />
      {message ? <p className="field__error">{message}</p> : null}
      {fields.map((field, index) => (
        <fieldset key={field.id} className="panel">
          <legend>Pregunta {index + 1}</legend>
          <TextAreaField
            label={`Enunciado ${index + 1}`}
            error={errors.preguntas?.[index]?.enunciado?.message}
            {...form.register(`preguntas.${index}.enunciado`)}
          />
          <OptionFields
            control={form.control}
            register={form.register}
            errors={errors}
            questionIndex={index}
          />
          <TextAreaField
            label={`Explicación ${index + 1}`}
            error={errors.preguntas?.[index]?.explicacion?.message}
            {...form.register(`preguntas.${index}.explicacion`)}
          />
          <TextField
            label={`Pista ${index + 1} (opcional)`}
            error={errors.preguntas?.[index]?.pista?.message}
            {...form.register(`preguntas.${index}.pista`)}
          />
          <RemoveButton
            label={`Quitar pregunta ${index + 1}`}
            disabled={fields.length <= 1}
            onClick={() => remove(index)}
          />
        </fieldset>
      ))}
      <button
        type="button"
        className="button button--secondary"
        disabled={fields.length >= 30}
        onClick={() => append(emptyQuestion())}
      >
        Agregar pregunta
      </button>
    </div>
  );
}

export function ActivityTypeFields({ form, tipo }: { form: Form; tipo: ActivityForm['tipo'] }) {
  const errors = form.formState.errors;
  switch (tipo) {
    case 'MEMORAMA':
      return (
        <div className="stack">
          <TextField
            label="Errores permitidos por pareja"
            type="number"
            inputMode="numeric"
            error={errors.erroresPorPareja?.message}
            {...form.register('erroresPorPareja', { valueAsNumber: true })}
          />
          <PairFields
            form={form}
            name="memorama"
            min={2}
            max={12}
            leftLabel="Carta A"
            rightLabel="Carta B"
            legend="Parejas del memorama"
          />
        </div>
      );
    case 'RELACIONAR':
      return (
        <div className="stack">
          <TextField
            label="Errores permitidos"
            type="number"
            inputMode="numeric"
            error={errors.erroresPermitidos?.message}
            {...form.register('erroresPermitidos', { valueAsNumber: true })}
          />
          <PairFields
            form={form}
            name="relacionar"
            min={2}
            max={12}
            leftLabel="Izquierda"
            rightLabel="Derecha"
            legend="Parejas a relacionar"
          />
        </div>
      );
    case 'PREGUNTAS':
      return <QuestionFields form={form} />;
    case 'SOPA_LETRAS':
      return (
        <div className="stack">
          <BoardFields form={form} />
          <WordFields form={form} min={1} max={20} />
        </div>
      );
    case 'CRUCIGRAMA':
      return (
        <div className="stack">
          <TextField
            label="Comprobaciones incorrectas permitidas"
            type="number"
            inputMode="numeric"
            error={errors.comprobaciones?.message}
            {...form.register('comprobaciones', { valueAsNumber: true })}
          />
          <BoardFields form={form} />
          <WordFields form={form} min={2} max={20} />
        </div>
      );
  }
}
