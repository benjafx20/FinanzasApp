import { useState, useMemo, useCallback, useEffect } from 'react';
import { useInventoryStatus } from '../hooks/useInventoryStatus';
import { useTotalesYSaldos } from '../hooks/useTotalesYSaldos';
import { useInventarioEquipos } from '../hooks/useInventarioEquipos';
import { useAccionesConAviso } from '../hooks/useAccionesConAviso';
import { useAsegurarSaldo } from '../hooks/useAsegurarSaldo';
import { useAccionesGastos } from '../hooks/useAccionesGastos';
import { useAccionesMetas } from '../hooks/useAccionesMetas';
import { useAccionesPresupuesto } from '../hooks/useAccionesPresupuesto';
import { useAccionesDeudas } from '../hooks/useAccionesDeudas';
import { useAccionesDinero } from '../hooks/useAccionesDinero';
import { mensajes, avisarOk } from '../utils/avisos';
import { useMerchantHabits } from '../hooks/useMerchantHabits';
import { confirmar } from '../utils/dialogs';
import { useAuth } from '../hooks/useAuth';
import { useCategories } from '../hooks/useCategories';
import { useExpenses } from '../hooks/useExpenses';
import { useBudgetTransfers } from '../hooks/useBudgetTransfers';
import { useCategoryFundings } from '../hooks/useCategoryFundings';
import { useSavingsGoals } from '../hooks/useSavingsGoals';
import { useIncomes } from '../hooks/useIncomes';
import { useRecurringExpenses } from '../hooks/useRecurringExpenses';
import { useDebts } from '../hooks/useDebts';
import { Header } from '../components/layout/Header';
import { useWeeklyBudgetView } from '../hooks/useWeeklyBudgetView';
import { useIncomeAdjustment } from '../hooks/useIncomeAdjustment';
import { limpiarBoletasHuerfanas } from '../utils/receiptCleanup';
import { useWeeklyPlans } from '../hooks/useWeeklyPlans';
import { OnboardingModal } from '../components/onboarding/OnboardingModal';
import { useOnboarding } from '../hooks/useOnboarding';
import { useRefetchOnFocus } from '../hooks/useRefetchOnFocus';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePendingSync } from '../hooks/usePendingSync';
import { PendingSyncBanner } from '../components/layout/PendingSyncBanner';
import { OfflineBanner } from '../components/layout/OfflineBanner';
import { getClosedMonths, resumenAutomaticoPendiente } from '../utils/monthlySummary';
import { buildFinancialContext } from '../utils/buildFinancialContext';
import { getCurrentMonthKey } from '../utils/dateHelpers';
import { DashboardProvider } from './dashboard/DashboardContext';
import { SeccionInicio } from './dashboard/SeccionInicio';
import { SeccionAhorro } from './dashboard/SeccionAhorro';
import { SeccionPrestamos } from './dashboard/SeccionPrestamos';
import { SeccionCalendario } from './dashboard/SeccionCalendario';
import { ModalesPrincipales } from './dashboard/ModalesPrincipales';
import { ModalesDeMovimientos } from './dashboard/ModalesDeMovimientos';
import { ModalesDeDetalle } from './dashboard/ModalesDeDetalle';
import './Dashboard.css';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const isOnline = useOnlineStatus();
  const categoriesHook = useCategories(user?.id);
  const { categories, allCategories, error: catError } = categoriesHook;

  const [showNewRecordModal, setShowNewRecordModal] = useState(false);
  const [newRecordType, setNewRecordType] = useState('expense'); // 'expense' | 'income'
  const [presetExpenseCategoryId, setPresetExpenseCategoryId] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [editingIncome, setEditingIncome] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const habits = useMerchantHabits(user?.id);
  const inventoryStatus = useInventoryStatus(user?.id);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [closingGoal, setClosingGoal] = useState(null);
  const [contributingGoal, setContributingGoal] = useState(null);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [transferFromCategory, setTransferFromCategory] = useState(null);
  const [fundingCategory, setFundingCategory] = useState(null);
  // Equipo del inventario que se está marcando como vendido (abre "Agregar plata" con su grupo).
  const [equipoVendido, setEquipoVendido] = useState(null);
  const [weeklyPlanCategory, setWeeklyPlanCategory] = useState(null);
  const [editingFunding, setEditingFunding] = useState(null);
  const [viewingCategory, setViewingCategory] = useState(null);
  const [editingCategoryDirect, setEditingCategoryDirect] = useState(null);
  const [showManageCategories, setShowManageCategories] = useState(false);
  const [summaryModal, setSummaryModal] = useState(null); // null | { initialMonthKey }
  const [showDebtModal, setShowDebtModal] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);
  const [payingDebt, setPayingDebt] = useState(null);
  const [editingTransfer, setEditingTransfer] = useState(null);
  const [editingRecurring, setEditingRecurring] = useState(null);
  const [viewingGoal, setViewingGoal] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [distributingIncome, setDistributingIncome] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [activeSection, setActiveSection] = useState(() => {
    if (typeof window === 'undefined') return 'overview';
    const hash = window.location.hash.replace('#', '');
    return ['overview', 'savings', 'debts', 'calendar'].includes(hash)
      ? hash
      : 'overview';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${activeSection}`);
    }
  }, [activeSection]);

  const monthKey = getCurrentMonthKey();

  const {
    expenses,
    loading: expensesLoading,
    addExpense,
    updateExpense,
    deleteExpense,
    renameEtiqueta: renameEtiquetaGastos,
    refetch: refetchExpenses,
    syncPendingExpenses,
  } = useExpenses(user?.id);
  const {
    transfers,
    addTransfer: addTransferBase,
    updateTransfer: updateTransferBase,
    deleteTransfer,
    refetch: refetchTransfers,
  } = useBudgetTransfers(user?.id);
  const {
    fundings,
    loading: fundingsLoading,
    addManualFunding: addManualFundingBase,
    addIncomeFundings: addIncomeFundingsBase,
    updateFunding: updateFundingBase,
    deleteFunding,
    deleteFundingsByIncome,
    renameEtiqueta: renameEtiquetaAportes,
    refetch: refetchFundings,
  } = useCategoryFundings(user?.id);
  const {
    goals,
    loading: goalsLoading,
    contributions: savingsContributions,
    error: goalsError,
    addGoal: addGoalBase,
    updateGoal,
    deleteGoal,
    setGoalCompleted: setGoalCompletedBase,
    addContribution: addContributionBase,
    updateContribution,
    deleteContribution,
    totalByGoal,
    refetch: refetchGoals,
  } = useSavingsGoals(user?.id);
  const {
    debts,
    loading: debtsLoading,
    error: debtsError,
    addDebt: addDebtBase,
    updateDebt: updateDebtBase,
    markAsPaid: markDebtAsPaidBase,
    deleteDebt,
    refetch: refetchDebts,
  } = useDebts(user?.id);
  const {
    incomes,
    loading: incomesLoading,
    addIncome,
    updateIncome,
    deleteIncome,
    refetch: refetchIncomes,
  } = useIncomes(user?.id);
  const {
    recurring,
    loading: recurringLoading,
    error: recurringError,
    addRecurring: addRecurringBase,
    updateRecurring: updateRecurringBase,
    toggleActivo,
    deleteRecurring,
    refetch: refetchRecurring,
  } = useRecurringExpenses(user?.id);
  const {
    plans: weeklyPlans,
    closures: weeklyClosures,
    createPlan: createWeeklyPlan,
    updatePlan: updateWeeklyPlan,
    stopPlan: stopWeeklyPlanBase,
    refetch: refetchWeeklyPlans,
  } = useWeeklyPlans(user?.id);
  const { show: showOnboarding, finish: finishOnboarding, replay: replayOnboarding } = useOnboarding(user?.id);

  // Si la app estuvo en segundo plano y la sesión quedó vencida, al volver
  // se refresca la sesión y se vuelven a pedir todos los datos.
  useRefetchOnFocus([
    refetchExpenses,
    syncPendingExpenses,
    refetchTransfers,
    refetchFundings,
    refetchGoals,
    refetchIncomes,
    refetchRecurring,
    refetchDebts,
    refetchWeeklyPlans,
    categoriesHook.refetch,
  ]);

  // Ingresos, aportes a categorías y aportes a metas hechos sin conexión: se suben
  // solos al volver la señal y, al terminar, se recargan las listas.
  const pendingSync = usePendingSync(user?.id, {
    onSynced: () => Promise.all([refetchIncomes(), refetchFundings(), refetchGoals()]),
  });

  const {
    totalMes,
    totalSemana,
    gastoSemanaPorCategoria,
    gastoMesPorCategoria,
    movimientosDeuda,
    asignadoPorCategoria,
    saldoPorCategoria,
    balanceTotal,
    enMetas,
  } = useTotalesYSaldos({ expenses, debts, allCategories, fundings, transfers, savingsContributions, goals, monthKey });

  const {
    addTransfer,
    updateTransfer,
    updateFunding,
    addIncomeFundings,
    addManualFunding,
    addGoal,
    setGoalCompleted,
    addContribution,
    addDebt,
    updateDebt,
    markDebtAsPaid,
    addRecurring,
    updateRecurring,
    stopWeeklyPlan,
  } = useAccionesConAviso({
    base: {
      addTransfer: addTransferBase,
      updateTransfer: updateTransferBase,
      updateFunding: updateFundingBase,
      addIncomeFundings: addIncomeFundingsBase,
      addManualFunding: addManualFundingBase,
      addGoal: addGoalBase,
      setGoalCompleted: setGoalCompletedBase,
      addContribution: addContributionBase,
      addDebt: addDebtBase,
      updateDebt: updateDebtBase,
      markDebtAsPaid: markDebtAsPaidBase,
      addRecurring: addRecurringBase,
      updateRecurring: updateRecurringBase,
      stopWeeklyPlan: stopWeeklyPlanBase,
    },
    allCategories,
    saldoPorCategoria,
    goals,
    debts,
    weeklyPlans,
  });

  const cargandoInicio = categoriesHook.loading || expensesLoading || fundingsLoading || incomesLoading;
  const cargandoAhorro = goalsLoading || recurringLoading;
  const cargandoPrestamos = debtsLoading;
  const cargandoGastos = expensesLoading;

  const financialContext = useMemo(
    () => buildFinancialContext({
      expenses,
      incomes,
      categories: allCategories,
      saldoPorCategoria,
      asignadoPorCategoria,
      debts,
      goals,
      totalByGoal,
      balanceTotal: balanceTotal + enMetas,
      monthKey,
    }),
    [expenses, incomes, allCategories, saldoPorCategoria, asignadoPorCategoria, debts, goals, totalByGoal, balanceTotal, enMetas, monthKey]
  );

  const closedMonths = useMemo(
    () => getClosedMonths({ expenses, fundings, transfers, contributions: savingsContributions, debts }, monthKey),
    [expenses, fundings, transfers, savingsContributions, debts, monthKey]
  );

  // Al abrir la app en un mes nuevo, muestra una sola vez el resumen del mes recién
  // cerrado (el mes anterior). Se guarda en localStorage cuál ya se mostró.
  useEffect(() => {
    let yaVisto = null;
    try {
      yaVisto = localStorage.getItem('finanzas_resumen_mes_visto');
    } catch {
      // Sin localStorage no se auto-muestra; sigue disponible desde el botón de resumen mensual.
    }
    const mes = resumenAutomaticoPendiente({ monthKey, closedMonths, yaVisto });
    if (!mes) return;
    try {
      localStorage.setItem('finanzas_resumen_mes_visto', mes);
    } catch {
      // Si falla, se podría volver a mostrar la próxima vez; no es grave.
    }
    setSummaryModal({ initialMonthKey: mes });
  }, [closedMonths, monthKey]);

  const expensesDeCategoriaEnDetalle = useMemo(() => {
    if (!viewingCategory) return [];
    return expenses.filter((e) => e.category_id === viewingCategory.id);
  }, [expenses, viewingCategory]);

  const fundingsDeCategoriaEnDetalle = useMemo(() => {
    if (!viewingCategory) return [];
    return fundings.filter((f) => f.category_id === viewingCategory.id);
  }, [fundings, viewingCategory]);

  const { equiposPorCategoria, resumenDeInventario, equiposAtrasados, etiquetasConocidas, sugerenciasDeGrupos } =
    useInventarioEquipos({ allCategories, expenses, fundings, estados: inventoryStatus.estados });

  const {
    planActivoPorCategoria,
    semanaPorCategoria,
    resumenItems,
    mostrarResumen,
    cerrarResumen,
    handleStopWeeklyPlan,
  } = useWeeklyBudgetView({ weeklyPlans, weeklyClosures, expenses, fundings, transfers, savingsContributions, movimientosDeuda, saldoPorCategoria, stopWeeklyPlan });

  const {
    incomeAjuste,
    ajustando,
    handleEditIncomeSubmit,
    confirmarAjuste,
    volverAEditar,
    cancelarAjuste,
  } = useIncomeAdjustment({
    editingIncome,
    setEditingIncome,
    fundings,
    allCategories,
    saldoPorCategoria,
    updateIncome,
    updateFunding: updateFundingBase,
    refetchFundings,
  });

  // Fotos de boletas que quedaron sin gasto asociado (a lo más una vez al día).
  useEffect(() => {
    if (user?.id) limpiarBoletasHuerfanas(user.id);
  }, [user?.id]);

  const categoryManagement = {
    allCategories,
    addCategory: async (valores) => {
      const r = await categoriesHook.addCategory(valores);
      avisarOk(mensajes.categoriaCreada({ nombre: valores.nombre }));
      return r;
    },
    updateCategory: async (id, valores) => {
      const r = await categoriesHook.updateCategory(id, valores);
      avisarOk(mensajes.categoriaActualizada({ nombre: valores.nombre ?? allCategories.find((c) => c.id === id)?.nombre ?? 'la categoría' }));
      return r;
    },
    moveCategory: categoriesHook.moveCategory,
    setHidden: categoriesHook.setHidden,
    // Además de lo que usa, devuelve el saldo: con plata adentro no se puede eliminar.
    checkCategoryUsage: async (categoryId) => ({
      ...(await categoriesHook.checkCategoryUsage(categoryId)),
      saldo: saldoPorCategoria[categoryId] || 0,
    }),
    deleteCategory: async (id) => {
      const nombre = allCategories.find((c) => c.id === id)?.nombre ?? 'la categoría';
      const r = await categoriesHook.deleteCategory(id);
      avisarOk(mensajes.categoriaEliminada({ nombre }));
      return r;
    },
  };

  const { asegurarSaldo } = useAsegurarSaldo({
    addTransfer,
    allCategories,
    categories,
    saldoPorCategoria,
  });

  const { handleDelete, handleAddExpense, handleUpdateExpense, handleRenameGroup } = useAccionesGastos({
    addExpense,
    allCategories,
    asegurarSaldo,
    deleteExpense,
    editingExpense,
    etiquetasConocidas,
    expenses,
    habits,
    inventoryStatus,
    refetchExpenses,
    renameEtiquetaAportes,
    renameEtiquetaGastos,
    saldoPorCategoria,
    updateExpense,
  });

  const { handleDeleteGoal, handleDeleteContribution, handleEditGoal, handleCloseGoal, handleReopenGoal } = useAccionesMetas({
    addContributionBase,
    asegurarSaldo,
    deleteContribution,
    deleteGoal,
    goals,
    refetchGoals,
    savingsContributions,
    setClosingGoal,
    setGoalCompleted,
    updateContribution,
    updateGoal,
  });

  const { handleCreateWeeklyPlan, handleUpdateWeeklyPlan } = useAccionesPresupuesto({
    allCategories,
    asegurarSaldo,
    createWeeklyPlan,
    editingPlan,
    updateWeeklyPlan,
  });

  const { handleMarkDebtPaid, handleDeleteDebt, handleDeleteRecurring } = useAccionesDeudas({
    deleteDebt,
    deleteRecurring,
    recurring,
    refetchDebts,
    refetchRecurring,
    setPayingDebt,
  });

  const { handleUndoTransfer, handleUndoFunding, handleDeleteIncomeFromDetail, handleDeleteCategoryFromDetail, handleAddIncome, handleAddFunding } = useAccionesDinero({
    addIncome,
    addIncomeFundingsBase,
    addManualFunding,
    categoriesHook,
    categoryManagement,
    deleteFunding,
    deleteFundingsByIncome,
    deleteIncome,
    deleteTransfer,
    fundings,
    incomes,
    refetchFundings,
    refetchIncomes,
    refetchTransfers,
    setViewingCategory,
    transfers,
  });

  const closeNewRecordModal = useCallback(() => {
    setShowNewRecordModal(false);
    setNewRecordType('expense');
    setPresetExpenseCategoryId(null);
  }, []);

  const valorDelContexto = {
    cargandoAhorro,
    cargandoGastos,
    cargandoInicio,
    cargandoPrestamos,
    addContribution,
    addDebt,
    addGoal,
    addIncomeFundings,
    addRecurring,
    addTransfer,
    ajustando,
    allCategories,
    asegurarSaldo,
    asignadoPorCategoria,
    cancelarAjuste,
    catError,
    categories,
    categoriesHook,
    categoryManagement,
    cerrarResumen,
    closeNewRecordModal,
    closedMonths,
    closingGoal,
    confirmarAjuste,
    contributingGoal,
    debts,
    debtsError,
    distributingIncome,
    editingCategoryDirect,
    editingDebt,
    editingExpense,
    editingFunding,
    editingGoal,
    editingIncome,
    editingPlan,
    editingRecurring,
    editingTransfer,
    equipoVendido,
    equiposAtrasados,
    equiposPorCategoria,
    expenses,
    expensesDeCategoriaEnDetalle,
    financialContext,
    fundingCategory,
    fundings,
    fundingsDeCategoriaEnDetalle,
    gastoMesPorCategoria,
    gastoSemanaPorCategoria,
    goals,
    goalsError,
    habits,
    handleAddExpense,
    handleAddFunding,
    handleAddIncome,
    handleCloseGoal,
    handleCreateWeeklyPlan,
    handleDelete,
    handleDeleteCategoryFromDetail,
    handleDeleteContribution,
    handleDeleteDebt,
    handleDeleteGoal,
    handleDeleteIncomeFromDetail,
    handleDeleteRecurring,
    handleEditGoal,
    handleEditIncomeSubmit,
    handleMarkDebtPaid,
    handleRenameGroup,
    handleReopenGoal,
    handleStopWeeklyPlan,
    handleUndoFunding,
    handleUndoTransfer,
    handleUpdateExpense,
    handleUpdateWeeklyPlan,
    incomeAjuste,
    incomes,
    inventoryStatus,
    markDebtAsPaid,
    monthKey,
    mostrarResumen,
    newRecordType,
    payingDebt,
    planActivoPorCategoria,
    presetExpenseCategoryId,
    recurring,
    recurringError,
    resumenDeInventario,
    resumenItems,
    saldoPorCategoria,
    savingsContributions,
    semanaPorCategoria,
    setClosingGoal,
    setContributingGoal,
    setDistributingIncome,
    setEditingCategoryDirect,
    setEditingDebt,
    setEditingExpense,
    setEditingFunding,
    setEditingGoal,
    setEditingIncome,
    setEditingPlan,
    setEditingRecurring,
    setEditingTransfer,
    setEquipoVendido,
    setFundingCategory,
    setGoalCompleted,
    setNewRecordType,
    setPayingDebt,
    setPresetExpenseCategoryId,
    setShowAssistant,
    setShowCalendar,
    setShowDebtModal,
    setShowGoalModal,
    setShowManageCategories,
    setShowNewRecordModal,
    setShowRecurringModal,
    setShowSearchModal,
    setShowSettings,
    setSummaryModal,
    setTransferFromCategory,
    setViewingCategory,
    setViewingGoal,
    setWeeklyPlanCategory,
    showAssistant,
    showCalendar,
    showDebtModal,
    showGoalModal,
    showManageCategories,
    showNewRecordModal,
    showRecurringModal,
    showSearchModal,
    showSettings,
    replayOnboarding,
    sugerenciasDeGrupos,
    summaryModal,
    toggleActivo,
    totalByGoal,
    transferFromCategory,
    transfers,
    updateContribution,
    updateDebt,
    updateFunding,
    updateRecurring,
    updateTransfer,
    user,
    viewingCategory,
    viewingGoal,
    volverAEditar,
    weeklyClosures,
    weeklyPlanCategory,
    weeklyPlans,
  };

  return (
    <DashboardProvider value={valorDelContexto}>
    <div className="dashboard">
      <Header
        totalMes={totalMes}
        totalSemana={totalSemana}
        balance={balanceTotal + enMetas}
        enMetas={enMetas}
        cargando={cargandoInicio}
        onSignOut={signOut}
        onShowSearch={() => setShowSearchModal(true)}
        onShowSettings={() => setShowSettings(true)}
      />

      {!isOnline && <OfflineBanner />}
      <PendingSyncBanner
        pendientes={pendingSync.total}
        fallidas={pendingSync.fallidas}
        gastosPendientes={expenses.filter((e) => e.pending).length}
        sincronizando={pendingSync.sincronizando}
        isOnline={isOnline}
        onDescartar={async () => {
          if (await confirmar(`Se van a descartar ${pendingSync.fallidas} movimientos que el servidor rechazó. No se pueden recuperar. ¿Descartar?`, { titulo: 'Descartar movimientos', textoConfirmar: 'Descartar', peligro: true })) {
            await pendingSync.descartar();
          }
        }}
      />

      {showOnboarding && <OnboardingModal onFinish={finishOnboarding} />}

      <nav className="dashboard__nav" aria-label="Secciones de la app">
        {[
          {
            id: 'overview',
            label: 'Inicio',
            order: 1,
            icon: (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 10.5 12 3.5l8.5 7v9.5h-5.7v-6.3H9.2v6.3H3.5z" />
              </svg>
            ),
          },
          {
            id: 'savings',
            label: 'Ahorro',
            order: 2,
            icon: (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 18.5h10a2.5 2.5 0 0 0 2.5-2.5V9.8A2.3 2.3 0 0 0 17.2 7.5h-1.1a3 3 0 0 1-2.1-1.1L12.5 4.6a2.8 2.8 0 0 0-2.1-1.1H8.8A2.3 2.3 0 0 0 6.5 5.8V16a2.5 2.5 0 0 0 2.5 2.5Z" />
                <path d="M9 12.5h6M12 9.5v6" />
              </svg>
            ),
          },
          {
            id: 'assistant',
            label: 'IA',
            order: 3,
            icon: (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.8a3.6 3.6 0 0 1 3.2 2.1 3.4 3.4 0 0 1 3.6 2.8 3.5 3.5 0 0 1-1.3 2.8 3.3 3.3 0 0 1 .4 1.7 3.5 3.5 0 0 1-2.2 3.2A3.5 3.5 0 0 1 12 20.6a3.5 3.5 0 0 1-3.7-2.5 3.5 3.5 0 0 1-2.2-3.2 3.3 3.3 0 0 1 .4-1.7 3.5 3.5 0 0 1-1.3-2.8A3.4 3.4 0 0 1 8.8 4.9 3.6 3.6 0 0 1 12 2.8Z" />
                <path d="M9.2 12h5.6M12 8.8v6.4" />
              </svg>
            ),
            onClick: () => setShowAssistant(true),
          },
          {
            id: 'add',
            label: 'Agregar',
            order: 4,
            icon: (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            ),
            isPrimary: true,
            onClick: () => setShowNewRecordModal(true),
          },
          {
            id: 'debts',
            label: 'Prést.',
            order: 5,
            icon: (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="6.5" width="17" height="12" rx="2.5" />
                <path d="M3.5 10.5h17M7.5 16.5h3" />
              </svg>
            ),
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`dashboard__nav-button ${tab.isPrimary ? 'dashboard__nav-button--primary' : ''} ${activeSection === tab.id ? 'dashboard__nav-button--active' : ''}`}
            style={{ order: tab.order }}
            onClick={tab.onClick || (() => setActiveSection(tab.id))}
            title={tab.label}
            aria-label={tab.label}
          >
            <span className="dashboard__nav-button-icon" aria-hidden="true">{tab.icon}</span>
            <span className="dashboard__nav-button-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      <main className="dashboard__content">
        {activeSection === 'overview' && <SeccionInicio />}
        {activeSection === 'savings' && <SeccionAhorro />}
        {activeSection === 'debts' && <SeccionPrestamos />}
        {activeSection === 'calendar' && <SeccionCalendario />}
      </main>

      <ModalesPrincipales />
      <ModalesDeMovimientos />
      <ModalesDeDetalle />
    </div>
    </DashboardProvider>
  );
}
