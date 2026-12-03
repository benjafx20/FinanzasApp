import { useState, useMemo } from 'react';
import { useOrdenGuardado } from '../../hooks/useOrdenGuardado';
import { Search, X, Receipt, TrendingUp, ArrowUpRight, ArrowDownLeft, SlidersHorizontal } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { CategoryIcon } from '../../utils/CategoryIcon';
import { searchAll, filtrarResultados, cantidadFiltros, FILTROS_VACIOS } from '../../utils/globalSearch';
import { Amount } from '../ui/Amount';
import { OrdenSelect } from '../ui/OrdenSelect';
import { ordenar } from '../../utils/ordenar';
import './GlobalSearchModal.css';

function ResultIcon({ resultado }) {
  if (resultado.tipo === 'gasto') {
    const cat = resultado.raw.categories;
    return (
      <span className="global-search__icon" style={{ background: `${cat?.color || '#6B7280'}22`, color: cat?.color || '#6B7280' }}>
        <CategoryIcon name={cat?.icono} size={15} />
      </span>
    );
  }
  if (resultado.tipo === 'ingreso') {
    return (
      <span className="global-search__icon global-search__icon--mint">
        <TrendingUp size={15} />
      </span>
    );
  }
  const esPrestamo = resultado.raw.tipo === 'prestado';
  return (
    <span className={`global-search__icon ${esPrestamo ? 'global-search__icon--mint' : 'global-search__icon--coral'}`}>
      {esPrestamo ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}
    </span>
  );
}

export function GlobalSearchModal({ open, onClose, expenses, incomes, debts, categories, onSelectExpense, onSelectIncome }) {
  const [query, setQuery] = useState('');
  const [orden, setOrden] = useOrdenGuardado('buscador', 'fecha-desc');
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [verFiltros, setVerFiltros] = useState(false);
  const cambiar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }));
  const nFiltros = cantidadFiltros(filtros);

  const resultados = useMemo(
    () =>
      ordenar(filtrarResultados(searchAll({ query, expenses, incomes, debts, categories, permitirVacio: nFiltros > 0 }), filtros), orden, {
        fecha: (r) => r.fecha,
        monto: (r) => r.monto,
        nombre: (r) => r.subtitulo || r.titulo,
      }),
    [query, expenses, incomes, debts, categories, orden, filtros, nFiltros]
  );
  const nombreTipo = { gasto: 'Gasto', ingreso: 'Ingreso', deuda: 'Deuda' };

  const handleSelect = (resultado) => {
    if (resultado.tipo === 'gasto') onSelectExpense(resultado.raw);
    if (resultado.tipo === 'ingreso') onSelectIncome(resultado.raw);
    // Las deudas no tienen un formulario de edición propio todavía — se
    // dejan solo como resultado informativo.
    if (resultado.tipo !== 'deuda') onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Buscar">
      <div className="global-search">
        <div className="global-search__input-wrap">
          <Search size={16} className="global-search__input-icon" />
          <input
            type="text"
            className="global-search__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca por nota, grupo, categoría o persona…"
            autoFocus
          />
          {query && (
            <button className="global-search__clear" onClick={() => setQuery('')} aria-label="Limpiar">
              <X size={14} />
            </button>
          )}
        </div>

        <button type="button" className="global-search__filtros-boton" onClick={() => setVerFiltros((v) => !v)} aria-expanded={verFiltros}>
          <SlidersHorizontal size={14} /> Filtros{nFiltros > 0 ? ` (${nFiltros})` : ''}
        </button>
        {verFiltros && (
          <div className="global-search__filtros">
            <div className="global-search__tipos">
              {[['todos', 'Todo'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['deuda', 'Deudas']].map(([valor, texto]) => (
                <button
                  key={valor}
                  type="button"
                  className={`global-search__tipo ${filtros.tipo === valor ? 'global-search__tipo--activo' : ''}`}
                  onClick={() => cambiar('tipo', valor)}
                >
                  {texto}
                </button>
              ))}
            </div>
            <label className="global-search__campo">
              Categoría (solo gastos)
              <select value={filtros.categoryId} onChange={(e) => cambiar('categoryId', e.target.value)}>
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </label>
            <div className="global-search__fila">
              <label className="global-search__campo">
                Desde
                <input type="date" value={filtros.desde} onChange={(e) => cambiar('desde', e.target.value)} />
              </label>
              <label className="global-search__campo">
                Hasta
                <input type="date" value={filtros.hasta} onChange={(e) => cambiar('hasta', e.target.value)} />
              </label>
            </div>
            <div className="global-search__fila">
              <label className="global-search__campo">
                Monto mínimo
                <input type="number" inputMode="numeric" min="0" value={filtros.min} onChange={(e) => cambiar('min', e.target.value)} />
              </label>
              <label className="global-search__campo">
                Monto máximo
                <input type="number" inputMode="numeric" min="0" value={filtros.max} onChange={(e) => cambiar('max', e.target.value)} />
              </label>
            </div>
            {nFiltros > 0 && (
              <button type="button" className="global-search__limpiar" onClick={() => setFiltros(FILTROS_VACIOS)}>
                Limpiar filtros
              </button>
            )}
          </div>
        )}

        {!query.trim() && nFiltros === 0 ? (
          <p className="global-search__hint">
            <Receipt size={14} /> Busca entre tus gastos, ingresos y deudas a la vez.
          </p>
        ) : resultados.length === 0 ? (
          <p className="global-search__hint">{query.trim() ? `Sin resultados para "${query}".` : 'Sin resultados con esos filtros.'}</p>
        ) : (
          <>
          <div className="global-search__orden">
            <OrdenSelect value={orden} onChange={setOrden} />
            <span>{resultados.length === 1 ? '1 resultado' : `${resultados.length} resultados`}</span>
          </div>
          <div className="global-search__lista">
            {resultados.map((r) => (
              <button
                key={`${r.tipo}-${r.id}`}
                className={`global-search__item ${r.tipo === 'deuda' ? 'global-search__item--sin-click' : ''}`}
                onClick={() => handleSelect(r)}
              >
                <ResultIcon resultado={r} />
                <div className="global-search__info">
                  <span className="global-search__titulo">{r.titulo}</span>
                  <span className="global-search__subtitulo">
                    {nombreTipo[r.tipo]}
                    {r.subtitulo ? ` · ${r.subtitulo}` : ''}
                  </span>
                </div>
                <div className="global-search__right">
                  <span className="global-search__monto"><Amount value={r.monto} /></span>
                  <span className="global-search__fecha">
                    {new Date(r.fecha + 'T00:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </button>
            ))}
          </div>
          </>
        )}
      </div>
    </Modal>
  );
}
