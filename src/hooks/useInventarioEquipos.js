import { useMemo } from 'react';
import { equiposSinVender, pendientes, resumenInventario } from '../utils/inventory';
import { etiquetasDe } from '../utils/etiquetas';

// Equipos sin vender de las categorias de inventario, su resumen y las sugerencias de grupo.
export function useInventarioEquipos({ allCategories, expenses, fundings, estados }) {
  // Inventario de equipos: por categoría marcada como inventario, los grupos con
  // compras y sin ventas. Los que pasan del plazo generan un aviso arriba.
  const equiposPorCategoria = useMemo(() => {
    const map = {};
    for (const cat of allCategories) {
      if (cat.es_inventario) {
        map[cat.id] = equiposSinVender({ categoryId: cat.id, expenses, fundings, estados: estados });
      }
    }
    return map;
  }, [allCategories, expenses, fundings, estados]);
  const resumenDeInventario = useMemo(
    () => resumenInventario(allCategories, equiposPorCategoria),
    [allCategories, equiposPorCategoria]
  );

  // Grupos ("agrupar como") ya usados, para sugerirlos en los formularios.
  const etiquetasConocidas = (categoryId) => etiquetasDe([...expenses, ...fundings], categoryId);

  // Sugerencias de grupo al escribir un gasto o una venta. En categorías de inventario
  // (celulares) solo se ofrecen los equipos que siguen sin vender, no los ya vendidos
  // ni los que quedaron para repuestos o dados por pérdida.
  const sugerenciasDeGrupos = (categoryId) => {
    const sinVender = (id) => pendientes(equiposPorCategoria[id] || []).map((e) => e.nombre);
    const esInventario = (id) => !!allCategories.find((c) => c.id === id)?.es_inventario;
    if (categoryId) return esInventario(categoryId) ? sinVender(categoryId) : etiquetasConocidas(categoryId);
    const deOtras = etiquetasDe([...expenses, ...fundings].filter((x) => !esInventario(x.category_id)));
    const deInventario = allCategories.filter((c) => c.es_inventario).flatMap((c) => sinVender(c.id));
    return [...new Set([...deOtras, ...deInventario])];
  };
  const equiposAtrasados = resumenDeInventario.atrasados;

  return { equiposPorCategoria, resumenDeInventario, equiposAtrasados, etiquetasConocidas, sugerenciasDeGrupos };
}
