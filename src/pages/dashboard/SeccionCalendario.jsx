import { ExpenseCalendar } from '../../components/expenses/ExpenseCalendar';
import { SkeletonLista } from '../../components/ui/Skeleton';
import { useDashboard } from './DashboardContext';

export function SeccionCalendario() {
  const {
    cargandoGastos,
    expenses,
    handleDelete,
    setEditingExpense,
    setShowCalendar,
    showCalendar,
  } = useDashboard();
  return (
    <section className="dashboard__section dashboard__section--wide">
      <div className="dashboard__section-header">
        <h2 className="dashboard__section-title">Calendario de gastos</h2>
        <button className="dashboard__add-link" onClick={() => setShowCalendar((v) => !v)}>
          {showCalendar ? 'Ocultar' : 'Ver calendario'}
        </button>
      </div>
      {showCalendar && cargandoGastos && <SkeletonLista filas={3} />}
      {showCalendar && !cargandoGastos && (
        <ExpenseCalendar expenses={expenses} onEdit={setEditingExpense} onDelete={handleDelete} />
      )}
    </section>
  );
}
