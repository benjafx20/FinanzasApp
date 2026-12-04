import { ChevronDown } from 'lucide-react';

// Sección plegable: el detalle de una categoría tiene mucha información, así que
// todo arranca cerrado (con un resumen en el título) y se abre solo lo que se necesita.
export function SeccionPlegable({ titulo, resumen, abierta, onToggle, children }) {
  return (
    <div className="category-detail__grupos">
      <button type="button" onClick={onToggle} aria-expanded={abierta} className="category-detail__seccion-boton">
        <span>
          {titulo}
          {resumen ? <span className="category-detail__seccion-resumen"> · {resumen}</span> : null}
        </span>
        <ChevronDown size={16} className={`category-detail__seccion-flecha ${abierta ? 'category-detail__seccion-flecha--abierta' : ''}`} />
      </button>
      {abierta && children}
    </div>
  );
}
