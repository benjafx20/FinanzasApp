import { useEffect, useMemo, useState } from 'react';
import { useOrdenGuardado } from '../../hooks/useOrdenGuardado';
import { ChevronDown } from 'lucide-react';
import { CategoryIcon } from '../../utils/CategoryIcon';
import { Amount } from '../ui/Amount';
import { ExpenseCard } from '../expenses/ExpenseCard';
import { FundingHistory } from './FundingHistory';
import { OrdenSelect } from '../ui/OrdenSelect';
import { ordenar } from '../../utils/ordenar';
import { resumenEquipos } from '../../utils/inventory';
import { normalizar } from '../../utils/globalSearch';
import './CategoryDetailModal.css';

// `asignado`: total que le has metido a esta categoría (tu presupuesto real
// para ella). `saldo`: lo que te queda (asignado - gastado).
// `gastadoSemana` / `gastadoMes`: solo informativos.
// Sección plegable: el detalle de una categoría tiene mucha información, así que todo
// arranca cerrado (con un resumen en el título) y se abre solo lo que se necesita.
function Seccion({ titulo, resumen, abierta, onToggle, children }) {
  return (
    <div className="category-detail__grupos">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={abierta}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          width: '100%',
          background: 'none',
          border: 'none',
          padding: '4px 0',
          color: 'inherit',
          fontSize: 13,
          fontWeight: 700,
          textAlign: 'left',
        }}
      >
        <span>
          {titulo}
          {resumen ? <span style={{ fontWeight: 400, opacity: 0.7 }}> · {resumen}</span> : null}
        </span>
        <ChevronDown size={16} style={{ flexShrink: 0, transform: abierta ? 'rotate(180deg)' : 'none' }} />
      </button>
      {abierta && children}
    </div>
  );
}

