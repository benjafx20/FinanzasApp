import { useEffect, useState } from 'react';
import { Amount } from '../../ui/Amount';
import { OrdenSelect } from '../../ui/OrdenSelect';
import { useOrdenGuardado } from '../../../hooks/useOrdenGuardado';
import { ordenar } from '../../../utils/ordenar';
import { resumenEquipos } from '../../../utils/inventory';
import { normalizar } from '../../../utils/globalSearch';
import { SeccionPlegable } from './SeccionPlegable';

const ETIQUETAS = {
  'fecha-asc': 'Fecha: más antiguo primero',
  'fecha-desc': 'Fecha: más nuevo primero',
  'monto-desc': 'Costo: mayor a menor',
  'monto-asc': 'Costo: menor a mayor',
};

export function SeccionInventario({
  categoriaId,
  abierta,
  onToggle,
  esInventario,
  equipos,
  descartados,
  onMarcarEquipo,
  onVendido,
  onToggleInventario,
}) {
  const [orden, setOrden] = useOrdenGuardado('inventario', 'fecha-asc');
  const [verPerdidas, setVerPerdidas] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    setVerPerdidas(false);
    setBusqueda('');
  }, [categoriaId]);

  const { platParada: plataParada, atrasados: cantidadAtrasados } = resumenEquipos(equipos);
  const texto = normalizar(busqueda.trim());
  const coincide = (e) => !texto || normalizar(e.nombre).includes(texto);
  const totalEquipos = equipos.length + descartados.length;
  const repuestos = descartados.filter((e) => e.estado === 'repuesto' && coincide(e));
  const perdidas = descartados.filter((e) => e.estado === 'perdida' && coincide(e));
  const plataPerdida = perdidas.reduce((sum, e) => sum + e.costo, 0);
  const equiposOrdenados = ordenar(equipos.filter(coincide), orden, {
    fecha: (e) => e.primeraCompra,
    monto: (e) => e.costo,
    nombre: (e) => e.nombre,
  });

  const resumen = esInventario
    ? `${equipos.length} sin vender${cantidadAtrasados > 0 ? ` · ${cantidadAtrasados} atrasados` : ''}`
    : 'desactivado';

  return (
    <SeccionPlegable titulo="Inventario de equipos" resumen={resumen} abierta={abierta} onToggle={onToggle}>
      {esInventario ? (
        <>
          {totalEquipos > 3 && (
            <input
              type="search"
              className="category-detail__buscar"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar equipo…"
              aria-label="Buscar equipo"
            />
          )}
          {equipos.length === 0 ? (
            <p className="dashboard__empty">No tienes equipos sin vender.</p>
          ) : (
            <>
              <div className="category-detail__stats">
                <span>Sin vender: <strong>{equipos.length}</strong></span>
                <span>Plata parada: <strong><Amount value={plataParada} /></strong></span>
              </div>
              <OrdenSelect value={orden} onChange={setOrden} etiquetas={ETIQUETAS} />
              {equiposOrdenados.length === 0 && <p className="dashboard__empty">Ningún equipo coincide con la búsqueda.</p>}
              {equiposOrdenados.map((e) => (
                <div key={e.nombre} className="category-detail__fila-equipo">
                  <span>
                    <strong>{e.nombre}</strong>: <Amount value={e.costo} /> · {e.dias === 1 ? '1 día' : `${e.dias} días`}
                    {e.atrasado ? ' ⚠' : ''}
                  </span>
                  <span className="category-detail__fila-botones">
                    <button type="button" className="category-detail__show-more" onClick={() => onVendido(e.nombre)}>
                      <strong>Vendido</strong>
                    </button>
                    <button type="button" className="category-detail__show-more" onClick={() => onMarcarEquipo(e.nombre, 'repuesto')}>
                      Para repuestos
                    </button>
                    <button type="button" className="category-detail__show-more" onClick={() => onMarcarEquipo(e.nombre, 'perdida')}>
                      Pérdida
                    </button>
                  </span>
                </div>
              ))}
            </>
          )}
          {repuestos.length > 0 && (
            <>
              <p className="dashboard__empty">
                <strong>Para repuestos ({repuestos.length})</strong>
              </p>
              {repuestos.map((e) => (
                <FilaDescartado key={e.nombre} equipo={e} onVolver={() => onMarcarEquipo(e.nombre, null)} />
              ))}
            </>
          )}
          {perdidas.length > 0 && (
            <>
              <button type="button" className="category-detail__show-more" onClick={() => setVerPerdidas((v) => !v)}>
                {verPerdidas ? 'Ocultar pérdidas' : `Ver pérdidas (${perdidas.length})`}
              </button>
              {verPerdidas && (
                <>
                  <p className="dashboard__empty">
                    <strong>Dados por pérdida</strong> · total: <Amount value={plataPerdida} />
                  </p>
                  {perdidas.map((e) => (
                    <FilaDescartado key={e.nombre} equipo={e} onVolver={() => onMarcarEquipo(e.nombre, null)} />
                  ))}
                </>
              )}
            </>
          )}
          <button type="button" className="category-detail__show-more" onClick={() => onToggleInventario(false)}>
            Quitar de inventario
          </button>
        </>
      ) : (
        <button type="button" className="category-detail__show-more" onClick={() => onToggleInventario(true)}>
          Usar como inventario (equipos comprados y sin vender)
        </button>
      )}
    </SeccionPlegable>
  );
}

function FilaDescartado({ equipo, onVolver }) {
  return (
    <div className="category-detail__fila-equipo">
      <span>
        <strong>{equipo.nombre}</strong> · <Amount value={equipo.costo} />
      </span>
      <button type="button" className="category-detail__show-more" onClick={onVolver}>
        Volver a inventario
      </button>
    </div>
  );
}
