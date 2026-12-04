import { Amount } from '../../ui/Amount';
import { SeccionPlegable } from './SeccionPlegable';

export function SeccionPresupuesto({
  abierta,
  onToggle,
  plan,
  semana,
  nombreCategoriaSobrante,
  onActivarPresupuesto,
  onEditarPresupuesto,
  onApagarPresupuesto,
}) {
  const activo = plan && semana?.estado === 'activo';
  const pendiente = plan && semana?.estado === 'pendiente';

  return (
    <SeccionPlegable
      titulo="Presupuesto semanal"
      resumen={activo ? <>esta semana <Amount value={semana.disponible} /></> : 'sin activar'}
      abierta={abierta}
      onToggle={onToggle}
    >
      {activo ? (
        <>
          <div className="category-detail__stats">
            <span>Esta semana: <strong><Amount value={semana.disponible} /></strong></span>
            <span>Semana: <strong>{semana.semanaActual} de {semana.totalSemanas}</strong></span>
            <span>Por semana: <strong><Amount value={semana.monto} /></strong></span>
          </div>
          {semana.limitadoPorSaldo && (
            <p className="dashboard__empty">
              Ojo: te tocarían <Amount value={semana.disponibleSinTope} /> esta semana, pero la categoría solo tiene{' '}
              <Amount value={semana.disponible} />.
            </p>
          )}
          {semana.aportes > 0 && (
            <p className="dashboard__empty">
              Incluye <Amount value={semana.aportes} /> que agregaste esta semana.
            </p>
          )}
          {semana.deuda > 0 && (
            <p className="dashboard__empty">
              Arrastras <Amount value={semana.deuda} /> de la semana anterior (ya descontado arriba).
            </p>
          )}
          <p className="dashboard__empty">
            {nombreCategoriaSobrante
              ? `El sobrante de cada semana se mueve a ${nombreCategoriaSobrante}.`
              : 'El sobrante de cada semana se queda en esta categoría.'}
          </p>
          <button type="button" className="category-detail__show-more" onClick={() => onEditarPresupuesto(plan)}>
            Editar presupuesto semanal
          </button>
          <button type="button" className="category-detail__show-more" onClick={() => onApagarPresupuesto(plan)}>
            Apagar presupuesto semanal
          </button>
        </>
      ) : pendiente ? (
        <>
          <p className="dashboard__empty">Parte el {semana.inicio}.</p>
          <button type="button" className="category-detail__show-more" onClick={() => onApagarPresupuesto(plan)}>
            Cancelar presupuesto semanal
          </button>
        </>
      ) : (
        <button type="button" className="category-detail__show-more" onClick={onActivarPresupuesto}>
          Activar presupuesto semanal
        </button>
      )}
    </SeccionPlegable>
  );
}
