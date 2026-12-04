import { avisarBorrado } from '../utils/avisos';
import { alertar } from '../utils/dialogs';
import { restaurarFilas } from '../lib/undoRestore';

export function useAccionesDeudas({ deleteDebt, deleteRecurring, recurring, refetchDebts, refetchRecurring, setPayingDebt }) {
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

  return { handleMarkDebtPaid, handleDeleteDebt, handleDeleteRecurring };
}
