// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOrdenGuardado } from './useOrdenGuardado';

beforeEach(() => localStorage.clear());

describe('useOrdenGuardado', () => {
  it('usa el orden por defecto la primera vez', () => {
    const { result } = renderHook(() => useOrdenGuardado('lista', 'fecha-desc'));
    expect(result.current[0]).toBe('fecha-desc');
  });
  it('recuerda el orden elegido', () => {
    const a = renderHook(() => useOrdenGuardado('lista', 'fecha-desc'));
    act(() => a.result.current[1]('monto-asc'));
    const b = renderHook(() => useOrdenGuardado('lista', 'fecha-desc'));
    expect(b.result.current[0]).toBe('monto-asc');
  });
  it('ignora un valor guardado que ya no existe', () => {
    localStorage.setItem('fin-orden:lista', 'raro');
    const { result } = renderHook(() => useOrdenGuardado('lista', 'fecha-desc', ['fecha-desc', 'monto-asc']));
    expect(result.current[0]).toBe('fecha-desc');
  });
});
