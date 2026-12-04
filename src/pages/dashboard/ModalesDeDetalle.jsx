import { CategoryDetailModal } from '../../components/budgets/CategoryDetailModal';
import { CategoryForm } from '../../components/categories/CategoryForm';
import { DebtForm } from '../../components/debts/DebtForm';
import { DistributeIncomeForm } from '../../components/income/DistributeIncomeForm';
import { EditTransferForm } from '../../components/budgets/EditTransferForm';
import { GoalDetailModal } from '../../components/goals/GoalDetailModal';
import { ManageCategoriesModal } from '../../components/categories/ManageCategoriesModal';
import { Modal } from '../../components/ui/Modal';
import { MonthlySummaryModal } from '../../components/summary/MonthlySummaryModal';
import { PayDebtForm } from '../../components/debts/PayDebtForm';
import { RecurringExpenseForm } from '../../components/expenses/RecurringExpenseForm';
import { WeeklyPlanForm } from '../../components/budgets/WeeklyPlanForm';
import { alertar } from '../../utils/dialogs';
import { descartados, pendientes } from '../../utils/inventory';
import { avisarOk, mensajes } from '../../utils/avisos';
import { useDashboard } from './DashboardContext';

export function ModalesDeDetalle() {
  const {
    addIncomeFundings,
    allCategories,
    asegurarSaldo,
    asignadoPorCategoria,
    categories,
    categoriesHook,
    categoryManagement,
    closedMonths,
    debts,
    distributingIncome,
    editingCategoryDirect,
    editingDebt,
    editingPlan,
    editingRecurring,
    editingTransfer,
    equiposPorCategoria,
    expenses,
    expensesDeCategoriaEnDetalle,
    fundings,
    fundingsDeCategoriaEnDetalle,
    gastoMesPorCategoria,
    gastoSemanaPorCategoria,
    goals,
    handleCreateWeeklyPlan,
    handleDelete,
    handleDeleteCategoryFromDetail,
    handleDeleteContribution,
    handleDeleteIncomeFromDetail,
    handleRenameGroup,
    handleStopWeeklyPlan,
    handleUndoFunding,
    handleUpdateWeeklyPlan,
    inventoryStatus,
    markDebtAsPaid,
    payingDebt,
    planActivoPorCategoria,
    saldoPorCategoria,
    savingsContributions,
    semanaPorCategoria,
    setDistributingIncome,
    setEditingCategoryDirect,
    setEditingDebt,
    setEditingExpense,
    setEditingFunding,
    setEditingPlan,
    setEditingRecurring,
    setEditingTransfer,
    setEquipoVendido,
    setFundingCategory,
    setNewRecordType,
    setPayingDebt,
    setPresetExpenseCategoryId,
    setShowManageCategories,
    setShowNewRecordModal,
    setSummaryModal,
    setTransferFromCategory,
    setViewingCategory,
    setViewingGoal,
    setWeeklyPlanCategory,
    showManageCategories,
    sugerenciasDeGrupos,
    summaryModal,
    transfers,
    updateContribution,
    updateDebt,
    updateRecurring,
    updateTransfer,
    viewingCategory,
    viewingGoal,
    weeklyClosures,
    weeklyPlanCategory,
  } = useDashboard();
  return (
    <>
  <Modal open={!!editingDebt} onClose={() => setEditingDebt(null)} title="Editar deuda o préstamo">
    {editingDebt && (
      <DebtForm
        debt={editingDebt}
        categories={categories}
        saldoPorCategoria={saldoPorCategoria}
        asegurarSaldo={asegurarSaldo}
        onSubmit={(valores) => updateDebt(editingDebt.id, valores)}
        onDone={() => setEditingDebt(null)}
      />
    )}
  </Modal>

  <Modal open={!!payingDebt} onClose={() => setPayingDebt(null)} title="Marcar como saldada">
    {payingDebt && (
      <PayDebtForm
        debt={payingDebt}
        categories={categories}
        saldoPorCategoria={saldoPorCategoria}
        asegurarSaldo={asegurarSaldo}
        onSubmit={(debt, opciones) => markDebtAsPaid(debt.id, opciones)}
        onDone={() => setPayingDebt(null)}
      />
    )}
  </Modal>

  <Modal open={!!editingTransfer} onClose={() => setEditingTransfer(null)} title="Editar movimiento">
    {editingTransfer && (
      <EditTransferForm
        transfer={editingTransfer}
        disponibleOrigen={(saldoPorCategoria[editingTransfer.from_category_id] || 0) + Number(editingTransfer.monto)}
        onSubmit={(valores) => updateTransfer(editingTransfer.id, valores)}
        onDone={() => setEditingTransfer(null)}
      />
    )}
  </Modal>

  <Modal open={!!editingRecurring} onClose={() => setEditingRecurring(null)} title="Editar gasto recurrente">
    {editingRecurring && (
      <RecurringExpenseForm
        recurring={editingRecurring}
        categories={categories}
        onSubmit={(valores) => updateRecurring(editingRecurring.id, valores)}
        onDone={() => setEditingRecurring(null)}
        categoryManagement={categoryManagement}
      />
    )}
  </Modal>

  <GoalDetailModal
    goal={viewingGoal}
    contributions={savingsContributions}
    categories={categories}
    allCategories={allCategories}
    saldoPorCategoria={saldoPorCategoria}
    asegurarSaldo={asegurarSaldo}
    onUpdate={updateContribution}
    onDelete={handleDeleteContribution}
    onClose={() => setViewingGoal(null)}
  />

  <Modal open={!!editingPlan} onClose={() => setEditingPlan(null)} title="Editar presupuesto semanal">
    {editingPlan && (
      <WeeklyPlanForm
        category={editingPlan.category}
        saldo={saldoPorCategoria[editingPlan.category.id] || 0}
        otrasCategorias={categories.filter((c) => c.id !== editingPlan.category.id)}
        plan={editingPlan.plan}
        minSemanas={Math.max(1, ...weeklyClosures.filter((c) => c.plan_id === editingPlan.plan.id).map((c) => c.semana_num))}
        onSubmit={handleUpdateWeeklyPlan}
        onDone={() => setEditingPlan(null)}
      />
    )}
  </Modal>

  <Modal open={!!distributingIncome} onClose={() => setDistributingIncome(null)} title="Repartir ingreso">
    {distributingIncome && (() => {
      const repartido = fundings
        .filter((f) => f.income_id === distributingIncome.id)
        .reduce((sum, f) => sum + Number(f.monto), 0);
      return (
        <DistributeIncomeForm
          income={distributingIncome}
          restante={Math.max(0, Number(distributingIncome.monto) - repartido)}
          categories={categories}
          etiquetasSugeridas={sugerenciasDeGrupos()}
          onSubmit={(reparto, etiqueta) => addIncomeFundings(distributingIncome.id, reparto, etiqueta)}
          onDone={() => setDistributingIncome(null)}
        />
      );
    })()}
  </Modal>

  <Modal open={!!weeklyPlanCategory} onClose={() => setWeeklyPlanCategory(null)} title="Presupuesto semanal">
    {weeklyPlanCategory && (
      <WeeklyPlanForm
        category={weeklyPlanCategory}
        saldo={saldoPorCategoria[weeklyPlanCategory.id] || 0}
        otrasCategorias={categories.filter((c) => c.id !== weeklyPlanCategory.id)}
        onSubmit={handleCreateWeeklyPlan}
        onDone={() => setWeeklyPlanCategory(null)}
      />
    )}
  </Modal>

  <Modal open={!!viewingCategory} onClose={() => setViewingCategory(null)} title="Detalle de categoría">
    {viewingCategory && (
      <CategoryDetailModal
        category={viewingCategory}
        asignado={asignadoPorCategoria[viewingCategory.id] || 0}
        saldo={saldoPorCategoria[viewingCategory.id] || 0}
        gastadoSemana={gastoSemanaPorCategoria[viewingCategory.id] || 0}
        gastadoMes={gastoMesPorCategoria[viewingCategory.id] || 0}
        fundingsDeCategoria={fundingsDeCategoriaEnDetalle}
        onUndoFunding={handleUndoFunding}
        onDeleteIncome={handleDeleteIncomeFromDetail}
        onEditFunding={(f) => {
          setViewingCategory(null);
          setEditingFunding(f);
        }}
        plan={planActivoPorCategoria[viewingCategory.id]}
        semana={semanaPorCategoria[viewingCategory.id]}
        nombreCategoriaSobrante={
          allCategories.find((c) => c.id === planActivoPorCategoria[viewingCategory.id]?.sobrante_category_id)?.nombre
        }
        onActivarPresupuesto={() => {
          setWeeklyPlanCategory(viewingCategory);
          setViewingCategory(null);
        }}
        onRenameGroup={(nombre) => handleRenameGroup(viewingCategory.id, nombre)}
        esInventario={!!allCategories.find((c) => c.id === viewingCategory.id)?.es_inventario}
        equipos={pendientes(equiposPorCategoria[viewingCategory.id] || [])}
        descartados={descartados(equiposPorCategoria[viewingCategory.id] || [])}
        onVendido={(nombre) => {
          setEquipoVendido(nombre);
          setFundingCategory(viewingCategory);
          setViewingCategory(null);
        }}
        onMarcarEquipo={(nombre, estado) =>
          inventoryStatus
            .setEstado(viewingCategory.id, nombre, estado)
            .then(() => avisarOk(mensajes.equipo({ nombre, estado })))
            .catch((err) => alertar(err.message))
        }
        onToggleInventario={(valor) => categoriesHook.setInventario(viewingCategory.id, valor).catch((err) => alertar(err.message))}
        onEditarPresupuesto={(plan) => {
          setEditingPlan({ category: viewingCategory, plan });
          setViewingCategory(null);
        }}
        onApagarPresupuesto={handleStopWeeklyPlan}
        expensesDeCategoria={expensesDeCategoriaEnDetalle}
        onAddExpense={() => {
          setPresetExpenseCategoryId(viewingCategory.id);
          setNewRecordType('expense');
          setViewingCategory(null);
          setShowNewRecordModal(true);
        }}
        onAddFunds={() => {
          setFundingCategory(viewingCategory);
          setViewingCategory(null);
        }}
        onOpenTransfer={() => {
          setTransferFromCategory(viewingCategory);
          setViewingCategory(null);
        }}
        onEditCategory={() => setEditingCategoryDirect(viewingCategory)}
        onDeleteCategory={() => handleDeleteCategoryFromDetail(viewingCategory)}
        onEditExpense={(exp) => {
          setViewingCategory(null);
          setEditingExpense(exp);
        }}
        onDeleteExpense={handleDelete}
      />
    )}
  </Modal>

  <Modal open={!!editingCategoryDirect} onClose={() => setEditingCategoryDirect(null)} title="Editar categoría">
    {editingCategoryDirect && (
      <CategoryForm
        category={editingCategoryDirect}
        onSubmit={(values) => categoryManagement.updateCategory(editingCategoryDirect.id, values)}
        onDone={() => setEditingCategoryDirect(null)}
      />
    )}
  </Modal>

  <Modal open={showManageCategories} onClose={() => setShowManageCategories(false)} title="Editar categorías">
    <ManageCategoriesModal
      categories={allCategories}
      onMove={categoriesHook.moveCategory}
      onToggleHidden={categoriesHook.setHidden}
      onCheckUsage={categoriesHook.checkCategoryUsage}
      onDelete={categoriesHook.deleteCategory}
      onUpdate={categoriesHook.updateCategory}
      onAdd={categoriesHook.addCategory}
    />
  </Modal>

  <MonthlySummaryModal
    open={!!summaryModal}
    onClose={() => setSummaryModal(null)}
    closedMonths={closedMonths}
    initialMonthKey={summaryModal?.initialMonthKey}
    expenses={expenses}
    fundings={fundings}
    transfers={transfers}
    contributions={savingsContributions}
    goals={goals}
    debts={debts}
    categories={allCategories}
  />
    </>
  );
}
