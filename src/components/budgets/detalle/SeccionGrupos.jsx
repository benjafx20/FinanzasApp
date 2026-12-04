import { Amount } from '../../ui/Amount';
import { OrdenSelect } from '../../ui/OrdenSelect';
import { SeccionPlegable } from './SeccionPlegable';

const OPCIONES = ['monto-desc', 'monto-asc', 'nombre-asc', 'nombre-desc'];
const ETIQUETAS = { 'monto-desc': 'Resultado: mayor a menor', 'monto-asc': 'Resultado: menor a mayor' };

export function SeccionGrupos({
  abierta,
  onToggle,
  grupos,
  grupoActivo,
  grupoSeleccionado,
  orden,
  onOrden,
  onElegir,
  onRenameGroup,
}) {
  return (
    <SeccionPlegable titulo="Grupos" resumen={`${grupos.length}`} abierta={abierta} onToggle={onToggle}>
      <OrdenSelect value={orden} onChange={onOrden} opciones={OPCIONES} etiquetas={ETIQUETAS} />
      <div className="category-detail__grupos-lista">
        <button
          type="button"
          className={`category-detail__grupo-chip ${!grupoActivo ? 'category-detail__grupo-chip--activo' : ''}`}
          onClick={() => onElegir(null)}
        >
          Todos
        </button>
        {grupos.map((g) => {
          const neto = g.ingresado - g.gastado;
          return (
            <button
              key={g.nombre}
              type="button"
              className={`category-detail__grupo-chip ${grupoActivo === g.nombre ? 'category-detail__grupo-chip--activo' : ''}`}
              onClick={() => onElegir(g.nombre)}
            >
              {g.nombre} ·{' '}
              <Amount value={neto} className={neto < 0 ? 'category-detail__neto--menos' : 'category-detail__neto--mas'} /> ({g.cantidad})
            </button>
          );
        })}
      </div>
      {grupoSeleccionado && (
        <div className="category-detail__stats">
          <span>Gastado: <strong><Amount value={grupoSeleccionado.gastado} /></strong></span>
          <span>Ingresado: <strong><Amount value={grupoSeleccionado.ingresado} /></strong></span>
          <span>Ganancia: <strong><Amount value={grupoSeleccionado.ingresado - grupoSeleccionado.gastado} /></strong></span>
        </div>
      )}
      {grupoSeleccionado && onRenameGroup && (
        <button type="button" className="category-detail__show-more" onClick={() => onRenameGroup(grupoSeleccionado.nombre)}>
          Cambiar nombre de este grupo
        </button>
      )}
    </SeccionPlegable>
  );
}
