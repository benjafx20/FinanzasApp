import { GoalCard } from '../../components/goals/GoalCard';
import { OrdenSelect } from '../../components/ui/OrdenSelect';
import { RecurringExpenseRow } from '../../components/expenses/RecurringExpenseRow';
import { ordenar } from '../../utils/ordenar';
import { useMemo } from 'react';
import { useOrdenGuardado } from '../../hooks/useOrdenGuardado';
import { SkeletonLista } from '../../components/ui/Skeleton';
import { useDashboard } from './DashboardContext';

export function SeccionAhorro() {
  const {
    cargandoAhorro,
    goals,
    goalsError,
    handleCloseGoal,
    handleDeleteGoal,
    handleDeleteRecurring,
    handleReopenGoal,
    recurring,
    recurringError,
    setContributingGoal,
    setEditingGoal,
    setEditingRecurring,
    setShowGoalModal,
    setShowRecurringModal,
    setViewingGoal,
    toggleActivo,
    totalByGoal,
  } = useDashboard();
  const [ordenMetas, setOrdenMetas] = useOrdenGuardado('metas', 'original');
  const [ordenRecurrentes, setOrdenRecurrentes] = useOrdenGuardado('recurrentes', 'original');
  const metasOrdenadas = useMemo(
    () =>
      [...ordenar(goals, ordenMetas, {
        fecha: (g) => g.fecha_objetivo || '9999-12-31',
        monto: (g) => Number(g.monto_objetivo),
        nombre: (g) => g.nombre,
      })].sort((a, b) => Boolean(a.completed_at) - Boolean(b.completed_at)),
    [goals, ordenMetas]
  );
  const recurrentesOrdenados = useMemo(
    () =>
      ordenar(recurring, ordenRecurrentes, {
        fecha: (r) => Number(r.dia_mes),
        monto: (r) => Number(r.monto),
        nombre: (r) => r.nombre,
      }),
    [recurring, ordenRecurrentes]
  );

  return (
    <div className="dashboard__row">
      <section className="dashboard__section dashboard__section--half">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Metas de ahorro</h2>
          <button className="dashboard__add-link" onClick={() => setShowGoalModal(true)}>+ Nueva</button>
        </div>
        {goalsError && <p className="dashboard__error">{goalsError}</p>}
        {cargandoAhorro ? (
          <SkeletonLista filas={2} />
        ) : goals.length === 0 ? (
          <p className="dashboard__empty">Sin metas todavía. Crea una para empezar a ahorrar.</p>
        ) : (
          <>
          <OrdenSelect
            value={ordenMetas}
            onChange={setOrdenMetas}
            opciones={['original', 'fecha-asc', 'fecha-desc', 'monto-desc', 'monto-asc', 'nombre-asc', 'nombre-desc']}
            etiquetas={{ original: 'Orden original', 'fecha-asc': 'Fecha objetivo: más cercana', 'fecha-desc': 'Fecha objetivo: más lejana', 'monto-desc': 'Objetivo: mayor a menor', 'monto-asc': 'Objetivo: menor a mayor' }}
          />
          <div className="budget-scroll budget-scroll--compact">
            {metasOrdenadas.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                acumulado={totalByGoal(goal.id)}
                onAportar={() => setContributingGoal(goal)}
                onEdit={setEditingGoal}
                onVerAportes={setViewingGoal}
                onDelete={handleDeleteGoal}
                onCerrar={handleCloseGoal}
                onReabrir={handleReopenGoal}
              />
            ))}
          </div>
          </>
        )}
      </section>

      <section className="dashboard__section dashboard__section--half">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Gastos recurrentes</h2>
          <button className="dashboard__add-link" onClick={() => setShowRecurringModal(true)}>+ Nuevo</button>
        </div>
        {recurringError && <p className="dashboard__error">{recurringError}</p>}
        {cargandoAhorro ? (
          <SkeletonLista filas={2} />
        ) : recurring.length === 0 ? (
          <p className="dashboard__empty">Sin gastos recurrentes. Agrega arriendo, suscripciones, etc.</p>
        ) : (
          <>
          <OrdenSelect
            value={ordenRecurrentes}
            onChange={setOrdenRecurrentes}
            opciones={['original', 'fecha-asc', 'fecha-desc', 'monto-desc', 'monto-asc', 'nombre-asc', 'nombre-desc']}
            etiquetas={{ original: 'Orden original', 'fecha-asc': 'Día del mes: primero a último', 'fecha-desc': 'Día del mes: último a primero' }}
          />
          <div className="recurring-list">
            {recurrentesOrdenados.map((r) => (
              <RecurringExpenseRow
                key={r.id}
                recurring={r}
                onToggle={toggleActivo}
                onEdit={setEditingRecurring}
                onDelete={handleDeleteRecurring}
              />
            ))}
          </div>
          </>
        )}
      </section>
    </div>
  );
}
