import { avisarOk, mensajes } from '../utils/avisos';
import { formatCurrency } from '../utils/formatCurrency';

export function useAccionesPresupuesto({ allCategories, asegurarSaldo, createWeeklyPlan, editingPlan, updateWeeklyPlan }) {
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
    const creado = await createWeeklyPlan(valores);
    avisarOk(
      mensajes.presupuestoCreado({
        categoria: allCategories.find((c) => c.id === valores.categoryId)?.nombre ?? 'la categoría',
        monto: valores.monto,
        semanas: valores.semanas,
      })
    );
    return creado;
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
    const actualizado = await updateWeeklyPlan(editingPlan.plan.id, valores);
    avisarOk(mensajes.presupuestoActualizado({ categoria: editingPlan.category.nombre, monto: valores.monto }));
    return actualizado;
  };

  return { handleCreateWeeklyPlan, handleUpdateWeeklyPlan };
}
