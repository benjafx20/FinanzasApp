import { CloseGoalForm } from '../../components/goals/CloseGoalForm';
import { DebtForm } from '../../components/debts/DebtForm';
import { ExpenseForm } from '../../components/expenses/ExpenseForm';
import { GoalForm } from '../../components/goals/GoalForm';
import { IncomeForm } from '../../components/income/IncomeForm';
import { Modal } from '../../components/ui/Modal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useDashboard } from './DashboardContext';

export function ModalesPrincipales() {
  const {
    addDebt,
    addGoal,
    asegurarSaldo,
    categories,
    categoryManagement,
    closeNewRecordModal,
    closingGoal,
    editingExpense,
    editingGoal,
    editingIncome,
    expenses,
    habits,
    handleAddExpense,
    handleAddIncome,
    handleEditGoal,
    handleEditIncomeSubmit,
    handleUpdateExpense,
    newRecordType,
    presetExpenseCategoryId,
    saldoPorCategoria,
    setClosingGoal,
    setEditingExpense,
    setEditingGoal,
    setEditingIncome,
    setGoalCompleted,
    setNewRecordType,
    setShowDebtModal,
    setShowGoalModal,
    showDebtModal,
    showGoalModal,
    showNewRecordModal,
    sugerenciasDeGrupos,
    totalByGoal,
  } = useDashboard();
  return (
    <>
  <Modal open={showNewRecordModal} onClose={closeNewRecordModal} title="Nuevo registro">
    <SegmentedControl
      options={[
        { value: 'expense', label: 'Gasto' },
        { value: 'income', label: 'Ingreso' },
      ]}
      value={newRecordType}
      onChange={setNewRecordType}
    />
    {newRecordType === 'expense' ? (
      categories.length > 0 && (
        <ExpenseForm
          categories={categories}
          expenses={expenses}
          defaultCategoryId={presetExpenseCategoryId}
          saldosPorCategoria={saldoPorCategoria}
          lookupHabit={habits.lookup}
          sugerirGrupos={sugerenciasDeGrupos}
          onSubmit={handleAddExpense}
          onDone={closeNewRecordModal}
          categoryManagement={categoryManagement}
        />
      )
    ) : (
      <IncomeForm
        categories={categories}
        etiquetasSugeridas={sugerenciasDeGrupos()}
        onSubmit={handleAddIncome}
        onDone={closeNewRecordModal}
      />
    )}
  </Modal>

  <Modal open={!!editingExpense} onClose={() => setEditingExpense(null)} title="Editar gasto">
    {editingExpense && (
      <ExpenseForm
        categories={categories}
        expenses={expenses}
        expense={editingExpense}
        saldosPorCategoria={saldoPorCategoria}
        lookupHabit={habits.lookup}
          sugerirGrupos={sugerenciasDeGrupos}
        onSubmit={handleUpdateExpense}
        onDone={() => setEditingExpense(null)}
        categoryManagement={categoryManagement}
      />
    )}
  </Modal>

  <Modal open={!!editingIncome} onClose={() => setEditingIncome(null)} title="Editar ingreso">
    {editingIncome && (
      <IncomeForm
        income={editingIncome}
        onSubmit={handleEditIncomeSubmit}
        onDone={() => setEditingIncome(null)}
      />
    )}
  </Modal>

  <Modal open={!!closingGoal} onClose={() => setClosingGoal(null)} title="Cerrar meta">
    {closingGoal && (
      <CloseGoalForm
        goal={closingGoal}
        onSubmit={(datos) => setGoalCompleted(closingGoal.id, true, datos)}
        onDone={() => setClosingGoal(null)}
      />
    )}
  </Modal>

  <Modal open={!!editingGoal} onClose={() => setEditingGoal(null)} title="Editar meta de ahorro">
    {editingGoal && (
      <GoalForm
        goal={editingGoal}
        ahorrado={totalByGoal(editingGoal.id)}
        categories={categories}
        saldoPorCategoria={saldoPorCategoria}
        onSubmit={(valores) => handleEditGoal(editingGoal, valores)}
        onDone={() => setEditingGoal(null)}
      />
    )}
  </Modal>

  <Modal open={showGoalModal} onClose={() => setShowGoalModal(false)} title="Nueva meta de ahorro">
    <GoalForm onSubmit={addGoal} onDone={() => setShowGoalModal(false)} />
  </Modal>

  <Modal open={showDebtModal} onClose={() => setShowDebtModal(false)} title="Deuda o préstamo">
    <DebtForm categories={categories} saldoPorCategoria={saldoPorCategoria} asegurarSaldo={asegurarSaldo} onSubmit={addDebt} onDone={() => setShowDebtModal(false)} />
  </Modal>
    </>
  );
}
