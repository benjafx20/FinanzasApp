import { alertar, confirmar, pedirTexto } from '../utils/dialogs';
import { avisarOk, mensajes, avisarBorrado } from '../utils/avisos';
import { restaurarFilas } from '../lib/undoRestore';

export function useAccionesGastos({ addExpense, allCategories, asegurarSaldo, deleteExpense, editingExpense, etiquetasConocidas, expenses, habits, inventoryStatus, refetchExpenses, renameEtiquetaAportes, renameEtiquetaGastos, saldoPorCategoria, updateExpense }) {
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
      avisarBorrado(
        mensajes.gastoEliminado({
          monto: gasto.monto,
          categoria: allCategories.find((c) => c.id === gasto.category_id)?.nombre ?? 'la categoría',
        }),
        async () => {
          await restaurarFilas('expenses', [gasto]);
          await refetchExpenses();
        }
      );
    }
  };

  // Guardar un gasto también le enseña a la app qué categoría usas con ese comercio
  // (la nota). Aprender nunca debe impedir que el gasto se guarde.
  const handleAddExpense = async (values) => {
    const origenId = values.fundingCategoryId || values.categoryId;
    if (origenId) await asegurarSaldo({ categoryId: origenId, monto: values.monto, motivo: values.nota || 'un gasto' });
    const creado = await addExpense(values);
    habits.learn(values.nota, values.categoryId);
    const categoriaId = values.categoryId;
    avisarOk(
      mensajes.gastoGuardado({
        monto: values.monto,
        categoria: allCategories.find((c) => c.id === categoriaId)?.nombre ?? 'la categoría',
        saldoRestante: origenId ? (saldoPorCategoria[origenId] || 0) - Number(values.monto) : undefined,
        sinConexion: String(creado?.id ?? '').startsWith('pending-'),
      })
    );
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
    avisarOk(
      mensajes.gastoActualizado({
        monto: values.monto,
        categoria: allCategories.find((c) => c.id === values.categoryId)?.nombre ?? 'la categoría',
      })
    );
    return actualizado;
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

  return { handleDelete, handleAddExpense, handleUpdateExpense, handleRenameGroup };
}
