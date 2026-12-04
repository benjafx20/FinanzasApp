import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { alertar } from '../../utils/dialogs';
import { hoyISO } from '../../utils/dates';
import { construirHojas, descargarExcel } from '../../utils/exportData';
import { ThemeToggle } from '../layout/ThemeToggle';
import { PaletteSwitcher } from '../layout/PaletteSwitcher';
import { NotificationsSection } from './NotificationsSection';
import { PinSection } from './PinSection';
import { PrivacySection } from './PrivacySection';
import './SettingsModal.css';

// Ajustes: bloqueo con PIN, respaldo de datos en Excel y notificaciones.
export function SettingsModal({ open, onClose, userId, datos, onShowHelp }) {
  const [exportando, setExportando] = useState(false);

  const exportar = async () => {
    setExportando(true);
    try {
      const fecha = hoyISO();
      const hojas = construirHojas({ ...datos, fechaRespaldo: fecha });
      await descargarExcel(hojas, `finanzas-respaldo-${fecha}.xlsx`);
    } catch (err) {
      await alertar('No se pudo generar el Excel. Intenta de nuevo.', 'No se pudo');
      console.error('[SettingsModal] exportar:', err);
    } finally {
      setExportando(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Ajustes">
      <div className="settings-modal">
        <section className="settings-modal__seccion">
          <strong>Apariencia</strong>
          <div className="settings-modal__fila">
            <span>Tema claro / oscuro</span>
            <ThemeToggle />
          </div>
          <PaletteSwitcher />
          {onShowHelp && (
            <Button
              type="button"
              fullWidth
              onClick={() => {
                onClose();
                onShowHelp();
              }}
            >
              Ver tutorial
            </Button>
          )}
        </section>
        <PinSection userId={userId} />
        <section className="settings-modal__seccion">
          <strong>Respaldo de tus datos</strong>
          <p className="dashboard__empty">
            Descarga un Excel con todo: gastos, ingresos, aportes, movimientos, metas, deudas, recurrentes y presupuestos
            (cada uno en su hoja). No incluye las fotos de las boletas.
          </p>
          <Button type="button" fullWidth disabled={exportando} onClick={exportar}>
            {exportando ? 'Generando…' : 'Descargar Excel'}
          </Button>
        </section>
        <NotificationsSection userId={userId} />
        <PrivacySection userId={userId} />
      </div>
    </Modal>
  );
}
