// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTotalesYSaldos } from './useTotalesYSaldos';

const base = {
  expenses: [],
  debts: [],
  allCategories: [{ id: 'c1' }],
  fundings: [{ category_id: 'c1', monto: 100000 }],
  transfers: [],
  monthKey: '2026-12',
};

describe('useTotalesYSaldos enMetas', () => {
  it('suma solo lo guardado en metas abiertas', () => {
    const { result } = renderHook(() =>
      useTotalesYSaldos({
        ...base,
        goals: [{ id: 'g1', completed_at: null }, { id: 'g2', completed_at: '2026-12-01' }],
        savingsContributions: [
          { goal_id: 'g1', monto: 30000, source_category_id: 'c1' },
          { goal_id: 'g2', monto: 20000, source_category_id: 'c1' },
        ],
      })
    );
    expect(result.current.enMetas).toBe(30000);
    expect(result.current.balanceTotal).toBe(50000);
  });
});
