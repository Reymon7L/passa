// Datos de la demo, alineados con el handoff de Figma (PoC 1). Hoy en la demo: jueves 03/12/2026.

export type Role = 'proveedor' | 'recibio' | 'pagador' | 'banco' | 'invitado';

export const TODAY = '03/12/2026';
export const TODAY_LONG = 'Jueves 3 de diciembre de 2026';

export const FERRE = 'Ferretería Los Andes SpA';
export const EMBA = 'Embalajes del Sur Ltda.';
export const CONS = 'Constructora Andina S.A.';
export const RETAIL = 'Retail Austral S.A.';
export const ACEROS = 'Aceros Pacífico SpA';
export const BANK = 'Banco · Operaciones';

// Nombre corto, como aparece en tablas
export const short = (n: string) => n.replace(/ (SpA|S\.A\.|Ltda\.)$/, '');

// Cargar es aprobar: la factura entra vigente apenas el banco confirma la planilla
export type InvoiceStatus = 'vigente' | 'no_operada' | 'atrasada' | 'reparto' | 'liquidada';
export type Cession = 'sin_ceder' | 'en_curso' | 'cedida';

export interface Part {
  owner: string; // empresa o 'Banco'
  amount: number;
  how: 'emisor' | 'transferencia' | 'anticipacion';
  from?: string;
  date?: string;
  ref?: string;
  transferId?: string; // transferencia que la originó (si está pendiente de cesión)
  advanceId?: string; // anticipación en curso sobre esta parte
}

export interface Invoice {
  id: string;
  payer: string;
  supplier: string;
  amount: number;
  issued: string;
  due: string;
  uploaded: string;
  status: InvoiceStatus;
  cession: Cession;
  cededAt?: string;
  doc: string;
  paidAt?: string;
  liquidatedAt?: string;
  splitFileAt?: string; // descargó el archivo para el reparto
  parts: Part[];
}

export type AdvanceStatus = 'por_aprobar' | 'falta_cesion' | 'por_pagar' | 'pagada' | 'rechazada' | 'rechazada_cesion' | 'expirada';

export interface Advance {
  id: string;
  supplier: string;
  payer: string;
  invoiceId: string;
  amount: number;
  days: number;
  ratePct: number;
  interest: number;
  commissionPct: number;
  commission: number;
  iva: number;
  receive: number;
  monthly: number;
  status: AdvanceStatus;
  requested: string; // dd/mm/yyyy hh:mm
  deadline: string; // texto
  approvedAt?: string;
  cessionAt?: string;
  paidAt?: string;
  reason?: string;
  expiredAt?: string;
  received?: boolean; // anticipa una parte recibida por transferencia
}

export type TransferStatus = 'pendiente_cesion' | 'esperando_registro' | 'cedida' | 'cancelada';
export interface Transfer {
  id: string;
  date: string;
  invoiceId: string;
  from: string;
  to: string;
  toEmail?: string;
  amount: number;
  ref: string;
  status: TransferStatus;
  reason?: string;
}

export type ParticipantStatus = 'por_aprobar' | 'aprobado' | 'rechazado' | 'invitado' | 'vencida';
export interface Participant {
  name: string;
  rut: string;
  role: 'Gran pagador' | 'Proveedor';
  invitedBy: string;
  contact: string;
  email: string;
  since: string;
  invitedAt: string;
  sent: string;
  status: ParticipantStatus;
  commission?: number; // % del par con quien lo invitó
  account?: string;
  expires?: string;
  pendingTransfer?: string;
}

// Sin aprobación del banco: la conexión se crea con la primera transferencia
export interface Connection { id: string; from: string; to: string; payers: string; date: string; ref: string }

export interface BankUser { name: string; email: string; profile: string; since: string; last: string }

// Historial de decisiones: solo lo ve el banco
export interface LogEntry { when: string; who: string; what: string; ref: string }

// El límite es en pesos y no vence
export interface Limit { payer: string; rut: string; limit: number; used: number }

// Comisión por par gran pagador–proveedor (%)
export const PAIR: Record<string, number> = {
  [`${CONS}|${FERRE}`]: 0.21,
  [`${RETAIL}|${FERRE}`]: 0.3,
  [`${CONS}|${EMBA}`]: 0.21,
  [`${RETAIL}|${EMBA}`]: 0.21,
};

const key = (w: string) => w.slice(6, 10) + w.slice(3, 5) + w.slice(0, 2) + w.slice(10);
export const logKey = key;

