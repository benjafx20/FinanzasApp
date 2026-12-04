// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAccionesConAviso } from './useAccionesConAviso';
import { registerToastHost } from '../utils/toasts';

const limpio = (t) => t.replace(/ /g, ' ');
let avisos;

beforeEach(() => {
  avisos = [];
  registerToastHost((t) => avisos.push(limpio(t.mensaje)));
});

const montar = (base) =>
  renderHook(() =>
    useAccionesConAviso({
      base,
      allCategories: [{ id: 'a', nombre: 'Comida' }, { id: 'b', nombre: 'Ocio' }],
      saldoPorCategoria: { a: 50000 },
      goals: [{ id: 'g1', nombre: 'Viaje' }],
      debts: [{ id: 'd1', tipo: 'prestado', persona: 'Juan', monto: 20000 }],
      weeklyPlans: [{ id: 'p1', category_id: 'a' }],
    })
  ).result.current;

describe('useAccionesConAviso', () => {
  it('transferencia: hace la accion y confirma con montos y categorias', async () => {
    const addTransfer = vi.fn().mockResolvedValue({ id: 't1' });
    const acciones = montar({ addTransfer });
    const r = await acciones.addTransfer({ fromCategoryId: 'a', toCategoryId: 'b', monto: 15000 });
    expect(r).toEqual({ id: 't1' });
    expect(addTransfer).toHaveBeenCalledOnce();
    expect(avisos).toEqual(['$15.000 movidos de Comida a Ocio']);
  });

  it('aporte manual muestra el saldo nuevo', async () => {
    const acciones = montar({ addManualFunding: vi.fn().mockResolvedValue({}) });
    await acciones.addManualFunding({ categoryId: 'a', monto: 10000 });
    expect(avisos).toEqual(['$10.000 agregados a Comida · ahora tiene $60.000']);
  });

  it('deuda pagada usa los datos de la deuda', async () => {
    const acciones = montar({ markDebtAsPaid: vi.fn().mockResolvedValue({}) });
    await acciones.markDebtAsPaid('d1', {});
    expect(avisos).toEqual(['Juan te devolvió $20.000']);
  });

  it('meta cumplida avisa solo al completar, no al reabrir', async () => {
    const acciones = montar({ setGoalCompleted: vi.fn().mockResolvedValue({}) });
    await acciones.setGoalCompleted('g1', false);
    expect(avisos).toEqual([]);
    await acciones.setGoalCompleted('g1', true, {});
    expect(avisos).toEqual(['Meta cumplida: Viaje']);
  });

  it('si la accion falla no confirma y deja pasar el error', async () => {
    const acciones = montar({ addGoal: vi.fn().mockRejectedValue(new Error('sin conexion')) });
    await expect(acciones.addGoal({ nombre: 'X', montoObjetivo: 1 })).rejects.toThrow('sin conexion');
    expect(avisos).toEqual([]);
  });
});