export function CategoryDetailModal({
  category,
  asignado,
  saldo,
  gastadoSemana,
  gastadoMes,
  fundingsDeCategoria,
  onUndoFunding,
  onDeleteIncome,
  onEditFunding,
  plan,
  semana,
  nombreCategoriaSobrante,
  onActivarPresupuesto,
  onRenameGroup,
  esInventario,
  equipos = [],
  descartados = [],
  onMarcarEquipo,
  onVendido,
  onToggleInventario,
  onEditarPresupuesto,
  onApagarPresupuesto,
  expensesDeCategoria,
  onAddExpense,
  onAddFunds,
  onOpenTransfer,
  onEditCategory,
  onDeleteCategory,
  onEditExpense,
  onDeleteExpense,
}) {
  const saldoNegativo = saldo < 0;
  const conPlan = !!plan && semana?.estado === 'activo';
  const semanaBaja = conPlan && semana.disponible >= 0 && semana.disponible <= semana.monto * 0.2;
  const saldoBajo = semanaBaja && !saldoNegativo;
  const [expenseLimit, setExpenseLimit] = useState(4);
  const [fundingLimit, setFundingLimit] = useState(4);
  const [grupoActivo, setGrupoActivo] = useState(null);
  const [ordenGastos, setOrdenGastos] = useOrdenGuardado('detalle-gastos', 'fecha-desc');
  const [ordenAportes, setOrdenAportes] = useOrdenGuardado('detalle-aportes', 'fecha-desc');
  const [ordenGrupos, setOrdenGrupos] = useOrdenGuardado('detalle-grupos', 'monto-desc');
  const [ordenEquipos, setOrdenEquipos] = useOrdenGuardado('inventario', 'fecha-asc');
  const [verPerdidas, setVerPerdidas] = useState(false);
  const [busquedaEquipos, setBusquedaEquipos] = useState('');

  useEffect(() => {
    setExpenseLimit(4);
    setFundingLimit(4);
    setGrupoActivo(null);
    setVerPerdidas(false);
    setBusquedaEquipos('');
  }, [category?.id]);

  const expensesOrdenados = useMemo(
    // Orden por fecha y, si empatan (mismo día), por hora real de creación:
    // sin esto, Postgres no garantiza un orden estable entre filas con la
    // misma fecha y el listado se veía "desordenado" al azar.
    () =>
      [...expensesDeCategoria].sort((a, b) => {
        const porFecha = new Date(b.fecha) - new Date(a.fecha);
        if (porFecha !== 0) return porFecha;
        return new Date(b.created_at) - new Date(a.created_at);
      }),
    [expensesDeCategoria]
  );

  // Grupos dentro de la categoría (ej: "Samsung A06" agrupa la pantalla, la
  // placa, etc. dentro de "Celulares"), para ver cuánto se ha ido en un
  // artículo puntual sin salir de la categoría.
  // Cada grupo suma lo gastado (gastos) y lo ingresado (aportes con el mismo
  // nombre), y de ahí sale la ganancia: ingresado - gastado. Es solo para ver
  // resultados, no cambia el saldo.
  const grupos = useMemo(() => {
    const porNombre = new Map();
    const get = (nombre) =>
      porNombre.get(nombre) || { nombre, gastado: 0, ingresado: 0, cantidad: 0 };
    for (const exp of expensesOrdenados) {
      if (!exp.etiqueta) continue;
      const actual = get(exp.etiqueta);
      actual.gastado += Number(exp.monto);
      actual.cantidad += 1;
      porNombre.set(exp.etiqueta, actual);
    }
    for (const f of fundingsDeCategoria) {
      if (!f.etiqueta) continue;
      const actual = get(f.etiqueta);
      actual.ingresado += Number(f.monto);
      porNombre.set(f.etiqueta, actual);
    }
    return ordenar([...porNombre.values()], ordenGrupos, {
      monto: (g) => g.gastado + g.ingresado,
      nombre: (g) => g.nombre,
    });
  }, [expensesOrdenados, fundingsDeCategoria, ordenGrupos]);

  const grupoSeleccionado = grupos.find((g) => g.nombre === grupoActivo) || null;

  const expensesFiltrados = useMemo(() => {
    const base = grupoActivo ? expensesOrdenados.filter((exp) => exp.etiqueta === grupoActivo) : expensesOrdenados;
    if (ordenGastos === 'fecha-desc') return base;
    return ordenar(base, ordenGastos, {
      fecha: (x) => x.fecha,
      monto: (x) => Number(x.monto),
      nombre: (x) => x.etiqueta || x.nota || '',
    });
  }, [expensesOrdenados, grupoActivo, ordenGastos]);
  const gastosVisibles = expensesFiltrados.slice(0, expenseLimit);
  const hayMasGastos = expensesFiltrados.length > expenseLimit;

  const fundingsFiltrados = useMemo(() => {
    const base = grupoActivo ? fundingsDeCategoria.filter((f) => f.etiqueta === grupoActivo) : fundingsDeCategoria;
    return ordenar(base, ordenAportes, {
      fecha: (f) => f.fecha || '',
      monto: (f) => Number(f.monto),
      nombre: (f) => f.etiqueta || f.nota || '',
    });
  }, [fundingsDeCategoria, grupoActivo, ordenAportes]);
  const fundingsVisibles = fundingsFiltrados.slice(0, fundingLimit);
  const hayMasFundings = fundingsFiltrados.length > fundingLimit;

  const [abiertas, setAbiertas] = useState({});
  const alternar = (clave) => setAbiertas((p) => ({ ...p, [clave]: !p[clave] }));
  const abrir = (clave) => setAbiertas((p) => ({ ...p, [clave]: true }));
  const { platParada: plataParada, atrasados: cantidadAtrasados } = resumenEquipos(equipos);
  const textoEquipo = normalizar(busquedaEquipos.trim());
  const coincide = (e) => !textoEquipo || normalizar(e.nombre).includes(textoEquipo);
  const totalEquipos = equipos.length + descartados.length;
  const repuestos = descartados.filter((e) => e.estado === 'repuesto' && coincide(e));
  const perdidas = descartados.filter((e) => e.estado === 'perdida' && coincide(e));
  const plataPerdida = perdidas.reduce((sum, e) => sum + e.costo, 0);
  const equiposOrdenados = ordenar(equipos.filter(coincide), ordenEquipos, {
    fecha: (e) => e.primeraCompra,
    monto: (e) => e.costo,
    nombre: (e) => e.nombre,
  });
  const filaEquipo = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontSize: 13 };

  return (
    <div className="category-detail">
      <div className="category-detail__header">
        <span className="category-detail__icon" style={{ background: `${category.color}22`, color: category.color }}>
          <CategoryIcon name={category.icono} size={22} />
        </span>
        <div>
          <span className="category-detail__nombre">{category.nombre}</span>
          {!category.user_id && <span className="category-detail__badge">predefinida</span>}
        </div>
      </div>

      {saldoBajo && (
        <span className="category-detail__aviso">⚠ Queda poco de lo disponible esta semana</span>
      )}

      <span
        className={`category-detail__saldo ${saldoNegativo ? 'category-detail__saldo--negativo' : ''} ${saldoBajo ? 'category-detail__saldo--bajo' : ''}`}
      >
        <Amount value={saldo} />
      </span>
      <span className="category-detail__saldo-label">te queda</span>

      <div className="category-detail__stats">
        <span>Total: <strong><Amount value={asignado} /></strong></span>
        <span>Semana: <strong><Amount value={gastadoSemana} /></strong></span>
        <span>Mes: <strong><Amount value={gastadoMes} /></strong></span>
      </div>

      <div className="category-detail__actions">
        <button type="button" onClick={onAddExpense}>+ Gasto</button>
        <button type="button" onClick={onAddFunds}>+ Agregar plata</button>
        <button type="button" onClick={onOpenTransfer}>Mover plata</button>
      </div>

      <Seccion
        titulo="Inventario de equipos"
        resumen={esInventario ? `${equipos.length} sin vender${cantidadAtrasados > 0 ? ` · ${cantidadAtrasados} atrasados` : ''}` : 'desactivado'}
        abierta={!!abiertas.inventario}
        onToggle={() => alternar('inventario')}
      >
        {esInventario ? (
          <>
            {totalEquipos > 3 && (
              <input
                type="search"
                value={busquedaEquipos}
                onChange={(e) => setBusquedaEquipos(e.target.value)}
                placeholder="Buscar equipo…"
                aria-label="Buscar equipo"
                style={{ padding: '8px 10px', fontSize: 13, borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-ink)', width: '100%' }}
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
                <OrdenSelect
                  value={ordenEquipos}
                  onChange={setOrdenEquipos}
                  etiquetas={{ 'fecha-asc': 'Fecha: más antiguo primero', 'fecha-desc': 'Fecha: más nuevo primero', 'monto-desc': 'Costo: mayor a menor', 'monto-asc': 'Costo: menor a mayor' }}
                />
                {equiposOrdenados.length === 0 && <p className="dashboard__empty">Ningún equipo coincide con la búsqueda.</p>}
                {equiposOrdenados.map((e) => (
                  <div key={e.nombre} style={filaEquipo}>
                    <span>
                      <strong>{e.nombre}</strong>: <Amount value={e.costo} /> · {e.dias === 1 ? '1 día' : `${e.dias} días`}
                      {e.atrasado ? ' ⚠' : ''}
                    </span>
                    <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                  <div key={e.nombre} style={filaEquipo}>
                    <span>
                      <strong>{e.nombre}</strong> · <Amount value={e.costo} />
                    </span>
                    <button type="button" className="category-detail__show-more" onClick={() => onMarcarEquipo(e.nombre, null)}>
                      Volver a inventario
                    </button>
                  </div>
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
                      <div key={e.nombre} style={filaEquipo}>
                        <span>
                          <strong>{e.nombre}</strong> · <Amount value={e.costo} />
                        </span>
                        <button type="button" className="category-detail__show-more" onClick={() => onMarcarEquipo(e.nombre, null)}>
                          Volver a inventario
                        </button>
                      </div>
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
      </Seccion>

      <Seccion
        titulo="Presupuesto semanal"
        resumen={plan && semana?.estado === 'activo' ? <>esta semana <Amount value={semana.disponible} /></> : 'sin activar'}
        abierta={!!abiertas.presupuesto}
        onToggle={() => alternar('presupuesto')}
      >
        {plan && semana?.estado === 'activo' ? (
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
        ) : plan && semana?.estado === 'pendiente' ? (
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
      </Seccion>

      {grupos.length > 0 && (
        <Seccion titulo="Grupos" resumen={`${grupos.length}`} abierta={!!abiertas.grupos} onToggle={() => alternar('grupos')}>
          <OrdenSelect
            value={ordenGrupos}
            onChange={setOrdenGrupos}
            opciones={['monto-desc', 'monto-asc', 'nombre-asc', 'nombre-desc']}
            etiquetas={{ 'monto-desc': 'Movimiento: mayor a menor', 'monto-asc': 'Movimiento: menor a mayor' }}
          />
          <div className="category-detail__grupos-lista">
            <button
              type="button"
              className={`category-detail__grupo-chip ${!grupoActivo ? 'category-detail__grupo-chip--activo' : ''}`}
              onClick={() => {
                setGrupoActivo(null);
                setExpenseLimit(4);
              }}
            >
              Todos
            </button>
            {grupos.map((g) => (
              <button
                key={g.nombre}
                type="button"
                className={`category-detail__grupo-chip ${grupoActivo === g.nombre ? 'category-detail__grupo-chip--activo' : ''}`}
                onClick={() => {
                  setGrupoActivo((actual) => (actual === g.nombre ? null : g.nombre));
                  setExpenseLimit(4);
                  abrir('gastos');
                }}
              >
                {g.nombre} · <Amount value={g.gastado} /> ({g.cantidad})
              </button>
            ))}
          </div>
          {grupoSeleccionado && (
            <div className="category-detail__stats">
              <span>Gastado: <strong><Amount value={grupoSeleccionado.gastado} /></strong></span>
              <span>Ingresado: <strong><Amount value={grupoSeleccionado.ingresado} /></strong></span>
              <span>Ganancia: <strong><Amount value={grupoSeleccionado.ingresado - grupoSeleccionado.gastado} /></strong></span>
            </div>
          )}
          {grupoSeleccionado && onRenameGroup && (
            <button
              type="button"
              className="category-detail__show-more"
              onClick={async () => {
                const nuevo = await onRenameGroup(grupoSeleccionado.nombre);
                if (nuevo) setGrupoActivo(nuevo);
              }}
            >
              Cambiar nombre de este grupo
            </button>
          )}
        </Seccion>
      )}

      <Seccion
        titulo={grupoActivo ? `Gastos de "${grupoActivo}"` : 'Gastos'}
        resumen={`${expensesFiltrados.length}`}
        abierta={!!abiertas.gastos}
        onToggle={() => alternar('gastos')}
      >
        {expensesFiltrados.length === 0 ? (
          <p className="dashboard__empty">Todavía no hay gastos en esta categoría.</p>
        ) : (
          <>
            <OrdenSelect value={ordenGastos} onChange={setOrdenGastos} />
            <div className="expense-list">
              {gastosVisibles.map((exp) => (
                <ExpenseCard key={exp.id} expense={exp} onEdit={onEditExpense} onDelete={onDeleteExpense} />
              ))}
            </div>
            {hayMasGastos && (
              <button type="button" className="category-detail__show-more" onClick={() => setExpenseLimit((n) => n + 4)}>
                Ver 4 más
              </button>
            )}
          </>
        )}
      </Seccion>

      <Seccion
        titulo="Aportes recibidos"
        resumen={`${fundingsFiltrados.length}`}
        abierta={!!abiertas.aportes}
        onToggle={() => alternar('aportes')}
      >
        {fundingsFiltrados.length === 0 ? (
          <p className="dashboard__empty">Todavía no hay aportes en {grupoActivo ? 'este grupo' : 'esta categoría'}.</p>
        ) : (
          <>
            <OrdenSelect value={ordenAportes} onChange={setOrdenAportes} />
            <FundingHistory
              fundings={fundingsVisibles}
              onUndo={onUndoFunding}
              onDeleteIncome={onDeleteIncome}
              onEdit={onEditFunding}
            />
            {hayMasFundings && (
              <button type="button" className="category-detail__show-more" onClick={() => setFundingLimit((n) => n + 4)}>
                Ver 4 más
              </button>
            )}
          </>
        )}
      </Seccion>

      {category.user_id && (
        <div className="category-detail__manage">
          <button type="button" onClick={onEditCategory}>Editar categoría</button>
          <button type="button" className="category-detail__delete" onClick={onDeleteCategory}>Eliminar</button>
        </div>
      )}
    </div>
  );
}
