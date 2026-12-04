import { alertar, confirmar } from '../utils/dialogs';
import { avisarOk, mensajes, avisarBorrado } from '../utils/avisos';
import { evaluarBorradoCategoria } from '../utils/categoryDeletion';
import { restaurarFilas } from '../lib/undoRestore';

export function useAccionesDinero({ addIncome, addIncomeFundingsBase, addManualFunding, categoriesHook, categoryManagement, deleteFunding, deleteFundingsByIncome, deleteIncome, deleteTransfer, fundings, incomes, refetchFundings, refetchIncomes, refetchTransfers, setViewingCategory, transfers }) {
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
      await addIncomeFundingsBase(nuevoIngreso.id, repartoArray, etiqueta);
    }
    avisarOk(mensajes.ingresoGuardado({ monto: values.monto, cantidadCategorias: repartoArray.length }));
    return nuevoIngreso;
  };

  // "+ Agregar plata" a una categoría es plata NUEVA (vendiste algo, etc.).
  // No se crea un ingreso aparte para no duplicar datos entre dos tablas
  // (el saldo real de la categoría ya suma este tipo de aporte).
  const handleAddFunding = addManualFunding;

  return { handleUndoTransfer, handleUndoFunding, handleDeleteIncomeFromDetail, handleDeleteCategoryFromDetail, handleAddIncome, handleAddFunding };
}
