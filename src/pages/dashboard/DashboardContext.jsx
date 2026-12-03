import { createContext, useContext } from 'react';

const DashboardContext = createContext(null);

export const DashboardProvider = DashboardContext.Provider;

// oxlint-disable-next-line react/only-export-components -- patron estandar de Context (Provider + hook en el mismo archivo)
export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard debe usarse dentro de <DashboardProvider>');
  return ctx;
}
