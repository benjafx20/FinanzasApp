import { Search, Eye, EyeOff, Settings } from 'lucide-react';
import { Amount } from '../ui/Amount';
import { Skeleton } from '../ui/Skeleton';
import { usePrivacy } from '../../context/PrivacyContext';
import './Header.css';

export function Header({ totalMes, totalSemana, balance, enMetas = 0, cargando = false, onSignOut, onShowSearch, onShowSettings }) {
  const balancePositivo = balance >= 0;
  const { hidden, toggleHidden } = usePrivacy();

  return (
    <header className="app-header">
      <div className="app-header__top">
        <span className="app-header__brand">👛 Mis Finanzas</span>
        <div className="app-header__actions">
          <button
            className="app-header__help"
            onClick={toggleHidden}
            aria-label={hidden ? 'Mostrar montos' : 'Ocultar montos (modo lectura)'}
          >
            {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
          <button className="app-header__help" onClick={onShowSearch} aria-label="Buscar">
            <Search size={13} />
          </button>
          <button className="app-header__help" onClick={onShowSettings} aria-label="Ajustes y respaldo">
            <Settings size={13} />
          </button>
          <button className="app-header__logout" onClick={onSignOut}>Salir</button>
        </div>
      </div>

      <div className="app-header__content">
        <div className="app-header__primary">
          <p className="app-header__balance-label">Balance total</p>
          <p className={`app-header__balance-hero ${balancePositivo ? '' : 'app-header__balance-hero--negativo'}`}>
            {cargando ? <Skeleton ancho="70%" alto={32} radio="10px" /> : <Amount value={balance} />}
          </p>
          {!cargando && enMetas > 0 && (
            <p className="app-header__en-metas">
              Incluye <Amount value={enMetas} /> guardados en metas
            </p>
          )}
        </div>

        <div className="app-header__summary">
          <div className="app-header__chip app-header__chip--highlight">
            <span>Este mes</span>
            <b>{cargando ? <Skeleton ancho={60} alto={14} /> : <Amount value={totalMes} />}</b>
          </div>
          <div className="app-header__chip">
            <span>Esta semana</span>
            <b>{cargando ? <Skeleton ancho={60} alto={14} /> : <Amount value={totalSemana} />}</b>
          </div>
        </div>
      </div>
    </header>
  );
}
