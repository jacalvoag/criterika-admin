type ConflictNoticeProps = {
  onReload: () => void;
};

export function ConflictNotice({ onReload }: ConflictNoticeProps) {
  return (
    <div role="alert" className="notice notice--warning">
      <p className="notice__title">El recurso cambió mientras lo editabas</p>
      <p>
        Otra persona o proceso lo modificó. Recarga la versión vigente y revisa tus cambios antes de
        volver a guardar. No se sobrescribió nada.
      </p>
      <button type="button" className="button button--secondary" onClick={onReload}>
        Recargar versión vigente
      </button>
    </div>
  );
}
