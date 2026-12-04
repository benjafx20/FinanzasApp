import { useState, useCallback } from 'react';
import { useCargaDatos } from './useCargaDatos';
import { fetchAllPages } from '../lib/fetchAll';
import { supabase, withSessionRetry } from '../lib/supabaseClient';
import { hoyISO } from '../utils/dates';
import { nuevoId, mezclarConPendientes, estaPendiente, insertarOEncolar, MENSAJE_PENDIENTE } from '../utils/offlineOps';

export function useIncomes(userId) {
  const [incomes, setIncomes] = useState([]);
  const { loading, error, recargar: fetchIncomes } = useCargaDatos(userId, async () => {
    const { data, error: fetchError } = await withSessionRetry(() =>
      // Mismo desempate que en useExpenses: `fecha` no tiene hora, así que se
      // ordena también por `created_at` para que el orden dentro de un mismo
      // día sea estable.
      fetchAllPages(() =>
        supabase
          .from('incomes')
          .select('*')
          .order('fecha', { ascending: false })
          .order('created_at', { ascending: false })
          .order('id')
      )
    );
    if (fetchError) {
      console.error('[useIncomes] fetchIncomes:', fetchError);
      return `No se pudieron cargar los ingresos: ${fetchError.message}`;
    }
    // Lo registrado sin conexión que aún no sube se muestra igual, marcado como pendiente.
    setIncomes(mezclarConPendientes(userId, 'income', data));
  });

  const addIncome = useCallback(async ({ monto, fecha, nota }) => {
    if (!userId) throw new Error('Debes iniciar sesión.');
    if (!monto || monto <= 0) throw new Error('El monto debe ser mayor a 0.');

    // El id se crea aquí: si hay que repetir la subida, no se duplica.
    const fila = { id: nuevoId(), user_id: userId, monto, fecha: fecha || hoyISO(), nota };
    const res = await insertarOEncolar({
      userId,
      kind: 'income',
      filas: [fila],
      insertar: () => withSessionRetry(() => supabase.from('incomes').insert(fila).select()),
    });

    if (res.error) {
      console.error('[useIncomes] addIncome:', res.error);
      throw new Error(`No se pudo registrar el ingreso: ${res.error.message}`);
    }
    const creado = res.filas[0];
    setIncomes((prev) => [creado, ...prev]);
    return creado;
  }, [userId]);

  const updateIncome = useCallback(async (incomeId, { monto, fecha, nota }) => {
    if (!monto || monto <= 0) throw new Error('El monto debe ser mayor a 0.');
    if (estaPendiente(userId, incomeId)) throw new Error(MENSAJE_PENDIENTE);

    const { data, error: updateError } = await supabase
      .from('incomes')
      .update({ monto, fecha, nota })
      .eq('id', incomeId)
      .select()
      .single();

    if (updateError) throw new Error('No se pudo actualizar el ingreso.');
    setIncomes((prev) => prev.map((i) => (i.id === incomeId ? data : i)));
    return data;
  }, [userId]);

  const deleteIncome = useCallback(async (incomeId) => {
    if (estaPendiente(userId, incomeId)) throw new Error(MENSAJE_PENDIENTE);
    const { error: deleteError } = await supabase.from('incomes').delete().eq('id', incomeId);
    if (deleteError) throw new Error('No se pudo eliminar el ingreso.');
    setIncomes((prev) => prev.filter((i) => i.id !== incomeId));
  }, [userId]);

  return { incomes, loading, error, addIncome, updateIncome, deleteIncome, refetch: fetchIncomes };
}
