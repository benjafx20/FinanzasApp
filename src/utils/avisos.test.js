import { describe, it, expect } from 'vitest';
import { mensajes } from './avisos';

const limpio = (t) => t.replace(/ /g, ' ');

describe('mensajes de confirmacion', () => {
  it('gasto con saldo restante', () => {
    expect(limpio(mensajes.gastoGuardado({ monto: 12990, categoria: 'Comida', saldoRestante: 37010 }))).toBe(
      'Gasto guardado: $12.990 en Comida · quedan $37.010'
    );
  });
  it('gasto sin conexion avisa que se sube despues', () => {
    expect(limpio(mensajes.gastoGuardado({ monto: 5000, categoria: 'Comida', sinConexion: true }))).toContain('sin conexión');
  });
  it('ingreso repartido y sin repartir', () => {
    expect(limpio(mensajes.ingresoGuardado({ monto: 40000, cantidadCategorias: 2 }))).toBe('Ingreso guardado: $40.000 · repartido en 2 categorías');
    expect(limpio(mensajes.ingresoGuardado({ monto: 40000, cantidadCategorias: 0 }))).toBe('Ingreso guardado: $40.000 · sin repartir');
  });
  it('deuda segun tipo', () => {
    expect(limpio(mensajes.deudaCreada({ tipo: 'prestado', persona: 'Juan', monto: 20000 }))).toBe('Registrado: le prestaste $20.000 a Juan');
    expect(limpio(mensajes.deudaCreada({ tipo: 'debo', persona: 'Ana', monto: 9000 }))).toBe('Registrado: le debes $9.000 a Ana');
  });
  it('equipo segun estado', () => {
    expect(mensajes.equipo({ nombre: 'Moto G', estado: 'perdida' })).toBe('Moto G dado por pérdida');
    expect(mensajes.equipo({ nombre: 'Moto G', estado: null })).toBe('Moto G vuelve al inventario');
  });
  it('transferencia', () => {
    expect(limpio(mensajes.transferencia({ monto: 15000, desde: 'Comida', hacia: 'Ocio' }))).toBe('$15.000 movidos de Comida a Ocio');
  });
});
