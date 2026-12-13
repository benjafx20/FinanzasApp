import { useMemo } from 'react';
import { calcularSaldos } from '../utils/balances';
import { movimientosDeDeudas } from '../utils/debtMovements';
import { getWeekRange, isInRange, isInMonth } from '../utils/dateHelpers';

// Totales del mes y la semana, gasto por categoria y saldos de cada categoria.
export function useTotalesYSaldos({ expenses, debts, allCategories, fundings, transfers, savingsContributions, goals = [], monthKey }) {
  // Gasto atribuido a cada categoría para MOSTRAR (semana/mes), siempre
  // según `category_id` — es decir, "dónde se usó la plata", sin importar
  // si se financió con el saldo de otra categoría.
  const { totalMes, totalSemana, gastoSemanaPorCategoria, gastoMesPorCategoria } = useMemo(() => {
    const { start, end } = getWeekRange();
    let totalMes = 0;
    let totalSemana = 0;
    const gastoSemanaPorCategoria = {};
    const gastoMesPorCategoria = {};

    for (const exp of expenses) {
      const cat = exp.category_id;
      if (cat && isInMonth(exp.fecha, monthKey)) {
        gastoMesPorCategoria[cat] = (gastoMesPorCategoria[cat] || 0) + Number(exp.monto);
      }
      if (cat && isInRange(exp.fecha, start, end)) {
        gastoSemanaPorCategoria[cat] = (gastoSemanaPorCategoria[cat] || 0) + Number(exp.monto);
      }
      if (isInMonth(exp.fecha, monthKey)) totalMes += Number(exp.monto);
      if (isInRange(exp.fecha, start, end)) totalSemana += Number(exp.monto);
    }
    return { totalMes, totalSemana, gastoSemanaPorCategoria, gastoMesPorCategoria };
  }, [expenses, monthKey]);


  // Plata que las deudas mueven de/hacia categorías (solo si se eligió categoría).
  const movimientosDeuda = useMemo(() => movimientosDeDeudas(debts), [debts]);

  // Saldo real de cada categoría (ver utils/balances.js).
  const { asignadoPorCategoria, saldoPorCategoria } = useMemo(
    () =>
      calcularSaldos({
        categories: allCategories,
        expenses,
        fundings,
        transfers,
        contributions: savingsContributions,
        movimientosDeuda,
      }),
    [allCategories, expenses, fundings, transfers, savingsContributions, movimientosDeuda]
  );

  // Balance TOTAL (no del mes): cuánta plata deberías tener en total en
  // este momento, sumando el saldo real de todas las categorías. A
  // diferencia de un balance mensual (ingresos del mes - gastos del mes),
  // este no se reinicia cada mes ni depende de en qué día cae el corte.
  const balanceTotal = useMemo(
    () => Object.values(saldoPorCategoria).reduce((sum, s) => sum + s, 0),
    [saldoPorCategoria]
  );

  // Plata guardada en metas que siguen abiertas: ya salio de las categorias,
  // pero sigue siendo tuya, asi que se suma al total que se muestra.
  const enMetas = useMemo(() => {
    const abiertas = new Set(goals.filter((g) => !g.completed_at).map((g) => g.id));
    return savingsContributions.filter((c) => abiertas.has(c.goal_id)).reduce((sum, c) => sum + Number(c.monto), 0);
  }, [goals, savingsContributions]);

  return {
    totalMes,
    totalSemana,
    gastoSemanaPorCategoria,
    gastoMesPorCategoria,
    movimientosDeuda,
    asignadoPorCategoria,
    saldoPorCategoria,
    balanceTotal,
    enMetas,
  };
}
