import { createContext, useContext } from 'react';
import type { Data, Role } from './data';

export interface Ctx {
  d: Data;
  role: Role;
  me: string; // empresa del perfil activo
  page: string;
  update: (fn: (d: Data) => void) => void;
  go: (page: string) => void;
  goRole: (role: Role, page: string) => void;
  toast: (text: string, sub?: string) => void;
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);
