import type { AdvanceStatus, Cession, Data, Invoice, ParticipantStatus, TransferStatus } from './data';
import { freeAmount, short, pendingTransfer } from './data';

export type Tone = 'ok' | 'warn' | 'err' | 'info' | 'neutral' | 'primary';

// Amarillo = la persona que mira tiene que hacer algo; si espera a otro, azul.
export const cessionToneBank = (c: Cession): Tone => (c === 'en_curso' ? 'warn' : CESSION[c][1]);

export const CESSION: Record<Cession, [string, Tone]> = {
  sin_ceder: ['Sin ceder', 'neutral'],
  en_curso: ['Cesión en curso', 'info'], // para el banco es 'warn': ver cessionToneBank
  cedida: ['Cedida', 'info'],
};

// Cómo ve el banco cada anticipación
export const ADV_BANK: Record<AdvanceStatus, [string, Tone]> = {
  por_aprobar: ['Por aprobar', 'warn'],
  falta_cesion: ['Aprobada, falta la cesión', 'warn'],
  por_pagar: ['Aprobada, lista para pagar', 'warn'],
  pagada: ['Pagada', 'primary'],
  rechazada: ['Rechazada', 'err'],
  rechazada_cesion: ['Rechazada por la cesión', 'err'],
  expirada: ['Expirada', 'neutral'],
};

// Cómo la ve el proveedor
export const ADV_SUPPLIER: Record<AdvanceStatus, [string, Tone]> = {
  por_aprobar: ['Pendiente de aprobación', 'info'],
  falta_cesion: ['Pendiente de cesión', 'info'],
  por_pagar: ['Aprobada', 'ok'],
  pagada: ['Pagada', 'primary'],
  rechazada: ['Rechazada', 'err'],
  rechazada_cesion: ['Rechazada', 'err'],
  expirada: ['Expirada', 'neutral'],
};

export const TRANSFER: Record<TransferStatus, [string, Tone]> = {
  pendiente_cesion: ['Pendiente de cesión', 'info'],
  esperando_registro: ['Esperando registro', 'info'],
  cedida: ['Cedida', 'info'],
  cancelada: ['Cancelada', 'err'],
};

export const PART: Record<ParticipantStatus, [string, Tone]> = {
  por_aprobar: ['Por aprobar', 'warn'],
  aprobado: ['Aprobada', 'ok'],
  rechazado: ['No aprobada', 'err'],
  invitado: ['Invitación enviada', 'info'],
  vencida: ['Invitación expirada', 'err'],
};

// Estado de una factura para un proveedor (dueño de alguna parte)
export function supplierStatus(inv: Invoice, me: string, d: Data): { label: string; tone: Tone; sub?: string } {
  const mine = inv.parts.filter((p) => p.owner === me);
  if (inv.status === 'liquidada') return { label: 'Liquidada', tone: 'ok' };
  if (inv.status === 'reparto') return { label: 'Pagada', tone: 'info', sub: 'El banco reparte el pago a cada dueño' };
  if (inv.status === 'no_operada') return { label: 'No operada en Passa', tone: 'neutral', sub: `Se la cobras directo a ${short(inv.payer)}` };
  if (inv.status === 'atrasada') return { label: 'Atrasada', tone: 'err', sub: 'El gran pagador todavía no pagó' };
  const withAdv = mine.find((p) => p.advanceId);
  const freeNow = freeAmount(inv, me, d);
  if (withAdv && freeNow > 0) {
    const a = d.advances.find((x) => x.id === withAdv.advanceId);
    const inAdv = mine.filter((p) => p.advanceId).reduce((s, p) => s + p.amount, 0);
    return { label: 'Disponible', tone: 'ok', sub: `${'$' + inAdv.toLocaleString('es-CL')} en ${a?.status === 'pagada' ? 'anticipación' : 'una anticipación'} · ${withAdv.advanceId}` };
  }
  if (withAdv) {
    const a = d.advances.find((x) => x.id === withAdv.advanceId);
    if (a && a.status === 'pagada') return { label: 'Anticipada', tone: 'primary', sub: a.id };
    if (a) return { label: 'En una anticipación', tone: 'info', sub: a.id + (a.status === 'por_aprobar' ? ' · pendiente de aprobación' : a.status === 'falta_cesion' ? ' · registrando la cesión' : ' · aprobada') };
  }
  const anticipatedByMe = inv.parts.find((p) => p.owner === 'Banco' && p.from === me);
  if (!mine.length && anticipatedByMe) {
    const a = d.advances.find((x) => x.id === anticipatedByMe.advanceId);
    return { label: 'Anticipada', tone: 'primary', sub: a?.id };
  }
  const recvPending = mine.find((p) => p.how === 'transferencia' && pendingTransfer(d, p.transferId));
  if (recvPending) return { label: 'Pendiente de cesión', tone: 'info', sub: `de ${recvPending.from}` };
  const out = d.transfers.filter((t) => t.invoiceId === inv.id && t.from === me && t.status !== 'cancelada').reduce((s, t) => s + t.amount, 0);
  if (freeAmount(inv, me, d) > 0) return { label: 'Disponible', tone: 'ok', sub: out ? `${'$' + out.toLocaleString('es-CL')} en una transferencia` : undefined };
  if (!mine.length) return { label: 'Transferida', tone: 'info' };
  return { label: 'Sin saldo', tone: 'neutral' };
}
