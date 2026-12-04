import { BudgetCard } from '../../components/budgets/BudgetCard';
import { IncomesSection } from '../../components/income/IncomesSection';
import { InventoryAlert } from '../../components/inventory/InventoryAlert';
import { Suspense, lazy } from 'react';
import { TransferHistory } from '../../components/budgets/TransferHistory';
import { WeeklySummaryCard } from '../../components/budgets/WeeklySummaryCard';
import { SkeletonInicio } from '../../components/ui/Skeleton';
import { useDashboard } from './DashboardContext';

const MonthlyTrendChart = lazy(() =>
  import('../../components/expenses/MonthlyTrendChart').then((m) => ({ default: m.MonthlyTrendChart }))
);
const CategoryPieChart = lazy(() =>
  import('../../components/expenses/CategoryPieChart').then((m) => ({ default: m.CategoryPieChart }))
);

export function SeccionInicio() {
  const {
    allCategories,
    asignadoPorCategoria,
    catError,
    categories,
    cargandoInicio,
    cerrarResumen,
    closedMonths,
    equiposAtrasados,
    expenses,
    fundings,
    gastoMesPorCategoria,
    gastoSemanaPorCategoria,
    handleDeleteIncomeFromDetail,
    handleUndoTransfer,
    incomes,
    monthKey,
    mostrarResumen,
    resumenDeInventario,
    resumenItems,
    saldoPorCategoria,
    semanaPorCategoria,
    setDistributingIncome,
    setEditingIncome,
    setEditingTransfer,
    setFundingCategory,
    setNewRecordType,
    setPresetExpenseCategoryId,
    setShowManageCategories,
    setShowNewRecordModal,
    setSummaryModal,
    setTransferFromCategory,
    setViewingCategory,
    transfers,
  } = useDashboard();
  if (cargandoInicio) return <SkeletonInicio />;
  return (
    <>
      {mostrarResumen && (
        <WeeklySummaryCard items={resumenItems} categorias={allCategories} onDismiss={cerrarResumen} />
      )}
      {equiposAtrasados.length > 0 && (
        <InventoryAlert equipos={equiposAtrasados} resumen={resumenDeInventario} onOpen={(cat) => setViewingCategory(cat)} />
      )}
      <section className="dashboard__section dashboard__section--wide">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Categorías</h2>
          <button className="dashboard__add-link" onClick={() => setShowManageCategories(true)}>
            Editar
          </button>
        </div>

        {catError && <p className="dashboard__error">{catError}</p>}
        <div className="budget-scroll">
          {categories.map((cat) => (
            <BudgetCard
              key={cat.id}
              category={cat}
              asignado={asignadoPorCategoria[cat.id] || 0}
              saldo={saldoPorCategoria[cat.id] || 0}
              gastadoSemana={gastoSemanaPorCategoria[cat.id] || 0}
              gastadoMes={gastoMesPorCategoria[cat.id] || 0}
              semana={semanaPorCategoria[cat.id]}
              onOpenDetail={() => setViewingCategory(cat)}
              onAddExpense={() => {
                setPresetExpenseCategoryId(cat.id);
                setNewRecordType('expense');
                setShowNewRecordModal(true);
              }}
              onAddFunds={() => {
                setFundingCategory(cat);
              }}
              onOpenTransfer={() => {
                setTransferFromCategory(cat);
              }}
            />
          ))}
        </div>

        {transfers.length > 0 && (
          <div className="dashboard__transfers">
            <span className="dashboard__transfers-title">Movimientos entre categorías</span>
            <TransferHistory transfers={transfers} onUndo={handleUndoTransfer} onEdit={setEditingTransfer} />
          </div>
        )}
      </section>

      <section className="dashboard__section dashboard__section--wide">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Ingresos</h2>
        </div>
        <IncomesSection
          incomes={incomes}
          fundings={fundings}
          onEdit={setEditingIncome}
          onDelete={handleDeleteIncomeFromDetail}
          onDistribute={setDistributingIncome}
        />
      </section>

      <div className="dashboard__row">
        <section className="dashboard__section dashboard__section--half">
          <div className="dashboard__section-header">
            <h2 className="dashboard__section-title">Tendencia (últimos 6 meses)</h2>
            <button
              className="dashboard__add-link"
              onClick={() => setSummaryModal({ initialMonthKey: closedMonths[0] || null })}
            >
              📅 Resumen
            </button>
          </div>
          <Suspense fallback={<div className="trend-chart-skeleton" />}>
            <MonthlyTrendChart expenses={expenses} />
          </Suspense>
        </section>

        <section className="dashboard__section dashboard__section--half">
          <h2 className="dashboard__section-title">Gasto por categoría este mes</h2>
          <Suspense fallback={<div className="trend-chart-skeleton" />}>
            <CategoryPieChart expenses={expenses} categories={allCategories} monthKey={monthKey} />
          </Suspense>
        </section>
      </div>
    </>
  );
}
