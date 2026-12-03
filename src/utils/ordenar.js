export const ETIQUETAS_ORDEN = {
  'fecha-desc': 'Fecha: más reciente',
  'fecha-asc': 'Fecha: más antigua',
  'monto-desc': 'Monto: mayor a menor',
  'monto-asc': 'Monto: menor a mayor',
  'nombre-asc': 'Nombre: A a Z',
  'nombre-desc': 'Nombre: Z a A',
};

export const ORDEN_COMPLETO = ['fecha-desc', 'fecha-asc', 'monto-desc', 'monto-asc', 'nombre-asc', 'nombre-desc'];

const comparar = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''), 'es', { sensitivity: 'base', numeric: true });
};

// obtener = { fecha, monto, nombre }: funciones que sacan cada dato de un elemento.
export function ordenar(lista, orden, obtener) {
  const [campo, sentido] = String(orden).split('-');
  const sacar = obtener[campo];
  if (!sacar) return lista;
  const signo = sentido === 'asc' ? 1 : -1;
  return lista
    .map((item, i) => ({ item, i }))
    .sort((x, y) => signo * comparar(sacar(x.item), sacar(y.item)) || x.i - y.i)
    .map((x) => x.item);
}
