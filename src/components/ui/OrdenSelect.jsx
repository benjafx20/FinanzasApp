import { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, Check } from 'lucide-react';
import { ETIQUETAS_ORDEN, ORDEN_COMPLETO } from '../../utils/ordenar';
import './OrdenSelect.css';

export function OrdenSelect({ value, onChange, opciones = ORDEN_COMPLETO, etiquetas = {} }) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef(null);
  const nombre = (op) => etiquetas[op] || ETIQUETAS_ORDEN[op];

  useEffect(() => {
    if (!abierto) return;
    const cerrarFuera = (e) => {
      if (raiz.current && !raiz.current.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('pointerdown', cerrarFuera);
    return () => document.removeEventListener('pointerdown', cerrarFuera);
  }, [abierto]);

  return (
    <div className="orden-select" ref={raiz}>
      <button
        type="button"
        className="orden-select__boton"
        onClick={() => setAbierto((a) => !a)}
        aria-label="Ordenar por"
        aria-expanded={abierto}
        title={nombre(value)}
      >
        <ArrowUpDown size={14} aria-hidden="true" />
      </button>
      {abierto && (
        <div className="orden-select__menu" role="menu">
          {opciones.map((op) => (
            <button
              key={op}
              type="button"
              role="menuitemradio"
              aria-checked={op === value}
              className={`orden-select__opcion ${op === value ? 'orden-select__opcion--activa' : ''}`}
              onClick={() => {
                onChange(op);
                setAbierto(false);
              }}
            >
              <span>{nombre(op)}</span>
              {op === value && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
