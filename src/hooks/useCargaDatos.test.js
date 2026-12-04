// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useCargaDatos } from './useCargaDatos';

describe('useCargaDatos', () => {
  it('carga una vez y deja loading en false', async () => {
    const cargar = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useCargaDatos('u1', cargar));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(cargar).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe(null);
  });

  it('muestra el error que devuelve cargar', async () => {
    const { result } = renderHook(() => useCargaDatos('u1', async () => 'fallo'));
    await waitFor(() => expect(result.current.error).toBe('fallo'));
    expect(result.current.loading).toBe(false);
  });

  it('al recargar no vuelve a mostrar loading', async () => {
    const { result } = renderHook(() => useCargaDatos('u1', async () => undefined));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      const promesa = result.current.recargar();
      expect(result.current.loading).toBe(false);
      await promesa;
    });
  });

  it('sin usuario no carga', async () => {
    const cargar = vi.fn();
    renderHook(() => useCargaDatos(null, cargar));
    await new Promise((r) => setTimeout(r, 20));
    expect(cargar).not.toHaveBeenCalled();
  });
});
