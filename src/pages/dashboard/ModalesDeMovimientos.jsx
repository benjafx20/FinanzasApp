import { AddFundingForm } from '../../components/budgets/AddFundingForm';
import { AssistantModal } from '../../components/assistant/AssistantModal';
import { ContributionForm } from '../../components/goals/ContributionForm';
import { EditFundingModal } from '../../components/budgets/EditFundingModal';
import { GlobalSearchModal } from '../../components/search/GlobalSearchModal';
import { IncomeAdjustModal } from '../../components/budgets/IncomeAdjustModal';
import { Modal } from '../../components/ui/Modal';
import { RecurringExpenseForm } from '../../components/expenses/RecurringExpenseForm';
import { SettingsModal } from '../../components/settings/SettingsModal';
import { TransferForm } from '../../components/budgets/TransferForm';
import { useDashboard } from './DashboardContext';

export function ModalesDeMovimientos() {
  const {
    addContribution,
    addRecurring,
    addTransfer,
    ajustando,
    allCategories,
    asegurarSaldo,
    cancelarAjuste,
    categories,
    categoryManagement,
    confirmarAjuste,
    contributingGoal,
    debts,
    editingFunding,
    equipoVendido,
    expenses,
    financialContext,
    fundingCategory,
    fundings,
    goals,
    handleAddFunding,
    incomeAjuste,
    incomes,
    recurring,
    saldoPorCategoria,
    savingsContributions,
    setContributingGoal,
    setEditingExpense,
    setEditingFunding,
    setEditingIncome,
    setEquipoVendido,
    setFundingCategory,
    setShowAssistant,
    setShowRecurringModal,
    setShowSearchModal,
    setShowSettings,
    setTransferFromCategory,
    showAssistant,
    showRecurringModal,
    showSearchModal,
    showSettings,
    replayOnboarding,
    sugerenciasDeGrupos,
    transferFromCategory,
    transfers,
    updateFunding,
    user,
    volverAEditar,
    weeklyPlans,
  } = useDashboard();
  return (
    <>
  <GlobalSearchModal
    open={showSearchModal}
    onClose={() => setShowSearchModal(false)}
    expenses={expenses}
    incomes={incomes}
    debts={debts}
    categories={allCategories}
    onSelectExpense={setEditingExpense}
    onSelectIncome={setEditingIncome}
  />

  <AssistantModal
    open={showAssistant}
    onClose={() => setShowAssistant(false)}
    context={financialContext}
  />

  <Modal
    open={!!contributingGoal}
    onClose={() => setContributingGoal(null)}
    title="Registrar aporte"
  >
    {contributingGoal && (
      <ContributionForm
        goal={contributingGoal}
        categories={categories}
        saldoPorCategoria={saldoPorCategoria}
        asegurarSaldo={asegurarSaldo}
        onSubmit={addContribution}
        onDone={() => setContributingGoal(null)}
      />
    )}
  </Modal>

  <Modal open={showRecurringModal} onClose={() => setShowRecurringModal(false)} title="Nuevo gasto recurrente">
    {categories.length > 0 && (
      <RecurringExpenseForm
        categories={categories}
        onSubmit={addRecurring}
        onDone={() => setShowRecurringModal(false)}
        categoryManagement={categoryManagement}
      />
    )}
  </Modal>

  <Modal
    open={!!transferFromCategory}
    onClose={() => setTransferFromCategory(null)}
    title="Mover plata"
  >
    {transferFromCategory && (
      <TransferForm
        fromCategory={transferFromCategory}
        disponibleOrigen={saldoPorCategoria[transferFromCategory.id] || 0}
        categories={categories}
        onSubmit={addTransfer}
        onDone={() => setTransferFromCategory(null)}
      />
    )}
  </Modal>

  <Modal
    open={!!fundingCategory}
    onClose={() => {
      setFundingCategory(null);
      setEquipoVendido(null);
    }}
    title={equipoVendido ? 'Marcar como vendido' : 'Agregar plata'}
  >
    {fundingCategory && (
      <AddFundingForm
        category={fundingCategory}
        equipoVendido={equipoVendido}
        etiquetasSugeridas={sugerenciasDeGrupos(fundingCategory.id)}
        onSubmit={handleAddFunding}
        onDone={() => {
          setFundingCategory(null);
          setEquipoVendido(null);
        }}
      />
    )}
  </Modal>

  <SettingsModal
    open={showSettings}
    onShowHelp={replayOnboarding}
    onClose={() => setShowSettings(false)}
    userId={user?.id}
    datos={{
      expenses,
      incomes,
      fundings,
      transfers,
      goals,
      contributions: savingsContributions,
      debts,
      recurring,
      plans: weeklyPlans,
      categories: allCategories,
      saldoPorCategoria,
    }}
  />

  <EditFundingModal
    funding={editingFunding}
    onClose={() => setEditingFunding(null)}
    incomes={incomes}
    fundings={fundings}
    allCategories={allCategories}
    saldoPorCategoria={saldoPorCategoria}
    etiquetasSugeridas={editingFunding ? sugerenciasDeGrupos(editingFunding.category_id) : []}
    onSubmit={(cambios) => updateFunding(editingFunding.id, cambios)}
  />

  <IncomeAdjustModal
    ajuste={incomeAjuste}
    ajustando={ajustando}
    onConfirm={confirmarAjuste}
    onBack={volverAEditar}
    onClose={cancelarAjuste}
  />
    </>
  );
}