export function parseDate(s: string) {
  const [d, m, y] = s.slice(0, 10).split('/').map(Number);
  return Date.UTC(y, m - 1, d);
}
export const daysBetween = (a: string, b: string) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
export const daysTo = (due: string) => daysBetween(TODAY, due);
export function rel(due: string) {
  const n = daysTo(due);
  if (n === 0) return 'hoy';
  const a = Math.abs(n);
  return (n > 0 ? 'en ' : 'hace ') + a + (a === 1 ? ' día' : ' días');
}

export const clp = (n: number) => (n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('es-CL');
export const pct = (n: number, d = 2) => n.toFixed(d).replace('.', ',') + '%';

export function cost(amount: number, due: string, commissionPct: number, ratePct = 0.46, from = TODAY) {
  const days = Math.max(0, daysBetween(from, due));
  const interest = Math.round(amount * (ratePct / 100) * (days / 30));
  const commission = Math.round(amount * (commissionPct / 100));
  const iva = Math.round(commission * 0.19);
  const total = interest + commission + iva;
  const monthly = days > 0 ? (total / amount / (days / 30)) * 100 : 0;
  return { days, interest, commission, iva, total, receive: amount - total, monthly, ratePct, commissionPct };
}

function adv(p: Omit<Advance, 'days' | 'ratePct' | 'interest' | 'commission' | 'iva' | 'receive' | 'monthly' | 'commissionPct'> & { due: string; from: string; commissionPct?: number }): Advance {
  const cp = p.commissionPct ?? PAIR[`${p.payer}|${p.supplier}`] ?? 0;
  const c = cost(p.amount, p.due, cp, 0.46, p.from);
  const { due: _d, from: _f, ...rest } = p;
  return { ...rest, days: c.days, ratePct: 0.46, interest: c.interest, commissionPct: cp, commission: c.commission, iva: c.iva, receive: c.receive, monthly: c.monthly };
}

export function initialData() {
  const invoices: Invoice[] = [
    { id: 'F 2252', payer: CONS, supplier: FERRE, amount: 95000, issued: '20/10/2026', due: '15/01/2027', uploaded: '22/10/2026', status: 'vigente', cession: 'en_curso', doc: 'F2252.xml',
      parts: [{ owner: FERRE, amount: 55000, how: 'emisor' }, { owner: EMBA, amount: 40000, how: 'transferencia', from: FERRE, date: '03/12/2026', ref: 'Pago OC 4471', transferId: 'T-030' }] },
    { id: 'F 2260', payer: CONS, supplier: FERRE, amount: 210000, issued: '20/10/2026', due: '28/02/2027', uploaded: '24/10/2026', status: 'vigente', cession: 'cedida', cededAt: '22/11/2026', doc: 'F2260.xml',
      parts: [{ owner: FERRE, amount: 180000, how: 'emisor' }, { owner: EMBA, amount: 30000, how: 'transferencia', from: FERRE, date: '21/11/2026', ref: 'Fletes noviembre' }] },
    { id: 'F 2266', payer: CONS, supplier: FERRE, amount: 64000, issued: '01/11/2026', due: '10/03/2027', uploaded: '05/11/2026', status: 'vigente', cession: 'sin_ceder', doc: 'F2266.xml',
      parts: [{ owner: FERRE, amount: 64000, how: 'emisor' }] },
    { id: 'F 2231', payer: CONS, supplier: FERRE, amount: 150000, issued: '10/10/2026', due: '02/04/2027', uploaded: '12/10/2026', status: 'vigente', cession: 'en_curso', doc: 'F2231.xml',
      parts: [{ owner: FERRE, amount: 150000, how: 'emisor', advanceId: '#A-0412' }] },
    { id: 'F 2214', payer: CONS, supplier: FERRE, amount: 100000, issued: '05/10/2026', due: '23/12/2026', uploaded: '08/10/2026', status: 'vigente', cession: 'sin_ceder', doc: 'F2214.xml',
      parts: [{ owner: FERRE, amount: 100000, how: 'emisor', advanceId: '#A-0398' }] },
    { id: 'R 0377', payer: RETAIL, supplier: FERRE, amount: 900000, issued: '01/10/2026', due: '12/01/2027', uploaded: '03/10/2026', status: 'vigente', cession: 'cedida', cededAt: '19/11/2026', doc: 'R0377.xml',
      parts: [{ owner: 'Banco', amount: 900000, how: 'anticipacion', from: FERRE, advanceId: '#A-0380' }] },
    { id: 'F 2290', payer: RETAIL, supplier: FERRE, amount: 1200000, issued: '15/11/2026', due: '01/04/2027', uploaded: '17/11/2026', status: 'vigente', cession: 'cedida', cededAt: '20/11/2026', doc: 'F2290.xml',
      parts: [{ owner: FERRE, amount: 1200000, how: 'emisor', advanceId: '#A-0409' }] },
    { id: 'F 2195', payer: CONS, supplier: FERRE, amount: 80000, issued: '01/09/2026', due: '26/11/2026', uploaded: '03/09/2026', status: 'no_operada', cession: 'sin_ceder', doc: 'F2195.xml',
      parts: [{ owner: FERRE, amount: 80000, how: 'emisor' }] },
    { id: 'F 2102', payer: CONS, supplier: FERRE, amount: 60000, issued: '15/08/2026', due: '10/11/2026', uploaded: '18/08/2026', status: 'atrasada', cession: 'cedida', cededAt: '01/09/2026', doc: 'F2102.xml',
      parts: [{ owner: FERRE, amount: 60000, how: 'emisor' }] },
    { id: 'F 2165', payer: CONS, supplier: FERRE, amount: 120000, issued: '01/09/2026', due: '02/12/2026', uploaded: '03/09/2026', status: 'atrasada', cession: 'cedida', cededAt: '10/09/2026', doc: 'F2165.xml',
      parts: [{ owner: FERRE, amount: 80000, how: 'emisor' }, { owner: EMBA, amount: 40000, how: 'transferencia', from: FERRE, date: '10/09/2026', ref: 'Cajas septiembre' }] },
    { id: 'F 2150', payer: CONS, supplier: FERRE, amount: 210000, issued: '20/08/2026', due: '01/12/2026', uploaded: '22/08/2026', status: 'reparto', cession: 'cedida', cededAt: '30/08/2026', paidAt: '01/12/2026', doc: 'F2150.xml',
      parts: [{ owner: EMBA, amount: 30000, how: 'transferencia', from: FERRE, date: '30/08/2026', ref: 'Fletes agosto' }, { owner: FERRE, amount: 180000, how: 'emisor' }] },
    { id: 'F 2120', payer: CONS, supplier: FERRE, amount: 75000, issued: '01/08/2026', due: '25/11/2026', uploaded: '03/08/2026', status: 'liquidada', cession: 'cedida', cededAt: '12/08/2026', paidAt: '25/11/2026', liquidatedAt: '26/11/2026', doc: 'F2120.xml',
      parts: [{ owner: FERRE, amount: 75000, how: 'emisor' }] },
    // Embalajes del Sur
    { id: 'F 2188', payer: CONS, supplier: EMBA, amount: 90000, issued: '20/11/2026', due: '24/03/2027', uploaded: '21/11/2026', status: 'vigente', cession: 'sin_ceder', doc: 'F2188.xml',
      parts: [{ owner: EMBA, amount: 90000, how: 'emisor', advanceId: '#A-0405' }] },
    { id: 'E 0912', payer: RETAIL, supplier: EMBA, amount: 55000, issued: '10/11/2026', due: '30/03/2027', uploaded: '12/11/2026', status: 'vigente', cession: 'sin_ceder', doc: 'E0912.xml',
      parts: [{ owner: EMBA, amount: 55000, how: 'emisor' }] },
  ];

  const advances: Advance[] = [
    adv({ id: '#A-0405', supplier: EMBA, payer: CONS, invoiceId: 'F 2188', amount: 90000, due: '24/03/2027', from: '03/12/2026', status: 'por_aprobar', requested: '03/12/2026 15:20', deadline: 'hoy antes de las 17:20' }),
    adv({ id: '#A-0398', supplier: FERRE, payer: CONS, invoiceId: 'F 2214', amount: 100000, due: '23/12/2026', from: '03/12/2026', status: 'por_aprobar', requested: '03/12/2026 16:10', deadline: 'hoy antes de las 18:10' }),
    adv({ id: '#A-0409', supplier: FERRE, payer: RETAIL, invoiceId: 'F 2290', amount: 1200000, due: '01/04/2027', from: '03/12/2026', status: 'por_aprobar', requested: '03/12/2026 11:00', deadline: 'mañana antes de las 11:00' }),
    adv({ id: '#A-0412', supplier: FERRE, payer: CONS, invoiceId: 'F 2231', amount: 150000, due: '02/04/2027', from: '24/11/2026', status: 'falta_cesion', requested: '24/11/2026 15:40', deadline: '', approvedAt: '24/11/2026 17:05' }),
    adv({ id: '#A-0380', supplier: FERRE, payer: RETAIL, invoiceId: 'R 0377', amount: 900000, due: '12/01/2027', from: '18/11/2026', status: 'pagada', requested: '18/11/2026 10:15', deadline: '', approvedAt: '18/11/2026 12:30', cessionAt: '19/11/2026', paidAt: '19/11/2026 11:20' }),
    adv({ id: '#A-0360', supplier: FERRE, payer: CONS, invoiceId: 'F 2195', amount: 80000, due: '26/11/2026', from: '20/10/2026', status: 'expirada', requested: '20/10/2026 15:40', deadline: '', expiredAt: '21/10/2026 15:40' }),
  ];

  const transfers: Transfer[] = [
    { id: 'T-030', date: '03/12/2026', invoiceId: 'F 2252', from: FERRE, to: EMBA, amount: 40000, ref: 'Pago OC 4471', status: 'pendiente_cesion' },
    { id: 'T-027', date: '21/11/2026', invoiceId: 'F 2260', from: FERRE, to: EMBA, amount: 30000, ref: 'Fletes noviembre', status: 'cedida' },
    { id: 'T-022', date: '14/11/2026', invoiceId: 'F 2195', from: FERRE, to: EMBA, amount: 25000, ref: '', status: 'cancelada', reason: 'Se canceló: el banco rechazó la cesión' },
    { id: 'T-018', date: '10/09/2026', invoiceId: 'F 2165', from: FERRE, to: EMBA, amount: 40000, ref: 'Cajas septiembre', status: 'cedida' },
    { id: 'T-015', date: '30/08/2026', invoiceId: 'F 2150', from: FERRE, to: EMBA, amount: 30000, ref: 'Fletes agosto', status: 'cedida' },
  ];

  const participants: Participant[] = [
    { name: CONS, rut: '96.812.330-1', role: 'Gran pagador', invitedBy: BANK, contact: 'Rodrigo Valdés', email: 'tesoreria@constructoraandina.cl', since: '01/11/2026', invitedAt: '28/10/2026', sent: '30/10/2026', status: 'aprobado' },
    { name: RETAIL, rut: '96.540.118-7', role: 'Gran pagador', invitedBy: BANK, contact: 'Paula Herrera', email: 'finanzas@retailaustral.cl', since: '15/11/2026', invitedAt: '10/11/2026', sent: '12/11/2026', status: 'aprobado' },
    { name: FERRE, rut: '76.401.552-8', role: 'Proveedor', invitedBy: `${short(CONS)} · ${short(RETAIL)}`, contact: 'Andrea Pizarro', email: 'pagos@ferreterialosandes.cl', since: '12/09/2026', invitedAt: '08/09/2026', sent: '10/09/2026', status: 'aprobado', commission: 0.21 },
    { name: EMBA, rut: '77.218.903-4', role: 'Proveedor', invitedBy: short(CONS), contact: 'Jorge Lagos', email: 'finanzas@embalajesdelsur.cl', since: '03/10/2026', invitedAt: '29/09/2026', sent: '01/10/2026', status: 'aprobado', commission: 0.21 },
    { name: ACEROS, rut: '76.552.310-K', role: 'Proveedor', invitedBy: short(RETAIL), contact: 'Luis Contreras', email: 'cobranzas@acerospacifico.cl', since: '20/11/2026', invitedAt: '15/11/2026', sent: '18/11/2026', status: 'aprobado', commission: 0.3 },
    { name: 'Transportes Cordillera SpA', rut: '76.993.110-2', role: 'Proveedor', invitedBy: short(CONS), contact: 'Marcela Ríos', email: 'admin@tcordillera.cl', since: '—', invitedAt: '28/11/2026', sent: '02/12/2026', status: 'por_aprobar', commission: 1, account: 'Banco Estado · Cta. cte. 00 291 4410 22' },
    { name: 'Maderas del Ñuble SpA', rut: '77.540.118-3', role: 'Proveedor', invitedBy: short(CONS), contact: 'Carolina Fuentes', email: 'cfuentes@maderasnuble.cl', since: '—', invitedAt: '01/12/2026', sent: '03/12/2026', status: 'por_aprobar', commission: 1, account: 'Banco de Chile · Cta. cte. 00 412 8873 05' },
    { name: 'Áridos y Hormigones Maipo S.A.', rut: '96.540.271-9', role: 'Proveedor', invitedBy: short(CONS), contact: 'Felipe Araya', email: 'contabilidad@aridosmaipo.cl', since: '—', invitedAt: '27/11/2026', sent: '—', status: 'invitado', expires: 'mañana' },
    { name: 'Servicios Eléctricos Biobío Ltda.', rut: '78.112.640-5', role: 'Proveedor', invitedBy: short(CONS), contact: 'Juan Pérez', email: 'jperez@electricosbiobio.cl', since: '—', invitedAt: '20/11/2026', sent: '—', status: 'vencida' },
  ];

  const connections: Connection[] = [
    { id: 'C-0', from: FERRE, to: EMBA, payers: short(CONS), date: '10/09/2026', ref: 'Transferencia de F 2165' },
  ];

  // En la POC 1 el banco arranca con un usuario general; los demás se los pide a JusToken
  const users: BankUser[] = [
    { name: 'Carolina Muñoz', email: 'c.munoz@banco.cl', profile: 'Usuario general · agente de liquidez', since: '01/11/2026', last: 'Hoy, 09:12' },
  ];

  const log: LogEntry[] = [
    { when: '24/11/2026 17:05', who: 'Carolina Muñoz', what: 'Aprobó la anticipación', ref: '#A-0412 · F 2231' },
    { when: '19/11/2026 11:20', who: 'Carolina Muñoz', what: 'Confirmó el pago de la anticipación', ref: '#A-0380 · R 0377' },
    { when: '19/11/2026 10:02', who: 'Carolina Muñoz', what: 'Verificó la cesión', ref: 'R 0377' },
    { when: '18/11/2026 12:30', who: 'Carolina Muñoz', what: 'Aprobó la anticipación', ref: '#A-0380 · R 0377' },
    { when: '20/11/2026 09:40', who: 'Carolina Muñoz', what: 'Aprobó el alta', ref: 'Aceros Pacífico SpA' },
    { when: '26/11/2026 10:15', who: 'Carolina Muñoz', what: 'Confirmó el reparto', ref: 'F 2120' },
  ].sort((a, b) => (key(b.when) > key(a.when) ? 1 : -1));

  const limits: Limit[] = [
    { payer: CONS, rut: '96.812.330-1', limit: 10000000, used: 5120000 },
    { payer: RETAIL, rut: '96.540.118-7', limit: 2000000, used: 1770000 },
  ];

  const conditions = {
    rate: 0.46,
    history: [
      { when: '01/11/2026, 10:20', who: 'Carolina Muñoz', before: '0,50 %', after: '0,46 %', part: 'Costo de fondo + spread' },
      { when: '15/10/2026, 16:05', who: 'Carolina Muñoz', before: '0,52 %', after: '0,50 %', part: 'Costo de fondo + spread' },
      { when: '03/09/2026, 09:40', who: 'Matías Rojas', before: '0,18 %', after: '0,21 %', part: 'Comisión · Ferretería' },
    ],
    // Rebate: queda el campo, pero Passa no lo calcula ni lo muestra
    rebate: { [CONS]: 0, [RETAIL]: 0 } as Record<string, number>,
    validity: 24,
    closeDays: 2,
    hours: '09:00 a 18:00',
    transferCost: 0,
  };

  return { invoices, advances, transfers, participants, connections, users, log, limits, conditions, pairs: { ...PAIR }, nextAdvance: 416, nextTransfer: 31, termsAccepted: {} as Record<string, boolean> };
}

export type Data = ReturnType<typeof initialData>;

// Helpers de dominio
export const isMine = (me: string) => (p: Part) => p.owner === me;
export function myParts(inv: Invoice, me: string) {
  return inv.parts.filter((p) => p.owner === me);
}
export function freeAmount(inv: Invoice, me: string, d: Data) {
  if (inv.status !== 'vigente') return 0;
  if (daysTo(inv.due) <= d.conditions.closeDays) return 0;
  return inv.parts.filter((p) => p.owner === me && !p.advanceId && !(p.transferId && p.how === 'transferencia' && p.owner === me && pendingTransfer(d, p.transferId))).reduce((s, p) => s + p.amount, 0);
}
export function pendingTransfer(d: Data, id?: string) {
  const t = id && d.transfers.find((x) => x.id === id);
  return !!t && (t.status === 'pendiente_cesion' || t.status === 'esperando_registro');
}
export const addLog = (x: Data, what: string, ref: string) => x.log.unshift({ when: TODAY + ' 16:40', who: 'Carolina Muñoz', what, ref });

export const pairCommission = (d: Data, payer: string, supplier: string) => d.pairs[`${payer}|${supplier}`] ?? 0;
export const limitOf = (d: Data, payer: string) => d.limits.find((l) => l.payer === payer);

// Cuenta corriente donde cada proveedor recibe sus pagos
export const ACCT: Record<string, { bank: string; last: string }> = {
  'Ferretería Los Andes SpA': { bank: 'Banco Estado', last: '···4821' },
  'Embalajes del Sur Ltda.': { bank: 'Banco Estado', last: '···7720' },
};
export const acctOf = (name: string) => ACCT[name] ?? { bank: 'Banco de Chile', last: '···0305' };
