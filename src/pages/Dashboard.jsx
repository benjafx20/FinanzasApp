import { useState, useMemo, useCallback, useEffect } from 'react';
import { useInventoryStatus } from '../hooks/useInventoryStatus';
import { useTotalesYSaldos } from '../hooks/useTotalesYSaldos';
import { useInventarioEquipos } from '../hooks/useInventarioEquipos';
import { planearAjusteAhorro } from '../utils/goalAdjust';
import { calcularFaltante, opcionesParaCubrir } from '../utils/shortfall';
import { formatCurrency } from '../utils/formatCurrency';
import { useMerchantHabits } from '../hooks/useMerchantHabits';
import { alertar, confirmar, cubrirFaltante, pedirTexto } from '../utils/dialogs';
import { mostrarToast } from '../utils/toasts';
import { restaurarFilas } from '../lib/undoRestore';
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
import { evaluarBorradoCategoria } from '../utils/categoryDeletion';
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
    addExpense,
    updateExpense,
    deleteExpense,
    renameEtiqueta: renameEtiquetaGastos,
    refetch: refetchExpenses,
    syncPendingExpenses,
  } = useExpenses(user?.id);
  const {
    transfers,
    addTransfer,
    updateTransfer,
    deleteTransfer,
    refetch: refetchTransfers,
  } = useBudgetTransfers(user?.id);
  const {
    fundings,
    addManualFunding,
    addIncomeFundings,
    updateFunding,
    deleteFunding,
    deleteFundingsByIncome,
    renameEtiqueta: renameEtiquetaAportes,
    refetch: refetchFundings,
  } = useCategoryFundings(user?.id);
  const {
    goals,
    contributions: savingsContributions,
    error: goalsError,
    addGoal,
    updateGoal,
    deleteGoal,
    setGoalCompleted,
    addContribution,
    updateContribution,
    deleteContribution,
    totalByGoal,
    refetch: refetchGoals,
  } = useSavingsGoals(user?.id);
  const {
    debts,
    error: debtsError,
    addDebt,
    updateDebt,
    markAsPaid: markDebtAsPaid,
    deleteDebt,
    refetch: refetchDebts,
  } = useDebts(user?.id);
  const {
    incomes,
    addIncome,
    updateIncome,
    deleteIncome,
    refetch: refetchIncomes,
  } = useIncomes(user?.id);
  const {
    recurring,
    error: recurringError,
    addRecurring,
    updateRecurring,
    toggleActivo,
    deleteRecurring,
    refetch: refetchRecurring,
  } = useRecurringExpenses(user?.id);
  const {
    plans: weeklyPlans,
    closures: weeklyClosures,
    createPlan: createWeeklyPlan,
    updatePlan: updateWeeklyPlan,
    stopPlan: stopWeeklyPlan,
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
  } = useTotalesYSaldos({ expenses, debts, allCategories, fundings, transfers, savingsContributions, monthKey });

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
      balanceTotal,
      monthKey,
    }),
    [expenses, incomes, allCategories, saldoPorCategoria, asignadoPorCategoria, debts, goals, totalByGoal, balanceTotal, monthKey]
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
    updateFunding,
    refetchFundings,
  });

  // Fotos de boletas que quedaron sin gasto asociado (a lo más una vez al día).
  useEffect(() => {
    if (user?.id) limpiarBoletasHuerfanas(user.id);
  }, [user?.id]);

  const categoryManagement = {
    allCategories,
    addCategory: categoriesHook.addCategory,
    updateCategory: categoriesHook.updateCategory,
    moveCategory: categoriesHook.moveCategory,
    setHidden: categoriesHook.setHidden,
    // Además de lo que usa, devuelve el saldo: con plata adentro no se puede eliminar.
    checkCategoryUsage: async (categoryId) => ({
      ...(await categoriesHook.checkCategoryUsage(categoryId)),
      saldo: saldoPorCategoria[categoryId] || 0,
    }),
    deleteCategory: categoriesHook.deleteCategory,
  };

  // Borrar algo avisa abajo con "Deshacer" unos segundos: vuelve a insertar las filas
  // tal como estaban. Por eso ya no se pregunta antes de borrar.
  const avisarBorrado = (mensaje, restaurar) =>
    mostrarToast({
      mensaje,
      accion: 'Deshacer',
      alAccionar: async () => {
        try {
          await restaurar();
        } catch (err) {
          alertar(err.message);
        }
      },
    });

  const handleDelete = async (id) => {
    const gasto = expenses.find((e) => e.id === id);
    try {
      await deleteExpense(id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    // Un gasto guardado sin conexión (aún no subido) no se puede restaurar.
    if (gasto && !String(id).startsWith('pending-')) {
      avisarBorrado('Gasto eliminado', async () => {
        await restaurarFilas('expenses', [gasto]);
        await refetchExpenses();
      });
    }
  };


  const handleDeleteGoal = async (id) => {
    const meta = goals.find((g) => g.id === id);
    const aportes = savingsContributions.filter((c) => c.goal_id === id);
    try {
      await deleteGoal(id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    if (meta) {
      avisarBorrado('Meta eliminada: la plata ahorrada volvió a sus categorías', async () => {
        await restaurarFilas('savings_goals', [meta]);
        await restaurarFilas('savings_contributions', aportes);
        await refetchGoals();
      });
    }
  };

  // Deshacer un aporte a una meta: la plata vuelve a la categoría de donde salió.
  const handleDeleteContribution = async (id) => {
    const aporte = savingsContributions.find((c) => c.id === id);
    await deleteContribution(id);
    if (aporte) {
      avisarBorrado('Aporte deshecho', async () => {
        await restaurarFilas('savings_contributions', [aporte]);
        await refetchGoals();
      });
    }
  };

  // Cerrar una meta: la plata ahorrada se da por usada (sigue descontada de las
  // categorías de donde salió). Reabrirla permite eliminarla y recuperar la plata.
  // Editar una meta: nombre, objetivo y fecha, y también cuánto llevas ahorrado. Cambiar
  // lo ahorrado agrega un aporte (si sube) o deshace los más recientes (si baja).
  const handleEditGoal = async (goal, valores) => {
    const { ahorradoNuevo, origenAhorro, ...datos } = valores;
    const aportes = savingsContributions.filter((c) => c.goal_id === goal.id);
    const plan = ahorradoNuevo === undefined ? { diff: 0, operaciones: [] } : planearAjusteAhorro({ aportes, nuevoTotal: ahorradoNuevo });

    if (plan.diff < 0) {
      const seguir = await confirmar(
        `Vas a bajar lo ahorrado en "${goal.nombre}" en ${formatCurrency(-plan.diff)}. Se deshacen los aportes más recientes y esa plata vuelve a las categorías de donde salió. ¿Continuar?`,
        { titulo: 'Bajar lo ahorrado' }
      );
      if (!seguir) throw new Error('');
    }
    if (plan.diff > 0 && origenAhorro) {
      await asegurarSaldo({ categoryId: origenAhorro, monto: plan.diff, motivo: `ahorro de "${goal.nombre}"` });
    }

    await updateGoal(goal.id, datos);
    for (const op of plan.operaciones) {
      if (op.tipo === 'agregar') await addContribution(goal.id, op.monto, origenAhorro);
      else if (op.tipo === 'borrar') await deleteContribution(op.id);
      else {
        const original = aportes.find((a) => a.id === op.id);
        await updateContribution(op.id, { monto: op.monto, sourceCategoryId: original?.source_category_id });
      }
    }
  };

  const handleCloseGoal = (goal) => setClosingGoal(goal);

  const handleReopenGoal = async (goal) => {
    if (goal.used_for && !(await confirmar(`Al reabrir "${goal.nombre}" se borra lo que anotaste de en qué se gastó. ¿Continuar?`))) return;
    try {
      await setGoalCompleted(goal.id, false);
    } catch (err) {
      alertar(err.message);
    }
  };

  // Si una categoría no tiene plata suficiente para lo que vas a hacer, avisa y deja
  // elegir de qué otra categoría sacar lo que falta. Eso se registra como un
  // movimiento de plata (queda en el historial). Cancelar corta la operación sin
  // mostrar error. `mensaje` puede ser una función ({ saldo, faltante }) => texto.
  const asegurarSaldo = async ({ categoryId, monto, saldoExtra = 0, motivo, mensaje }) => {
    const saldo = (saldoPorCategoria[categoryId] || 0) + saldoExtra;
    const faltante = calcularFaltante({ saldo, monto: Number(monto) });
    if (faltante <= 0) return;
    const categoria = allCategories.find((c) => c.id === categoryId);
    const decision = await cubrirFaltante({
      mensaje: mensaje
        ? mensaje({ saldo, faltante })
        : `${categoria?.nombre ?? 'La categoría'} tiene ${formatCurrency(saldo)} y vas a usar ${formatCurrency(Number(monto))}: te faltan ${formatCurrency(faltante)}.`,
      faltante,
      opciones: opcionesParaCubrir({ categorias: categories, saldoPorCategoria, excluirId: categoryId, faltante }),
    });
    if (!decision) throw new Error('');
    if (decision.accion === 'mover') {
      await addTransfer({
        fromCategoryId: decision.fromCategoryId,
        toCategoryId: categoryId,
        monto: faltante,
        nota: `Para cubrir: ${motivo}`,
      });
    }
  };

  // Cambia el nombre de un grupo (ej. de un celular) en TODOS sus gastos y aportes de
  // la categoría. Si ya existe otro grupo con ese nombre, se juntan. Devuelve el
  // nombre nuevo, o null si se canceló o falló.
  const handleRenameGroup = async (categoryId, nombreActual) => {
    const entrada = await pedirTexto({
      titulo: 'Cambiar nombre del grupo',
      mensaje: `Nuevo nombre para "${nombreActual}". Se cambia en todos sus gastos e ingresos.`,
      valorInicial: nombreActual,
    });
    const nuevo = entrada?.trim();
    if (!nuevo || nuevo === nombreActual) return null;

    const yaExiste = etiquetasConocidas(categoryId).includes(nuevo);
    if (yaExiste && !(await confirmar(`Ya existe un grupo llamado "${nuevo}". Si sigues, los dos se juntan en uno solo. ¿Continuar?`))) {
      return null;
    }
    try {
      await renameEtiquetaGastos(categoryId, nombreActual, nuevo);
      try {
        await renameEtiquetaAportes(categoryId, nombreActual, nuevo);
      } catch (err) {
        await renameEtiquetaGastos(categoryId, nuevo, nombreActual); // deja todo como estaba
        throw err;
      }
      await inventoryStatus.renombrar(categoryId, nombreActual, nuevo).catch(() => {});
      return nuevo;
    } catch (err) {
      await alertar(err.message);
      return null;
    }
  };

  // Guardar un gasto también le enseña a la app qué categoría usas con ese comercio
  // (la nota). Aprender nunca debe impedir que el gasto se guarde.
  const handleAddExpense = async (values) => {
    const origenId = values.fundingCategoryId || values.categoryId;
    if (origenId) await asegurarSaldo({ categoryId: origenId, monto: values.monto, motivo: values.nota || 'un gasto' });
    const creado = await addExpense(values);
    habits.learn(values.nota, values.categoryId);
    return creado;
  };

  const handleUpdateExpense = async (values) => {
    const origenId = values.fundingCategoryId || values.categoryId;
    const origenAntes = editingExpense.funding_category_id || editingExpense.category_id;
    if (origenId) {
      await asegurarSaldo({
        categoryId: origenId,
        monto: values.monto,
        // Al editar, lo que este mismo gasto ya sacaba de esa categoría vuelve a estar disponible.
        saldoExtra: origenAntes === origenId ? Number(editingExpense.monto) : 0,
        motivo: values.nota || 'un gasto',
      });
    }
    const actualizado = await updateExpense(editingExpense.id, values);
    habits.learn(values.nota, values.categoryId);
    return actualizado;
  };

  // Presupuesto semanal: lo que te toca esta semana debe estar en la categoría.
  const mensajePresupuesto = (categoryId, monto) => ({ saldo, faltante }) => {
    const nombre = allCategories.find((c) => c.id === categoryId)?.nombre ?? 'la categoría';
    return `Para tener ${formatCurrency(Number(monto))} esta semana en ${nombre}, pero tiene ${formatCurrency(saldo)}: te faltan ${formatCurrency(faltante)}.`;
  };
  const handleCreateWeeklyPlan = async (valores) => {
    await asegurarSaldo({
      categoryId: valores.categoryId,
      monto: valores.monto,
      motivo: 'presupuesto semanal',
      mensaje: mensajePresupuesto(valores.categoryId, valores.monto),
    });
    return createWeeklyPlan(valores);
  };
  const handleUpdateWeeklyPlan = async (valores) => {
    if (valores.monto > Number(editingPlan.plan.monto_semanal)) {
      await asegurarSaldo({
        categoryId: editingPlan.category.id,
        monto: valores.monto,
        motivo: 'presupuesto semanal',
        mensaje: mensajePresupuesto(editingPlan.category.id, valores.monto),
      });
    }
    return updateWeeklyPlan(editingPlan.plan.id, valores);
  };

  const handleMarkDebtPaid = (debt) => setPayingDebt(debt);

  const handleDeleteDebt = async (debt) => {
    try {
      await deleteDebt(debt.id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    avisarBorrado('Registro eliminado', async () => {
      await restaurarFilas('debts', [debt]);
      await refetchDebts();
    });
  };

  const handleDeleteRecurring = async (id) => {
    const fila = recurring.find((r) => r.id === id);
    try {
      await deleteRecurring(id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    if (fila) {
      avisarBorrado('Gasto recurrente eliminado', async () => {
        await restaurarFilas('recurring_expenses', [fila]);
        await refetchRecurring();
      });
    }
  };

  const handleUndoTransfer = async (id) => {
    const movimiento = transfers.find((t) => t.id === id);
    try {
      await deleteTransfer(id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    if (movimiento) {
      avisarBorrado('Movimiento deshecho', async () => {
        await restaurarFilas('budget_transfers', [movimiento]);
        await refetchTransfers();
      });
    }
  };

  const handleUndoFunding = async (id) => {
    const aporte = fundings.find((f) => f.id === id);
    try {
      await deleteFunding(id);
    } catch (err) {
      alertar(err.message);
      return;
    }
    if (aporte) {
      avisarBorrado('Aporte eliminado', async () => {
        await restaurarFilas('category_fundings', [aporte]);
        await refetchFundings();
      });
    }
  };

  // Elimina el ingreso completo (no solo el aporte a esta categoría). Si el
  // ingreso se repartió en varias categorías, primero borra todos esos
  // aportes para que no quede plata "fantasma" en otra categoría antes de
  // borrar el ingreso en sí.
  const handleDeleteIncomeFromDetail = async (incomeId) => {
    const ingreso = incomes.find((i) => i.id === incomeId);
    const aportes = fundings.filter((f) => f.income_id === incomeId);
    try {
      // Primero todos los aportes del ingreso de una vez, y luego el ingreso.
      await deleteFundingsByIncome(incomeId);
      await deleteIncome(incomeId);
    } catch (err) {
      alertar(err.message);
      return;
    }
    if (ingreso) {
      avisarBorrado('Ingreso eliminado (también de las categorías en que se repartió)', async () => {
        await restaurarFilas('incomes', [ingreso]);
        await restaurarFilas('category_fundings', aportes);
        await refetchIncomes();
        await refetchFundings();
      });
    }
  };

  const handleDeleteCategoryFromDetail = async (cat) => {
    if (!cat.user_id) {
      alertar('Las categorías predefinidas no se pueden eliminar — puedes ocultarlas desde "Editar categorías".');
      return;
    }
    const usage = await categoryManagement.checkCategoryUsage(cat.id);
    const { bloquear, mensaje } = evaluarBorradoCategoria(cat, usage);
    if (bloquear) {
      await alertar(mensaje, 'No se puede eliminar');
      return;
    }
    if (!(await confirmar(mensaje))) return;
    try {
      await categoriesHook.deleteCategory(cat.id);
      setViewingCategory(null);
    } catch (err) {
      alertar(err.message);
    }
  };

  // Registra el ingreso y, si se repartió entre categorías, crea los
  // aportes correspondientes de una vez.
  const handleAddIncome = async (values, repartoArray, etiqueta) => {
    const nuevoIngreso = await addIncome(values);
    if (repartoArray.length > 0) {
      await addIncomeFundings(nuevoIngreso.id, repartoArray, etiqueta);
    }
    return nuevoIngreso;
  };

  // "+ Agregar plata" a una categoría es plata NUEVA (vendiste algo, etc.).
  // No se crea un ingreso aparte para no duplicar datos entre dos tablas
  // (el saldo real de la categoría ya suma este tipo de aporte).
  const handleAddFunding = addManualFunding;

  const closeNewRecordModal = useCallback(() => {
    setShowNewRecordModal(false);
    setNewRecordType('expense');
    setPresetExpenseCategoryId(null);
  }, []);

  const valorDelContexto = {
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
        balance={balanceTotal}
        onSignOut={signOut}
        onShowHelp={replayOnboarding}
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
