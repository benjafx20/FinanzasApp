import { calcularFaltante, opcionesParaCubrir } from '../utils/shortfall';
import { cubrirFaltante } from '../utils/dialogs';
import { formatCurrency } from '../utils/formatCurrency';

export function useAsegurarSaldo({ addTransfer, allCategories, categories, saldoPorCategoria }) {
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

  return { asegurarSaldo };
}
