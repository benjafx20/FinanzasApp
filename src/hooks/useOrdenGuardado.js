import { useState, useCallback } from 'react';

const prefijo = 'fin-orden:';

function leer(id, defecto, validas) {
  try {
    const guardado = localStorage.getItem(prefijo + id);
    if (guardado && (!validas || validas.includes(guardado))) return guardado;
  } catch {
    // sin almacenamiento: se usa el orden por defecto
  }
  return defecto;
}

export function useOrdenGuardado(id, defecto, validas) {
  const [orden, setOrdenEstado] = useState(() => leer(id, defecto, validas));
  const setOrden = useCallback(
    (nuevo) => {
      setOrdenEstado(nuevo);
      try {
        localStorage.setItem(prefijo + id, nuevo);
      } catch {
        // no pasa nada si no se puede guardar
      }
    },
    [id]
  );
  return [orden, setOrden];
}
