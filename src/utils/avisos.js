import { formatCurrency } from './formatCurrency';
import { mostrarToast } from './toasts';
import { alertar } from './dialogs';

const plata = (n) => formatCurrency(Number(n) || 0);

// Mensajes cortos de confirmacion: que paso, cuanto y el efecto principal.
export const mensajes = {
  gastoGuardado: ({ monto, categoria, saldoRestante, sinConexion }) =>
    sinConexion
      ? `Gasto de ${plata(monto)} guardado sin conexión: se sube cuando vuelva la señal`
      : `Gasto guardado: ${plata(monto)} en ${categoria}${saldoRestante === undefined ? '' : ` · quedan ${plata(saldoRestante)}`}`,
  gastoActualizado: ({ monto, categoria }) => `Gasto actualizado: ${plata(monto)} en ${categoria}`,
  gastoEliminado: ({ monto, categoria }) => `Gasto eliminado: ${plata(monto)} en ${categoria}`,
  ingresoGuardado: ({ monto, cantidadCategorias }) =>
    cantidadCategorias > 0
      ? `Ingreso guardado: ${plata(monto)} · repartido en ${cantidadCategorias} ${cantidadCategorias === 1 ? 'categoría' : 'categorías'}`
      : `Ingreso guardado: ${plata(monto)} · sin repartir`,
  ingresoActualizado: ({ monto }) => `Ingreso actualizado: ${plata(monto)}`,
  ingresoRepartido: ({ total, cantidadCategorias }) =>
    `Repartidos ${plata(total)} en ${cantidadCategorias} ${cantidadCategorias === 1 ? 'categoría' : 'categorías'}`,
  aporteGuardado: ({ monto, categoria, saldoNuevo }) =>
    `${plata(monto)} agregados a ${categoria}${saldoNuevo === undefined ? '' : ` · ahora tiene ${plata(saldoNuevo)}`}`,
  aporteActualizado: ({ monto }) => `Aporte actualizado: ${plata(monto)}`,
  transferencia: ({ monto, desde, hacia }) => `${plata(monto)} movidos de ${desde} a ${hacia}`,
  transferenciaActualizada: ({ monto }) => `Movimiento actualizado: ${plata(monto)}`,
  metaCreada: ({ nombre, objetivo }) => `Meta creada: ${nombre} · objetivo ${plata(objetivo)}`,
  metaActualizada: ({ nombre }) => `Meta actualizada: ${nombre}`,
  metaCumplida: ({ nombre }) => `Meta cumplida: ${nombre}`,
  aporteMeta: ({ monto, meta }) => `${plata(monto)} ahorrados en ${meta}`,
  deudaCreada: ({ tipo, persona, monto }) =>
    tipo === 'prestado' ? `Registrado: le prestaste ${plata(monto)} a ${persona}` : `Registrado: le debes ${plata(monto)} a ${persona}`,
  deudaActualizada: ({ persona }) => `Registro de ${persona} actualizado`,
  deudaPagada: ({ tipo, persona, monto }) =>
    tipo === 'prestado' ? `${persona} te devolvió ${plata(monto)}` : `Le pagaste ${plata(monto)} a ${persona}`,
  recurrenteCreado: ({ nombre, monto, diaMes }) => `Gasto recurrente creado: ${nombre} · ${plata(monto)} el día ${diaMes}`,
  recurrenteActualizado: ({ nombre }) => `Gasto recurrente actualizado: ${nombre}`,
  presupuestoCreado: ({ categoria, monto, semanas }) =>
    `Presupuesto semanal activo: ${plata(monto)} por semana en ${categoria} · ${semanas} ${semanas === 1 ? 'semana' : 'semanas'}`,
  presupuestoActualizado: ({ categoria, monto }) => `Presupuesto semanal de ${categoria} actualizado: ${plata(monto)}`,
  presupuestoApagado: ({ categoria }) => `Presupuesto semanal de ${categoria} apagado`,
  equipo: ({ nombre, estado }) =>
    estado === 'repuesto'
      ? `${nombre} marcado para repuestos`
      : estado === 'perdida'
        ? `${nombre} dado por pérdida`
        : `${nombre} vuelve al inventario`,
  categoriaCreada: ({ nombre }) => `Categoría creada: ${nombre}`,
  categoriaActualizada: ({ nombre }) => `Categoría actualizada: ${nombre}`,
  categoriaEliminada: ({ nombre }) => `Categoría eliminada: ${nombre}`,
};

export function avisarOk(mensaje) {
  mostrarToast({ mensaje, duracion: 4500 });
}

// Borrar algo avisa abajo con "Deshacer" unos segundos: vuelve a insertar las filas
// tal como estaban. Por eso no se pregunta antes de borrar.
export const avisarBorrado = (mensaje, restaurar) =>
  mostrarToast({
    mensaje,
    accion: 'Deshacer',
    alAccionar: async () => {
      try {
        await restaurar();
      } catch (err) {
        alertar(err.message);
      }
    },
  });
