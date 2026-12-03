// Busca en gastos (nota + nombre de categoría), ingresos (nota) y deudas
// (persona + nota) a la vez, y devuelve todo junto ordenado por fecha,
// más reciente primero. Coincidencia simple por texto (sin acentos ni
// mayúsculas), no hace falta nada más sofisticado para un buscador personal.

export function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // saca tildes
}

export function searchAll({ query, expenses = [], incomes = [], debts = [], categories = [], permitirVacio = false }) {
  const q = normalizar(query.trim());
  if (!q && !permitirVacio) return [];

  const categoriaPorId = Object.fromEntries(categories.map((c) => [c.id, c]));
  const resultados = [];

  for (const e of expenses) {
    const cat = e.categories || categoriaPorId[e.category_id];
    const texto = normalizar(`${e.nota || ''} ${cat?.nombre || ''} ${e.etiqueta || ''}`);
    if (!q || texto.includes(q)) {
      resultados.push({
        tipo: 'gasto',
        id: e.id,
        fecha: e.fecha,
        monto: Number(e.monto),
        titulo: cat?.nombre || 'Sin categoría',
        subtitulo: e.etiqueta || e.nota || '',
        raw: e,
      });
    }
  }

  for (const i of incomes) {
    const texto = normalizar(i.nota || '');
    if (!q || texto.includes(q)) {
      resultados.push({
        tipo: 'ingreso',
        id: i.id,
        fecha: i.fecha,
        monto: Number(i.monto),
        titulo: 'Ingreso',
        subtitulo: i.nota || '',
        raw: i,
      });
    }
  }

  for (const d of debts) {
    const texto = normalizar(`${d.persona} ${d.nota || ''}`);
    if (!q || texto.includes(q)) {
      resultados.push({
        tipo: 'deuda',
        id: d.id,
        fecha: d.fecha,
        monto: Number(d.monto),
        titulo: d.persona,
        subtitulo: d.tipo === 'prestado' ? 'Le prestaste' : 'Le debes',
        raw: d,
      });
    }
  }

  return resultados.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export const FILTROS_VACIOS = { tipo: 'todos', categoryId: '', desde: '', hasta: '', min: '', max: '' };

export function cantidadFiltros(f) {
  return [f.tipo !== 'todos', !!f.categoryId, !!f.desde, !!f.hasta, f.min !== '', f.max !== ''].filter(Boolean).length;
}

export function filtrarResultados(resultados, f) {
  const min = f.min === '' ? null : Number(f.min);
  const max = f.max === '' ? null : Number(f.max);
  return resultados.filter((r) => {
    if (f.tipo !== 'todos' && r.tipo !== f.tipo) return false;
    if (f.categoryId && !(r.tipo === 'gasto' && r.raw.category_id === f.categoryId)) return false;
    if (f.desde && r.fecha < f.desde) return false;
    if (f.hasta && r.fecha > f.hasta) return false;
    if (min !== null && r.monto < min) return false;
    if (max !== null && r.monto > max) return false;
    return true;
  });
}
