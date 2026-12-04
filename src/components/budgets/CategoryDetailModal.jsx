import { useEffect, useMemo, useState } from 'react';
import { useOrdenGuardado } from '../../hooks/useOrdenGuardado';
import { CategoryIcon } from '../../utils/CategoryIcon';
import { Amount } from '../ui/Amount';
import { ExpenseCard } from '../expenses/ExpenseCard';
import { FundingHistory } from './FundingHistory';
import { OrdenSelect } from '../ui/OrdenSelect';
import { SeccionPlegable as Seccion } from './detalle/SeccionPlegable';
import { SeccionInventario } from './detalle/SeccionInventario';
import { SeccionPresupuesto } from './detalle/SeccionPresupuesto';
import { SeccionGrupos } from './detalle/SeccionGrupos';
import { ordenar } from '../../utils/ordenar';
import './CategoryDetailModal.css';

// `asignado`: total que le has metido a esta categoría (tu presupuesto real
// para ella). `saldo`: lo que te queda (asignado - gastado).
// `gastadoSemana` / `gastadoMes`: solo informativos.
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

  useEffect(() => {
    setExpenseLimit(4);
    setFundingLimit(4);
    setGrupoActivo(null);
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
      monto: (g) => g.ingresado - g.gastado,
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
  const elegirGrupo = (nombre) => {
    setGrupoActivo((actual) => (nombre === null || actual === nombre ? null : nombre));
    setExpenseLimit(4);
    if (nombre !== null) abrir('gastos');
  };
  const renombrarGrupo = async (nombre) => {
    const nuevo = await onRenameGroup(nombre);
    if (nuevo) setGrupoActivo(nuevo);
  };

  return (
    <div className="category-detail">
      <div className="category-detail__header">
        <span className="category-detail__icon" style={{ '--cat-color': category.color }}>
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

      <SeccionInventario
        categoriaId={category.id}
        abierta={!!abiertas.inventario}
        onToggle={() => alternar('inventario')}
        esInventario={esInventario}
        equipos={equipos}
        descartados={descartados}
        onMarcarEquipo={onMarcarEquipo}
        onVendido={onVendido}
        onToggleInventario={onToggleInventario}
      />

      <SeccionPresupuesto
        abierta={!!abiertas.presupuesto}
        onToggle={() => alternar('presupuesto')}
        plan={plan}
        semana={semana}
        nombreCategoriaSobrante={nombreCategoriaSobrante}
        onActivarPresupuesto={onActivarPresupuesto}
        onEditarPresupuesto={onEditarPresupuesto}
        onApagarPresupuesto={onApagarPresupuesto}
      />

      {grupos.length > 0 && (
        <SeccionGrupos
          abierta={!!abiertas.grupos}
          onToggle={() => alternar('grupos')}
          grupos={grupos}
          grupoActivo={grupoActivo}
          grupoSeleccionado={grupoSeleccionado}
          orden={ordenGrupos}
          onOrden={setOrdenGrupos}
          onElegir={elegirGrupo}
          onRenameGroup={onRenameGroup ? renombrarGrupo : null}
        />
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
