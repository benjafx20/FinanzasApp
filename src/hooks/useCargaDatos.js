import { useCallback, useEffect, useRef, useState } from 'react';

// Carga de datos comun a todos los hooks de listas.
// `cargar` pide los datos, los guarda con su propio setState y devuelve
// un texto de error (o nada si salio bien).
// Solo la primera carga muestra "cargando"; al volver a la app se refresca
// en silencio para que la lista no parpadee.
export function useCargaDatos(userId, cargar) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const cargadoRef = useRef(false);
  const cargarRef = useRef(cargar);

  useEffect(() => {
    cargarRef.current = cargar;
  });

  const recargar = useCallback(async () => {
    if (!userId) return;
    if (!cargadoRef.current) setLoading(true);
    setError(null);
    const mensaje = await cargarRef.current();
    if (mensaje) setError(mensaje);
    setLoading(false);
    cargadoRef.current = true;
  }, [userId]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { loading, error, recargar };
}
