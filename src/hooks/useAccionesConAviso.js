import { mensajes, avisarOk } from '../utils/avisos';

// Envuelve las acciones de los hooks de datos: hacen lo mismo de siempre y despues
// confirman abajo con un mensaje corto (que paso, cuanto y el efecto principal).
export function useAccionesConAviso({ base, allCategories, saldoPorCategoria, goals, debts, weeklyPlans }) {
  const nombreCategoria = (id) => allCategories.find((c) => c.id === id)?.nombre ?? 'la categoría';

  const addTransfer = async (valores) => {
    const r = await base.addTransfer(valores);
    avisarOk(
      mensajes.transferencia({
        monto: valores.monto,
        desde: nombreCategoria(valores.fromCategoryId),
        hacia: nombreCategoria(valores.toCategoryId),
      })
    );
    return r;
  };

  const updateTransfer = async (id, valores) => {
    const r = await base.updateTransfer(id, valores);
    avisarOk(mensajes.transferenciaActualizada({ monto: valores.monto }));
    return r;
  };

  const updateFunding = async (id, cambios) => {
    const r = await base.updateFunding(id, cambios);
    avisarOk(mensajes.aporteActualizado({ monto: cambios.monto }));
    return r;
  };

  const addIncomeFundings = async (incomeId, reparto, etiqueta) => {
    const r = await base.addIncomeFundings(incomeId, reparto, etiqueta);
    const total = reparto.reduce((suma, x) => suma + Number(x.monto || 0), 0);
    avisarOk(mensajes.ingresoRepartido({ total, cantidadCategorias: reparto.length }));
    return r;
  };

  const addManualFunding = async (valores) => {
    const r = await base.addManualFunding(valores);
    const saldoNuevo = (saldoPorCategoria[valores.categoryId] || 0) + Number(valores.monto);
    avisarOk(mensajes.aporteGuardado({ monto: valores.monto, categoria: nombreCategoria(valores.categoryId), saldoNuevo }));
    return r;
  };

  const addGoal = async (valores) => {
    const r = await base.addGoal(valores);
    avisarOk(mensajes.metaCreada({ nombre: valores.nombre, objetivo: valores.montoObjetivo }));
    return r;
  };

  const setGoalCompleted = async (id, completada, datos) => {
    const r = await base.setGoalCompleted(id, completada, datos);
    if (completada) avisarOk(mensajes.metaCumplida({ nombre: goals.find((g) => g.id === id)?.nombre ?? 'tu meta' }));
    return r;
  };

  const addContribution = async (goalId, monto, sourceCategoryId) => {
    const r = await base.addContribution(goalId, monto, sourceCategoryId);
    avisarOk(mensajes.aporteMeta({ monto, meta: goals.find((g) => g.id === goalId)?.nombre ?? 'tu meta' }));
    return r;
  };

  const addDebt = async (valores) => {
    const r = await base.addDebt(valores);
    avisarOk(mensajes.deudaCreada(valores));
    return r;
  };

  const updateDebt = async (id, valores) => {
    const r = await base.updateDebt(id, valores);
    avisarOk(mensajes.deudaActualizada({ persona: valores.persona }));
    return r;
  };

  const markDebtAsPaid = async (id, opciones) => {
    const r = await base.markDebtAsPaid(id, opciones);
    const deuda = debts.find((d) => d.id === id);
    if (deuda) avisarOk(mensajes.deudaPagada({ tipo: deuda.tipo, persona: deuda.persona, monto: deuda.monto }));
    return r;
  };

  const addRecurring = async (valores) => {
    const r = await base.addRecurring(valores);
    avisarOk(mensajes.recurrenteCreado(valores));
    return r;
  };

  const updateRecurring = async (id, valores) => {
    const r = await base.updateRecurring(id, valores);
    avisarOk(mensajes.recurrenteActualizado({ nombre: valores.nombre }));
    return r;
  };

  const stopWeeklyPlan = async (planId) => {
    const r = await base.stopWeeklyPlan(planId);
    const plan = weeklyPlans.find((p) => p.id === planId);
    if (plan) avisarOk(mensajes.presupuestoApagado({ categoria: nombreCategoria(plan.category_id) }));
    return r;
  };

  return {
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
  };
}
