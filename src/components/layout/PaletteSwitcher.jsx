import { Check } from 'lucide-react';
import { PALETTES } from '../../utils/palettes';
import { useTheme } from '../../context/ThemeContext';
import './PaletteSwitcher.css';

export function PaletteSwitcher() {
  const { palette, setPalette } = useTheme();

  return (
    <div className="palette-switcher__list">
      {PALETTES.map((p) => {
        const active = p.id === palette;
        return (
          <button
            key={p.id}
            type="button"
            className={`palette-switcher__option ${active ? 'palette-switcher__option--active' : ''}`}
            onClick={() => setPalette(p.id)}
          >
            <span className="palette-switcher__swatch">
              <span style={{ background: p.swatch[0] }} />
              <span style={{ background: p.swatch[1] }} />
            </span>
            <span className="palette-switcher__texto">
              <span className="palette-switcher__nombre">{p.nombre}</span>
              <span className="palette-switcher__descripcion">{p.descripcion}</span>
            </span>
            {active && <Check size={18} className="palette-switcher__check" />}
          </button>
        );
      })}
    </div>
  );
}
