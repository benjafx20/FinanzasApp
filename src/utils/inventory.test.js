import { describe, it, expect } from 'vitest';
import { equiposSinVender, estadoKey, pendientes, descartados } from './inventory';

const hoy = '2026-10-30';

describe('equiposSinVender', () => {
  it('un equipo con compras y sin ventas está sin vender, con costo y días desde la primera compra', () => {
    const r = equiposSinVender({
      categoryId: 'cel',
      hoy,
      expenses: [
        { category_id: 'cel', etiqueta: 'iPhone 12', fecha: '2026-10-10', monto: 200000 },
        { category_id: 'cel', etiqueta: 'iPhone 12', fecha: '2026-10-12', monto: 15000 }, // reparación
      ],
      fundings: [],
    });
    expect(r).toEqual([{ nombre: 'iPhone 12', costo: 215000, primeraCompra: '2026-10-10', dias: 20, atrasado: true, estado: null }]);
  });

  it('un equipo con una venta (aporte con el mismo grupo) ya no está en inventario', () => {
    const r = equiposSinVender({
      categoryId: 'cel',
      hoy,
      expenses: [{ category_id: 'cel', etiqueta: 'Samsung A06', fecha: '2026-10-01', monto: 90000 }],
      fundings: [{ category_id: 'cel', etiqueta: 'samsung a06 ', monto: 120000 }],
    });
    expect(r).toEqual([]);
  });

  it('marca como atrasado solo desde los 15 días', () => {
    const base = { categoryId: 'cel', hoy, fundings: [] };
    const gasto = (fecha) => [{ category_id: 'cel', etiqueta: 'X', fecha, monto: 1000 }];
    expect(equiposSinVender({ ...base, expenses: gasto('2026-10-16') })[0].atrasado).toBe(false); // 14 días
    expect(equiposSinVender({ ...base, expenses: gasto('2026-10-15') })[0].atrasado).toBe(true); // 15 días
  });

  it('ignora otras categorías y gastos sin grupo', () => {
    const r = equiposSinVender({
      categoryId: 'cel',
      hoy,
      expenses: [
        { category_id: 'otra', etiqueta: 'X', fecha: '2026-10-01', monto: 1 },
        { category_id: 'cel', etiqueta: null, fecha: '2026-10-01', monto: 1 },
      ],
      fundings: [],
    });
    expect(r).toEqual([]);
  });
});

describe('equipos para repuestos o dados por pérdida', () => {
  const base = {
    categoryId: 'cel',
    hoy: '2026-10-30',
    expenses: [
      { category_id: 'cel', etiqueta: 'iPhone 12', fecha: '2026-10-01', monto: 100000 },
      { category_id: 'cel', etiqueta: 'Samsung A06', fecha: '2026-10-01', monto: 50000 },
    ],
    fundings: [],
  };
  it('los equipos con estado salen de los pendientes y quedan en descartados', () => {
    const r = equiposSinVender({ ...base, estados: { [estadoKey('cel', 'samsung a06')]: 'perdida' } });
    expect(pendientes(r).map((e) => e.nombre)).toEqual(['iPhone 12']);
    expect(descartados(r).map((e) => [e.nombre, e.estado])).toEqual([['Samsung A06', 'perdida']]);
  });
  it('sin estados, todos esperan venta', () => {
    expect(pendientes(equiposSinVender(base))).toHaveLength(2);
  });
});

describe('resumenes de inventario', () => {
  const eq = (nombre, costo, atrasado, estado = null) => ({ nombre, costo, atrasado, estado });

  it('resumenEquipos ignora repuestos y perdidas', async () => {
    const { resumenEquipos } = await import('./inventory');
    const r = resumenEquipos([eq('a', 100, true), eq('b', 50, false), eq('c', 70, true, 'perdida'), eq('d', 30, false, 'repuesto')]);
    expect(r).toEqual({ sinVender: 2, platParada: 150, atrasados: 1 });
  });

  it('resumenInventario junta categorias de inventario y deja la categoria en cada atrasado', async () => {
    const { resumenInventario } = await import('./inventory');
    const cats = [{ id: 'c1', es_inventario: true }, { id: 'c2', es_inventario: false }, { id: 'c3', es_inventario: true }];
    const porCat = { c1: [eq('a', 100, true)], c2: [eq('x', 999, true)], c3: [eq('b', 40, false), eq('c', 60, true)] };
    const r = resumenInventario(cats, porCat);
    expect(r.sinVender).toBe(3);
    expect(r.platParada).toBe(200);
    expect(r.atrasados.map((e) => `${e.nombre}:${e.categoria.id}`)).toEqual(['a:c1', 'c:c3']);
  });
});
