// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CategoryDetailModal } from './CategoryDetailModal';
import { BudgetCard } from './BudgetCard';
import { PrivacyProvider } from '../../context/PrivacyContext';

afterEach(cleanup);

const conPrivacidad = (ui) => <PrivacyProvider>{ui}</PrivacyProvider>;
const categoria = { id: 'c1', nombre: 'Celulares', color: '#123456', icono: 'smartphone', user_id: 'u1' };
const base = {
  category: categoria,
  asignado: 100000,
  saldo: 10000,
  gastadoSemana: 0,
  gastadoMes: 0,
  fundingsDeCategoria: [],
  expensesDeCategoria: [],
  esInventario: true,
};
const equipo = (nombre, costo, estado = null) => ({ nombre, costo, estado, dias: 3, atrasado: false, primeraCompra: '2026-11-20' });

describe('detalle de categoria', () => {
  it('sin presupuesto semanal no avisa saldo bajo', () => {
    render(conPrivacidad(<CategoryDetailModal {...base} plan={null} semana={null} />));
    expect(screen.queryByText(/Queda poco/)).toBeNull();
  });

  it('con presupuesto semanal activo y poco disponible avisa', () => {
    const semana = { estado: 'activo', disponible: 1000, monto: 50000 };
    render(conPrivacidad(<CategoryDetailModal {...base} plan={{ id: 'p1' }} semana={semana} />));
    expect(screen.getByText(/Queda poco/)).toBeTruthy();
  });

  it('las perdidas no salen hasta pedir verlas', () => {
    const descartados = [equipo('Moto G', 90000, 'perdida'), equipo('Redmi', 30000, 'repuesto')];
    render(conPrivacidad(<CategoryDetailModal {...base} plan={null} semana={null} descartados={descartados} />));
    fireEvent.click(screen.getByText(/Inventario de equipos/));
    expect(screen.getByText('Redmi')).toBeTruthy();
    expect(screen.queryByText('Moto G')).toBeNull();
    fireEvent.click(screen.getByText('Ver pérdidas (1)'));
    expect(screen.getByText('Moto G')).toBeTruthy();
  });
});

describe('tarjeta de categoria', () => {
  it('saldo bajo sin presupuesto no muestra aviso', () => {
    const { container } = render(conPrivacidad(<BudgetCard category={categoria} saldo={1000} semana={null} />));
    expect(container.querySelector('.budget-card--bajo')).toBeNull();
    expect(container.querySelector('.budget-card__aviso')).toBeNull();
  });
});
