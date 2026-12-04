import { alertar, confirmar } from '../utils/dialogs';
import { avisarOk, mensajes, avisarBorrado } from '../utils/avisos';
import { formatCurrency } from '../utils/formatCurrency';
import { planearAjusteAhorro } from '../utils/goalAdjust';
import { restaurarFilas } from '../lib/undoRestore';

export function useAccionesMetas({ addContributionBase, asegurarSaldo, deleteContribution, deleteGoal, goals, refetchGoals, savingsContributions, setClosingGoal, setGoalCompleted, updateContribution, updateGoal }) {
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
      if (op.tipo === 'agregar') await addContributionBase(goal.id, op.monto, origenAhorro);
      else if (op.tipo === 'borrar') await deleteContribution(op.id);
      else {
        const original = aportes.find((a) => a.id === op.id);
        await updateContribution(op.id, { monto: op.monto, sourceCategoryId: original?.source_category_id });
      }
    }
    avisarOk(mensajes.metaActualizada({ nombre: datos.nombre || goal.nombre }));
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

  return { handleDeleteGoal, handleDeleteContribution, handleEditGoal, handleCloseGoal, handleReopenGoal };
}
