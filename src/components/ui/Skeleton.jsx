import './Skeleton.css';

export function Skeleton({ ancho = '100%', alto = 14, radio, style }) {
  return <span className="skeleton" aria-hidden="true" style={{ width: ancho, height: alto, borderRadius: radio, ...style }} />;
}

// Envuelve un grupo de skeletons: avisa a lectores de pantalla que esta cargando.
export function Cargando({ children, className = '' }) {
  return (
    <div className={`cargando ${className}`} role="status" aria-busy="true">
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  );
}

export function SkeletonTarjeta() {
  return (
    <div className="skeleton-tarjeta">
      <Skeleton ancho={36} alto={36} radio="50%" />
      <Skeleton ancho="60%" alto={13} />
      <Skeleton ancho="80%" alto={20} />
      <Skeleton alto={6} radio="999px" />
    </div>
  );
}

export function SkeletonFila() {
  return (
    <div className="skeleton-fila">
      <Skeleton ancho={34} alto={34} radio="50%" />
      <div className="skeleton-fila__texto">
        <Skeleton ancho="55%" alto={13} />
        <Skeleton ancho="35%" alto={11} />
      </div>
      <Skeleton ancho={64} alto={16} />
    </div>
  );
}

export function SkeletonLista({ filas = 4 }) {
  return (
    <Cargando className="skeleton-lista">
      {Array.from({ length: filas }, (_, i) => (
        <SkeletonFila key={i} />
      ))}
    </Cargando>
  );
}

export function SkeletonInicio() {
  return (
    <Cargando className="skeleton-inicio">
      <div className="skeleton-tarjetas">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonTarjeta key={i} />
        ))}
      </div>
      <Skeleton ancho="40%" alto={18} />
      <div className="skeleton-lista">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonFila key={i} />
        ))}
      </div>
    </Cargando>
  );
}

export function SkeletonPantalla() {
  return (
    <Cargando className="skeleton-pantalla">
      <div className="skeleton-encabezado">
        <Skeleton ancho="35%" alto={14} />
        <Skeleton ancho="55%" alto={34} radio="10px" />
        <div className="skeleton-fila">
          <Skeleton alto={44} radio="14px" />
          <Skeleton alto={44} radio="14px" />
        </div>
      </div>
      <SkeletonInicio />
    </Cargando>
  );
}
