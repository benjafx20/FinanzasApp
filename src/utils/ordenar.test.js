import { describe, it, expect } from 'vitest';
import { ordenar } from './ordenar';

const lista = [
  { n: 'Samsung', m: 50000, f: '2026-11-02' },
  { n: 'iPhone', m: 120000, f: '2026-10-15' },
  { n: 'Moto', m: 50000, f: '2026-11-20' },
];
const obtener = { nombre: (x) => x.n, monto: (x) => x.m, fecha: (x) => x.f };

describe('ordenar', () => {
  it('por monto de mayor a menor y menor a mayor', () => {
    expect(ordenar(lista, 'monto-desc', obtener).map((x) => x.n)).toEqual(['iPhone', 'Samsung', 'Moto']);
    expect(ordenar(lista, 'monto-asc', obtener).map((x) => x.n)).toEqual(['Samsung', 'Moto', 'iPhone']);
  });
  it('por fecha', () => {
    expect(ordenar(lista, 'fecha-desc', obtener).map((x) => x.n)).toEqual(['Moto', 'Samsung', 'iPhone']);
    expect(ordenar(lista, 'fecha-asc', obtener).map((x) => x.n)).toEqual(['iPhone', 'Samsung', 'Moto']);
  });
  it('por nombre sin importar mayusculas', () => {
    expect(ordenar(lista, 'nombre-asc', obtener).map((x) => x.n)).toEqual(['iPhone', 'Moto', 'Samsung']);
    expect(ordenar(lista, 'nombre-desc', obtener).map((x) => x.n)).toEqual(['Samsung', 'Moto', 'iPhone']);
  });
  it('no cambia la lista original', () => {
    const copia = [...lista];
    ordenar(lista, 'monto-asc', obtener);
    expect(lista).toEqual(copia);
  });
});
