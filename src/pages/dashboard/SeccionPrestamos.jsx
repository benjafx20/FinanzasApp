import { DebtsSection } from '../../components/debts/DebtsSection';
import { SkeletonLista } from '../../components/ui/Skeleton';
import { useDashboard } from './DashboardContext';

export function SeccionPrestamos() {
  const {
    cargandoPrestamos,
    debts,
    debtsError,
    handleDeleteDebt,
    handleMarkDebtPaid,
    setEditingDebt,
    setShowDebtModal,
  } = useDashboard();
  return (
    <section className="dashboard__section dashboard__section--wide">
      <div className="dashboard__section-header">
        <h2 className="dashboard__section-title">Deudas y préstamos</h2>
        <button className="dashboard__add-link" onClick={() => setShowDebtModal(true)}>+ Nueva</button>
      </div>
      {debtsError && <p className="dashboard__error">{debtsError}</p>}
      {cargandoPrestamos ? <SkeletonLista /> : <DebtsSection debts={debts} onMarkPaid={handleMarkDebtPaid} onEdit={setEditingDebt} onDelete={handleDeleteDebt} />}
    </section>
  );
}
