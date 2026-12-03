import { ArrowUpDown } from 'lucide-react';
import { ETIQUETAS_ORDEN, ORDEN_COMPLETO } from '../../utils/ordenar';
import './OrdenSelect.css';

export function OrdenSelect({ value, onChange, opciones = ORDEN_COMPLETO, etiquetas = {} }) {
  return (
    <label className="orden-select">
      <ArrowUpDown size={13} aria-hidden="true" />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Ordenar por">
        {opciones.map((op) => (
          <option key={op} value={op}>
            {etiquetas[op] || ETIQUETAS_ORDEN[op]}
          </option>
        ))}
      </select>
    </label>
  );
}
