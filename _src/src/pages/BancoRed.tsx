import { useState } from 'react';
import { CheckCircle2, MoreHorizontal, UserPlus, Pencil, CircleAlert, CalendarDays } from 'lucide-react';
import { useApp } from '../store';
import { type Data, TODAY, BANK, CONS, clp, pct, short, cost, pendingTransfer, addLog } from '../data';
import { PART, type Tone } from '../labels';
import { Badge, Tabs, Dialog, Alert, Stat, Empty, PageHead, Card, KV, SelBar, Upload, Field, mask, Toolbar, MultiSelect, NoResults, useTable, normText, NumField, Select, useConfirm, Tip, DemoFill } from '../ui';
import { plural } from './Proveedor';
import NotFound from './NotFound';

const PART_WHY: Record<string, string> = { aprobado: 'Ya está aprobada y opera.', rechazado: 'No la aprobaste: no puede operar.', invitado: 'Todavía no completó su registro.', vencida: 'La invitación expiró: reenvíala para que pueda registrarse.' };
// Solo quien invita un gran pagador forma un par con comisión propia
const byPayer = (invitedBy: string) => invitedBy.includes('Constructora') || invitedBy.includes('Retail');
const payerOf = (invitedBy: string) => (invitedBy.includes('Retail') && !invitedBy.includes('Constructora') ? 'Retail Austral S.A.' : CONS);

function approveParticipant(x: Data, name: string, commission: number) {
  const p = x.participants.find((q) => q.name === name)!;
  p.status = 'aprobado'; p.since = TODAY; p.commission = commission;
  addLog(x, 'Aprobó el registro', name);
  if (p.role === 'Proveedor' && byPayer(p.invitedBy)) x.pairs[`${payerOf(p.invitedBy)}|${name}`] = commission; else p.commission = undefined;
  // si tenía una transferencia esperando su registro, se ejecuta
  if (p.pendingTransfer) {
    const t = x.transfers.find((y) => y.id === p.pendingTransfer);
    if (t && t.status === 'esperando_registro') {
      const inv = x.invoices.find((i) => i.id === t.invoiceId)!;
      if (inv.cession === 'cedida') { t.status = 'cedida'; inv.parts.forEach((q) => { if (q.transferId === t.id) q.transferId = undefined; }); }
      else { t.status = 'pendiente_cesion'; inv.cession = 'en_curso'; }
      // conexión automática con quien le transfirió
      if (!x.connections.some((c) => (c.from === t.from && c.to === name) || (c.to === t.from && c.from === name))) x.connections.unshift({ id: 'C-' + (x.connections.length + 20), from: t.from, to: name, payers: short(inv.payer), date: TODAY, ref: `Transferencia de ${t.invoiceId}` });
    }
    p.pendingTransfer = undefined;
  }
}

// Rechazo sin motivo. Si venía por una transferencia, se cancela y la parte vuelve a quien transfirió.
function rejectParticipant(x: Data, name: string) {
  const p = x.participants.find((q) => q.name === name)!;
  p.status = 'rechazado';
  if (p.pendingTransfer) {
    const t = x.transfers.find((y) => y.id === p.pendingTransfer);
    if (t && t.status === 'esperando_registro') {
      t.status = 'cancelada'; t.reason = 'Se canceló: el banco no aprobó el registro de quien iba a recibir';
      const inv = x.invoices.find((i) => i.id === t.invoiceId)!;
      const part = inv.parts.find((q) => q.transferId === t.id);
      if (part) { part.owner = t.from; part.how = 'emisor'; part.transferId = undefined; part.from = undefined; }
    }
    p.pendingTransfer = undefined;
  }
  addLog(x, 'Rechazó el registro', name);
}

export function Participantes({ tab: initial }: { tab: string }) {
  const { d, go, update, toast } = useApp();
  const [tab, setTab] = useState(initial === 'conexiones' ? 'conexiones' : 'empresas');
  const [sel, setSel] = useState<string[]>([]);
  const [com, setCom] = useState(1);
  const [batch, setBatch] = useState(false);
  const [ask, confirmEl] = useConfirm();
  const [invite, setInvite] = useState(false);
  const [rol, setRol] = useState<string[]>([]);
  const pend = d.participants.filter((p) => p.status === 'por_aprobar');
  const inv = d.participants.filter((p) => p.status === 'invitado' || p.status === 'vencida');
  const conns = (n: string) => d.connections.filter((c) => c.from === n || c.to === n).length;
  const tp = useTable(d.participants, { text: (p) => [p.name, p.rut, p.invitedBy, p.email ?? '', p.contact ?? ''].join(' '), status: (p) => PART[p.status][0], statusOrder: ['Por aprobar', 'Invitación enviada', 'Invitación expirada', 'Aprobada', 'No aprobada'], initial: initial === 'aprobar' ? ['Por aprobar'] : undefined });
  const people = tp.filtered.filter((p) => !rol.length || rol.includes(p.role));
  const roles = ['Gran pagador', 'Proveedor'].map((r) => ({ v: r, l: r, n: d.participants.filter((p) => p.role === r).length }));
  const tc = useTable(d.connections, { text: (c) => [c.from, c.to, c.payers, c.ref].join(' '), noSort: true });
  const pendShown = people.filter((p) => p.status === 'por_aprobar');
  return (
    <>
      <PageHead title="Participantes" sub={tab === 'conexiones' ? 'Qué proveedores están conectados entre sí. La conexión se crea con la primera transferencia, sin tu aprobación.' : 'Quién está en la red, quién invitó a quién y la comisión de cada par gran pagador–proveedor.'} actions={tab === 'empresas' && <button className="btn primary" onClick={() => setInvite(true)}>Invitar gran pagador</button>} />
      <div className="mb-4"><Tabs value={tab} onChange={(t) => { setTab(t); setSel([]); }} items={[{ id: 'empresas', label: 'Empresas' }, { id: 'conexiones', label: 'Conexiones entre proveedores' }]} /></div>
      {tab === 'empresas' ? (<>
        <div className="stats three mb-6">
          <Stat label="Registros por aprobar" value={String(pend.length)} detail="Completaron sus datos" {...tp.only(['Por aprobar'])} />
          <Stat label="Invitaciones abiertas" value={String(inv.length)} detail="Todavía no se registraron" {...(inv.length ? tp.only(['Invitación enviada', 'Invitación expirada'].filter((x) => tp.options.some((o) => o.v === x))) : {})} />
          <Stat label="Aprobadas" value={String(d.participants.filter((p) => p.status === 'aprobado').length)} detail="Operan en la red" {...tp.only(['Aprobada'])} />
        </div>
        <Toolbar q={tp.q} setQ={tp.setQ} placeholder="Busca por empresa, RUT o quién la invitó" active={tp.active || rol.length > 0} onClear={() => { tp.clear(); setRol([]); }} count={plural(people.length, 'empresa', 'empresas')}>
          <MultiSelect label="Rol" options={roles} value={rol} onChange={setRol} />
          <MultiSelect label="Estado" options={tp.options} value={tp.st} onChange={(v) => { tp.setSt(v); setSel([]); }} />
        </Toolbar>
        {sel.length > 0 && (
          <SelBar actions={<><button className="link" onClick={() => setSel([])}>Quitar selección</button><button className="btn primary sm" onClick={() => setBatch(true)}>Aprobar {sel.length}</button></>}>
            <b>{sel.length} {sel.length === 1 ? 'seleccionada' : 'seleccionadas'}</b>
          </SelBar>
        )}
        <div className="tbl">
          <table>
            <thead><tr><th style={{ width: 44 }}>{pendShown.length > 0 && <input type="checkbox" className="check" aria-label="Seleccionar todos los registros por aprobar" checked={pendShown.every((p) => sel.includes(p.name))} onChange={(e) => setSel(e.target.checked ? pendShown.map((p) => p.name) : [])} />}</th><th>Empresa</th><th>Invitada por</th><th>Rol</th><th>Desde</th><th className="right" style={{ whiteSpace: 'nowrap' }}>Comisión del par</th><th>Estado</th><th /></tr></thead>
            <tbody>{people.map((p) => (
              <tr key={p.name} className={p.status === 'por_aprobar' ? 'click' : ''} onClick={() => p.status === 'por_aprobar' && go('alta:' + p.name)}>
                <td onClick={(e) => e.stopPropagation()}>{p.status === 'por_aprobar' ? <input type="checkbox" className="check" aria-label={'Seleccionar ' + p.name} checked={sel.includes(p.name)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, p.name] : s.filter((x) => x !== p.name)))} /> : <Tip text={PART_WHY[p.status] ?? 'No tiene nada para aprobar.'} />}</td>
                <td><div style={{ fontWeight: 500 }}>{p.name}</div><div className="sub">{p.rut}</div></td><td>{p.invitedBy}</td>
                <td>{p.role}{p.role === 'Proveedor' && conns(p.name) > 0 && <div className="sub">{conns(p.name)} {conns(p.name) === 1 ? 'conexión' : 'conexiones'}</div>}</td>
                <td className="mono">{p.since !== '—' ? p.since : p.sent !== '—' ? <span className="muted">Se registró el {p.sent}</span> : '—'}</td>
                <td className="right mono">{p.role !== 'Proveedor' ? '—' : !byPayer(p.invitedBy) ? <span className="muted" style={{ fontFamily: 'inherit' }}>Sin par propio</span> : p.status === 'aprobado' && p.commission !== undefined ? pct(p.commission) : <span className="muted" style={{ fontFamily: 'inherit' }}>Al aprobar</span>}</td>
                <td><Badge tone={PART[p.status][1]}>{PART[p.status][0]}</Badge>{p.status === 'invitado' && p.expires && <div className="sub">Expira {p.expires}</div>}</td>
                <td className="right">{(p.status === 'invitado' || p.status === 'vencida') && p.invitedBy === BANK && <button className="btn secondary sm" onClick={(e) => { e.stopPropagation(); update((x) => { const q = x.participants.find((r) => r.name === p.name)!; q.status = 'invitado'; q.expires = 'en 7 días'; }); toast('Reenviaste la invitación', p.email); }}>Reenviar invitación</button>}</td>
              </tr>
            ))}</tbody>
          </table>
          {!people.length && <NoResults onClear={() => { tp.clear(); setRol([]); }} />}
        </div>
      </>) : (<>
        <Toolbar q={tc.q} setQ={tc.setQ} placeholder="Busca por proveedor o gran pagador" active={tc.active} onClear={tc.clear} count={plural(tc.filtered.length, 'conexión', 'conexiones')} />
        <div className="tbl">
          {d.connections.length ? (<>
            <table>
              <thead><tr><th>Proveedor</th><th>Conectado con</th><th>Gran pagador</th><th>Desde</th><th>Cómo se creó</th></tr></thead>
              <tbody>{tc.filtered.map((c) => (
                <tr key={c.id}><td><div style={{ fontWeight: 500 }}>{c.from}</div><div className="sub">{d.participants.find((p) => p.name === c.from)?.rut}</div></td><td>{c.to}</td><td>{c.payers}</td><td className="mono">{c.date}</td><td>{c.ref}</td></tr>
              ))}</tbody>
            </table>
            {!tc.filtered.length && <NoResults onClear={tc.clear} />}
          </>) : <Empty icon={<CheckCircle2 size={18} />} title="Todavía no hay conexiones" text="Cuando un proveedor le transfiera a otro, quedan conectados y aparecen acá." />}
        </div>
      </>)}
      {invite && <InvitarGP onClose={() => setInvite(false)} />}
      {batch && (
        <Dialog wide title={`¿Aprobar ${plural(sel.length, 'registro', 'registros')}?`} desc="Cada proveedor queda conectado con el gran pagador que lo invitó. Eso es un par, y el banco cobra su comisión sobre cada anticipación de ese par." onClose={() => setBatch(false)}
          actions={<><button className="btn secondary" onClick={() => setBatch(false)}>Volver</button><button className="btn primary" onClick={() => { update((x) => sel.forEach((n) => approveParticipant(x, n, com))); toast(`Aprobaste ${plural(sel.length, 'registro', 'registros')}`, `Con comisión de ${pct(com)} por par. Ya pueden operar.`); setSel([]); setBatch(false); }}>Aprobar {sel.length}</button></>}>
          <div className="tbl"><table><thead><tr><th>Proveedor</th><th>Par con</th></tr></thead><tbody>{sel.map((n) => { const p = d.participants.find((q) => q.name === n)!; return <tr key={n}><td style={{ fontWeight: 500 }}>{n}<div className="sub">{p.rut}</div></td><td>{p.role !== 'Proveedor' ? <span className="muted">Es gran pagador: no tiene comisión</span> : byPayer(p.invitedBy) ? short(payerOf(p.invitedBy)) : <span className="muted">Lo invitó un proveedor: sin par propio</span>}</td></tr>; })}</tbody></table></div>
          <Field label="Comisión de cada par" hint={`La misma para todos los pares de esta aprobación. Con IVA: ${pct(com * 1.19)}. Si alguno necesita otra, apruébalo desde su detalle o edítala después en Condiciones.`}><NumField label="Comisión de cada par" value={com} onChange={setCom} step={0.01} min={0} max={5} decimals={2} suffix="%" /></Field>
          <div className="muted small">Queda en el historial con tu usuario.</div>
        </Dialog>
      )}
      {confirmEl}
    </>
  );
}

function InvitarGP({ onClose }: { onClose: () => void }) {
  const { d, update, toast } = useApp();
  const [f, setF] = useState({ name: '', rut: '', email: '', limit: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const n = Number(f.limit.replace(/\D/g, ''));
  const send = () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Escribe la razón social.';
    if (!/^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/.test(f.rut.trim())) e.rut = 'Revisa el RUT. Ejemplo: 96.731.440-2';
    else if (d.participants.some((p) => p.rut === f.rut.trim())) e.rut = 'Esta empresa ya está en Passa.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Revisa el e-mail.';
    if (!n) e.limit = 'Escribe el límite de crédito.';
    setErr(e);
    if (Object.keys(e).length) return;
    update((x) => { x.participants.push({ name: f.name.trim(), rut: f.rut.trim(), role: 'Gran pagador', invitedBy: BANK, contact: '—', email: f.email, since: '—', invitedAt: TODAY, sent: '—', status: 'invitado', expires: 'en 7 días' }); x.limits.push({ payer: f.name.trim(), rut: f.rut.trim(), limit: n, used: 0 }); });
    toast('Invitaste a ' + f.name.trim(), 'Su límite de crédito aplica desde que completa el registro.');
    onClose();
  };
  return (
    <Dialog title="Invitar gran pagador" desc="Le llega un e-mail para crear su cuenta. Su límite de crédito aplica desde que completa el registro." onClose={onClose}
      actions={<><button className="btn secondary" onClick={onClose}>Cancelar</button><button className="btn primary" onClick={send}>Enviar invitación</button></>}>
      <DemoFill onClick={() => { setF({ name: 'Constructora Pacífico S.A.', rut: '96.731.440-2', email: 'finanzas@cpacifico.cl', limit: '8000000' }); setErr({}); }} />
      <Field label="Razón social" error={err.name}><input className="input" placeholder="Constructora Pacífico S.A." value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="RUT" error={err.rut}><input className="input" placeholder="96.731.440-2" inputMode="text" value={f.rut} onChange={(e) => setF({ ...f, rut: mask.rut(e.target.value) })} /></Field>
      <Field label="E-mail del contacto" error={err.email}><input className="input" placeholder="finanzas@empresa.cl" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Límite de crédito" error={err.limit}><input className="input mono" placeholder="$8.000.000" inputMode="numeric" value={n ? clp(n) : ''} onChange={(e) => setF({ ...f, limit: mask.money(e.target.value) })} /></Field>
    </Dialog>
  );
}

export function RevisarAlta({ name }: { name: string }) {
  const { d, go, update, toast } = useApp();
  const p = d.participants.find((x) => x.name === name);
  const [com, setCom] = useState(p?.commission ?? 1);
  const [ask, confirmEl] = useConfirm();
  if (!p) return <NotFound />;
  const t = p.pendingTransfer && d.transfers.find((x) => x.id === p.pendingTransfer && pendingTransfer(d, x.id));
  return (
    <>
      <PageHead crumbs={[{ label: 'Participantes', go: () => go('participantes') }, { label: 'Por aprobar', go: () => go('participantes:aprobar') }]} title={<span className="row" style={{ gap: 12 }}>{p.name} <Badge tone={PART[p.status][1]}>{PART[p.status][0]}</Badge></span>}
        sub={`Invitada por ${p.invitedBy} el ${p.invitedAt} · se registró el ${p.sent}`}
        actions={p.status === 'por_aprobar' && <>
          <button className="btn secondary" onClick={() => ask({ title: `¿Rechazar a ${p.name}?`, cta: 'Rechazar', danger: true, text: `No va a poder operar. El rechazo va sin motivo y le avisamos por correo a ${p.name} y a quien la invitó.`, impact: t ? 'La transferencia que esperaba su registro se cancela y la parte vuelve a quien transfirió.' : 'No se puede deshacer.', onOk: () => { update((x) => rejectParticipant(x, name)); toast(`Rechazaste a ${p.name}`, t ? 'La transferencia que lo esperaba se canceló.' : 'Le avisamos por correo.'); go('participantes'); } })}>Rechazar</button>
          <button className="btn primary" onClick={() => ask({ title: `¿Aprobar a ${p.name}?`, cta: 'Aprobar', text: p.role !== 'Proveedor' ? 'Queda habilitado y su límite de crédito empieza a aplicar.' : byPayer(p.invitedBy) ? <>Queda habilitado para operar con {short(payerOf(p.invitedBy))}, con comisión de <b>{pct(com)}</b> por anticipación ({pct(com * 1.19)} con IVA).</> : 'Queda habilitado para operar. No tiene comisión de par propia: si anticipa lo que recibió, se usa la comisión del dueño original de la factura.', impact: t ? 'La transferencia que lo esperaba se ejecuta al aprobar.' : undefined, onOk: () => { update((x) => approveParticipant(x, name, com)); toast(`Aprobaste a ${p.name}`, t ? 'Ya puede operar. La transferencia que lo esperaba se ejecutó.' : 'Ya puede operar. Le avisamos por correo.'); go('participantes'); } })}>Aprobar</button>
        </>} />
      <div className="stack">
        {t && <Alert tone="info" title="Tiene una transferencia esperando">{t.from} le quiere transferir {clp(t.amount)} de {t.invoiceId}. Si apruebas, se ejecuta sola. Si rechazas, se cancela.</Alert>}
        <Alert title="El análisis de conocimiento del cliente se hace fuera de Passa">Apruebas o rechazas después de tu análisis de KYC y de prevención del lavado de dinero. En Passa no se suben documentos.</Alert>
        <div className="two">
          <Card title="Datos del registro">
            <KV k="RUT" v={p.rut} /><KV k="Razón social" v={p.name} />
            <KV k="Contacto" v={`${p.contact} · ${p.email}`} /><KV k="Cuenta de abono" v={p.account ?? '—'} />
            <div className="muted small" style={{ marginTop: 8 }}>A definir con BCI: qué datos pide el registro. Como mínimo, la cuenta de abono, el código y el nombre del banco.</div>
          </Card>
          {p.role === 'Proveedor' && !byPayer(p.invitedBy) && (
            <Card title="Sin comisión de par propia" sub="Lo invitó un proveedor. Si anticipa lo que recibió por transferencia, se usa la comisión del par del dueño original de la factura." />
          )}
          {p.role === 'Proveedor' && byPayer(p.invitedBy) && (
            <Card title={`Comisión del par con ${short(payerOf(p.invitedBy))}`} sub="Se descuenta de cada anticipación entre este proveedor y este gran pagador. Quien reciba por transferencia usa la comisión de este par.">
              <div className="row"><NumField label="Comisión del par" value={com} onChange={setCom} step={0.01} min={0} max={5} decimals={2} suffix={`% · con IVA ${pct(com * 1.19)}`} /></div>
            </Card>
          )}
        </div>
      </div>
      {confirmEl}
    </>
  );
}

export function Condiciones({ tab: initial }: { tab: string }) {
  const [tab, setTab] = useState(['tasa', 'limites', 'rebate', 'reglas'].includes(initial) ? initial : 'tasa');
  return (
    <>
      <PageHead title="Condiciones de la operación" sub="Las reglas con las que operan los participantes. Los cambios aplican a las operaciones nuevas." />
      <div className="mb-4"><Tabs pills value={tab} onChange={setTab} items={[{ id: 'tasa', label: 'Tasa' }, { id: 'limites', label: 'Límites' }, { id: 'rebate', label: 'Rebate' }, { id: 'reglas', label: 'Reglas de operación' }]} /></div>
      {tab === 'tasa' ? <Tasa /> : tab === 'limites' ? <Limites /> : tab === 'rebate' ? <Rebate /> : <Reglas />}
    </>
  );
}

function Tasa() {
  const { d, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const [rate, setRate] = useState(d.conditions.rate);
  const n = rate;
  const ex = cost(1000000, '01/03/2027', 0.21, n || 0, '30/11/2026');
  const pairs = Object.entries(d.pairs).map(([k, v]) => ({ key: k, k: k.split('|'), v }));
  const [pq, setPq] = useState('');
  const pairsShown = pairs.filter(({ k }) => !pq.trim() || normText(k.join(' ')).includes(normText(pq.trim())));
  const changed = n !== d.conditions.rate;
  const openAdv = d.advances.filter((a) => a.status === 'por_aprobar').length;
  const [ep, setEp] = useState<{ key: string; v: number } | null>(null);
  const log = (x: Data, before: string, after: string, part: string) => x.conditions.history.unshift({ when: `${TODAY}, 16:40`, who: 'Carolina Muñoz', before, after, part });
  const askRate = () => ask({
    title: '¿Guardar la tasa nueva?', cta: 'Guardar tasa',
    text: <>El costo de fondo más spread pasa de <b>{pct(d.conditions.rate)}</b> a <b>{pct(n)}</b> mensual, para todos los grandes pagadores y proveedores.</>,
    impact: `Aplica a las solicitudes nuevas desde que guardes. ${openAdv ? `Las ${openAdv} solicitudes que esperan tu decisión mantienen la tasa con la que se pidieron.` : 'No hay solicitudes esperando tu decisión.'}`,
    onOk: () => { update((x) => { log(x, pct(x.conditions.rate), pct(n), 'Costo de fondo + spread'); x.conditions.rate = n; }); toast('Guardaste la tasa', `${pct(n)} mensual. Aplica a las solicitudes nuevas.`); },
  });
  const ek = ep?.key.split('|') ?? [];
  const before = ep ? d.pairs[ep.key] : 0;
  return (
    <div className="stack">
      <div className="two wide-left">
        <Card title="Tasa">
          <div className="grid3">
            <Field label="Costo de fondo + spread" hint="Mensual, igual para toda la red. Se cobra por los días hasta el vencimiento."><NumField label="Costo de fondo más spread" value={rate} onChange={setRate} step={0.01} min={0.01} max={4.99} decimals={2} suffix="%" /></Field>
            <div className="field"><label>Comisión</label><div className="static">Una por par</div><span className="hint">La define el banco para cada par gran pagador y proveedor. <a className="link" href="#pares" onClick={(e) => { e.preventDefault(); document.getElementById('pares')?.scrollIntoView({ behavior: 'smooth' }); }}>Ver las comisiones</a></span></div>
            <div className="field"><label>IVA de la comisión</label><div className="static">19 %</div><span className="hint">Regla de Chile. No se edita.</span></div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn secondary" disabled={!changed} onClick={() => setRate(d.conditions.rate)}>Descartar</button>
            <button className="btn primary" disabled={!changed} onClick={askRate}>Guardar tasa</button>
          </div>
        </Card>
        <Card title="Ejemplo: $1.000.000 a 90 días" sub="Lo que ve el proveedor: una sola tasa, todo incluido.">
          <div className="big mono" style={{ margin: '4px 0 12px' }}>{pct(ex.monthly)} mensual</div>
          <KV k={`Interés · ${pct(n || 0)} × 90/30`} v={clp(ex.interest)} />
          <KV k="Comisión del par · 0,21%" v={clp(ex.commission)} />
          <KV k="IVA de la comisión · 19%" v={clp(ex.iva)} />
          <KV k="Costo total" v={clp(ex.total)} strong />
        </Card>
      </div>
      <div id="pares">
      <Card title="Comisión por par" sub="Un par es un gran pagador y un proveedor que invitó. El banco cobra esa comisión sobre cada anticipación del par. Se define al aprobar el alta; si otro gran pagador invita al mismo proveedor, ese par tiene la suya. Lo que un proveedor recibe por transferencia no paga comisión." pad={false}>
        <div style={{ padding: '0 16px' }}><Toolbar q={pq} setQ={setPq} placeholder="Busca por gran pagador o proveedor" active={!!pq.trim()} onClear={() => setPq('')} count={plural(pairsShown.length, 'par', 'pares')} /></div>
        <div className="tbl flat"><table><thead><tr><th>Gran pagador</th><th>Proveedor</th><th className="right">Comisión</th><th className="right">Con IVA</th><th /></tr></thead>
          <tbody>{pairsShown.map(({ key, k, v }) => <tr key={key}><td>{short(k[0])}</td><td style={{ fontWeight: 500 }}>{short(k[1])}</td><td className="right mono">{pct(v)}</td><td className="right mono">{pct(v * 1.19)}</td><td className="right"><button className="btn ghost sm" aria-label={`Editar la comisión de ${short(k[0])} y ${short(k[1])}`} onClick={() => setEp({ key, v })}>Editar</button></td></tr>)}</tbody></table>
          {!pairsShown.length && <NoResults onClear={() => setPq('')} />}</div>
      </Card>
      </div>
      <Card title="Historial de cambios" pad={false}>
        <div className="tbl flat"><table><thead><tr><th>Fecha · usuario</th><th>Qué cambió</th><th>Antes</th><th>Ahora</th></tr></thead>
          <tbody>{d.conditions.history.map((h, i) => <tr key={i}><td>{h.when}<div className="sub">{h.who}</div></td><td>{h.part}</td><td className="mono">{h.before}</td><td className="mono">{h.after}</td></tr>)}</tbody></table></div>
      </Card>
      {ep && (
        <Dialog title={`Comisión de ${short(ek[0])} y ${short(ek[1])}`} desc="Sobre el monto de cada anticipación del par. El IVA (19 %) se suma solo." onClose={() => setEp(null)}
          actions={<><button className="btn secondary" onClick={() => setEp(null)}>Cancelar</button><button className="btn primary" disabled={ep.v === before} onClick={() => { update((x) => { log(x, pct(before), pct(ep.v), `Comisión de ${short(ek[0])} · ${short(ek[1])}`); x.pairs[ep.key] = ep.v; }); toast('Guardaste la comisión', `${short(ek[0])} · ${short(ek[1])}: ${pct(ep.v)}`); setEp(null); }}>Guardar comisión</button></>}>
          <Field label="Comisión" hint={`Con IVA: ${pct(ep.v * 1.19)}. Entre 0 % y 5 %. Con 0 % el banco no le cobra comisión a este par.`}><NumField label="Comisión del par" value={ep.v} onChange={(v) => setEp({ ...ep, v })} step={0.01} min={0} max={5} decimals={2} suffix="%" /></Field>
          <div className="alert warn" style={{ alignItems: 'flex-start' }}><CircleAlert size={16} style={{ marginTop: 2, flexShrink: 0 }} /><div>{ep.v === before ? 'Todavía no cambiaste nada.' : `Pasa de ${pct(before)} a ${pct(ep.v)}. Aplica a las anticipaciones que se soliciten desde que guardes; las aprobadas no cambian.`}</div></div>
          <div className="muted small">Queda en el historial con tu usuario.</div>
        </Dialog>
      )}
      {confirmEl}
    </div>
  );
}

function Limites() {
  const { d, update, toast } = useApp();
  const [edit, setEdit] = useState<string | null>(null);
  const [val, setVal] = useState('');
  const l = d.limits.find((x) => x.payer === edit);
  const tot = d.limits.reduce((s, x) => s + x.limit, 0), used = d.limits.reduce((s, x) => s + x.used, 0);
  const n = Number(val.replace(/\D/g, ''));
  const tl = useTable(d.limits, { text: (x) => x.payer + ' ' + x.rut, status: (x) => (x.used / x.limit > 0.9 ? 'Más del 90 %' : x.used / x.limit > 0.5 ? 'Entre 50 y 90 %' : 'Menos del 50 %'), statusOrder: ['Más del 90 %', 'Entre 50 y 90 %', 'Menos del 50 %'] });
  const changed = l && n !== l.limit;
  const ch: string[] = [];
  if (l && n !== l.limit) ch.push(`el límite de ${clp(l.limit)} a ${clp(n)}`);
  return (
    <div className="stack">
      <Alert tone="info" title="El límite es de cada gran pagador, en pesos, y no vence">Lo ocupa cada anticipación aprobada, por el valor nominal, y lo devuelve el rechazo o el pago de la factura. Cargar facturas no lo usa.</Alert>
      <div className="stats three">
        <Stat label="Asignado a grandes pagadores" value={clp(tot)} detail={plural(d.limits.length, 'gran pagador', 'grandes pagadores')} />
        <Stat label="Crédito usado" value={clp(used)} detail={`${Math.round((used / tot) * 100)} % de lo asignado`} />
        <Stat label="Disponible" value={clp(tot - used)} detail="Para aprobar anticipaciones nuevas" />
      </div>
      <div>
      <Toolbar q={tl.q} setQ={tl.setQ} placeholder="Busca por gran pagador o RUT" active={tl.active} onClear={tl.clear} count={plural(tl.filtered.length, 'gran pagador', 'grandes pagadores')}><MultiSelect label="Uso" options={tl.options} value={tl.st} onChange={tl.setSt} /></Toolbar>
      <div className="tbl">
        <table><thead><tr><th>Gran pagador</th><th className="right">Límite</th><th>Usado</th><th className="right">Disponible</th><th /></tr></thead>
          <tbody>{tl.filtered.map((x) => (
            <tr key={x.payer}><td><div style={{ fontWeight: 500 }}>{x.payer}</div><div className="sub">{x.rut}</div></td><td className="right mono">{clp(x.limit)}</td>
              <td style={{ minWidth: 200 }}><div className={'progress' + (x.used / x.limit > 0.9 ? ' warn' : '')}><div style={{ width: Math.min(100, (x.used / x.limit) * 100) + '%' }} /></div><div className="sub">{clp(x.used)} · {Math.round((x.used / x.limit) * 100)} %</div></td>
              <td className="right mono">{clp(x.limit - x.used)}</td>
              <td className="right"><button className="btn ghost sm" aria-label={'Editar el límite de ' + x.payer} onClick={() => { setEdit(x.payer); setVal(String(x.limit)); }}>Editar</button></td></tr>
          ))}</tbody>
        </table>
        {!tl.filtered.length && <NoResults onClear={tl.clear} />}
      </div>
      </div>
      {edit && l && (
        <Dialog title={`Límite de crédito de ${l.payer}`} desc={`Hoy usa ${clp(l.used)} en anticipaciones aprobadas.`} onClose={() => setEdit(null)}
          actions={<><button className="btn secondary" onClick={() => setEdit(null)}>Cancelar</button><button className="btn primary" disabled={n < l.used || !changed} onClick={() => { update((x) => { const q = x.limits.find((y) => y.payer === edit)!; x.conditions.history.unshift({ when: `${TODAY}, 16:40`, who: 'Carolina Muñoz', before: clp(q.limit), after: clp(n), part: `Límite de ${short(q.payer)}` }); q.limit = n; }); toast('Guardaste el límite', `${short(l.payer)}: ${clp(n)}`); setEdit(null); }}>Guardar límite</button></>}>
          <Field label="Límite" error={n < l.used ? `No puede ser menor a lo usado: ${clp(l.used)}.` : undefined} hint="En pesos, sin decimales."><input className="input mono" inputMode="numeric" value={clp(n)} onChange={(e) => setVal(mask.money(e.target.value))} /></Field>
          <div className="alert warn" style={{ alignItems: 'flex-start' }}><CircleAlert size={16} style={{ marginTop: 2, flexShrink: 0 }} /><div>{ch.length ? `Cambias ${ch.join(' y ')}. Las anticipaciones ya aprobadas no cambian.` : 'Todavía no cambiaste nada.'}</div></div>
          <div className="muted small">Queda en el historial con tu usuario.</div>
        </Dialog>
      )}
    </div>
  );
}

function Rebate() {
  const { d, update, toast } = useApp();
  const [er, setEr] = useState<{ payer: string; v: number } | null>(null);
  const before = er ? d.conditions.rebate[er.payer] ?? 0 : 0;
  return (
    <Card title="Rebate por gran pagador" sub="El rebate no entra en la POC 1: queda el campo por si quieres hacer una prueba, pero Passa no lo calcula ni lo muestra. Si hay rebate, se lo pagas al gran pagador fuera de Passa.">
      <div className="tbl"><table><thead><tr><th>Gran pagador</th><th className="right">Rebate</th><th /></tr></thead>
        <tbody>{d.limits.map((l) => { const r = d.conditions.rebate[l.payer] ?? 0; return <tr key={l.payer}><td style={{ fontWeight: 500 }}>{l.payer}</td><td className="right mono">{r ? `${r} %` : <span className="muted">Sin rebate</span>}</td><td className="right"><button className="btn ghost sm" aria-label={'Editar el rebate de ' + l.payer} onClick={() => setEr({ payer: l.payer, v: r })}>Editar</button></td></tr>; })}</tbody></table></div>
      {er && (
        <Dialog title={`Rebate de ${er.payer}`} desc="Solo queda registrado: Passa no lo calcula ni lo muestra." onClose={() => setEr(null)}
          actions={<><button className="btn secondary" onClick={() => setEr(null)}>Cancelar</button><button className="btn primary" disabled={er.v === before} onClick={() => { update((x) => { x.conditions.history.unshift({ when: `${TODAY}, 16:40`, who: 'Carolina Muñoz', before: before + ' %', after: er.v + ' %', part: `Rebate de ${short(er.payer)}` }); x.conditions.rebate[er.payer] = er.v; }); toast('Guardaste el rebate', `${short(er.payer)}: ${er.v} %`); setEr(null); }}>Guardar rebate</button></>}>
          <Field label="Rebate" hint="Entre 0 % y 100 %."><NumField label="Rebate" value={er.v} onChange={(v) => setEr({ ...er, v })} step={1} min={0} max={100} suffix="%" /></Field>
        </Dialog>
      )}
    </Card>
  );
}

const HOURS = Array.from({ length: 15 }, (_, i) => { const h = String(i + 7).padStart(2, '0') + ':00'; return { v: h, l: h }; });
function Reglas() {
  const { d, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const c = d.conditions;
  const [from0, to0] = c.hours.split(' a ');
  const [f, setF] = useState({ validity: c.validity, close: c.closeDays, from: from0, to: to0 });
  const badHours = f.from >= f.to;
  const ch: string[] = [];
  if (f.validity !== c.validity) ch.push(`la validez de ${c.validity} a ${f.validity} horas hábiles`);
  if (f.close !== c.closeDays) ch.push(`el cierre de ${c.closeDays} a ${f.close} días hábiles antes del vencimiento`);
  if (`${f.from} a ${f.to}` !== c.hours) ch.push(`el horario de ${c.hours} a ${f.from} a ${f.to}`);
  const reset = () => setF({ validity: c.validity, close: c.closeDays, from: from0, to: to0 });
  return (
    <Card title="Reglas de la operación" sub="Valen para todos los grandes pagadores y proveedores.">
      <div className="grid2">
        <Field label="Validez de la solicitud" hint="Por defecto, 24 horas hábiles. Es el tiempo que tienes para decidir; pasado ese plazo la solicitud queda Expirada."><NumField label="Validez de la solicitud" value={f.validity} onChange={(v) => setF({ ...f, validity: v })} step={1} min={24} max={72} suffix="horas hábiles" /></Field>
        <Field label="Cierre para operar" hint='Cuántos días hábiles antes del vencimiento una factura deja de poder anticiparse o transferirse. Si no se operó, queda "No operada en Passa".'><NumField label="Cierre para operar" value={f.close} onChange={(v) => setF({ ...f, close: v })} step={1} min={0} max={60} suffix="días hábiles antes del vencimiento" /></Field>
        <Field label="Horario de operación" hint="Hora de Santiago. Fuera de horario se puede solicitar, pero el plazo corre desde la apertura." error={badHours ? 'La hora de cierre tiene que ser después de la de apertura.' : undefined}><div className="row"><Select label="Abre" value={f.from} onChange={(v) => setF({ ...f, from: v })} options={HOURS} width={110} /><span className="muted">a</span><Select label="Cierra" value={f.to} onChange={(v) => setF({ ...f, to: v })} options={HOURS} width={110} /></div></Field>
        <div className="field"><label>Conexión entre proveedores</label><div className="static">Sin aprobación del banco</div><span className="hint">Se crea con la primera transferencia entre dos proveedores.</span></div>
        <div className="field"><label>Moneda</label><div className="static">Peso chileno (CLP), sin decimales</div><span className="hint">Se define al crear la operación y no cambia.</span></div>
        <div className="field"><label>Costo de transferencia</label><div className="static">Sin comisión</div><span className="hint">Las transferencias entre proveedores no tienen comisión.</span></div>
      </div>
      <div className="footnote"><CalendarDays size={14} aria-hidden />Los días hábiles se cuentan con los feriados de Chile, que se cargan solos por API.</div>
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
        <button className="btn secondary" disabled={!ch.length} onClick={reset}>Descartar</button>
        <button className="btn primary" disabled={!ch.length || badHours} onClick={() => ask({ title: '¿Guardar las reglas nuevas?', cta: 'Guardar reglas', text: <>Cambias {ch.join(', ').replace(/, ([^,]*)$/, ' y $1')}.</>, impact: 'Aplica a todos los grandes pagadores y proveedores, en las solicitudes que lleguen desde que guardes. Las que ya están abiertas siguen con las reglas de antes.', onOk: () => { update((x) => { x.conditions.history.unshift({ when: `${TODAY}, 16:40`, who: 'Carolina Muñoz', before: '—', after: '—', part: 'Reglas: ' + ch.join('; ') }); x.conditions.validity = f.validity; x.conditions.closeDays = f.close; x.conditions.hours = `${f.from} a ${f.to}`; }); toast('Guardaste las reglas', 'Aplican a las solicitudes nuevas.'); } })}>Guardar reglas</button>
      </div>
      {confirmEl}
    </Card>
  );
}

const AREAS: [string, string][] = [
  ['Tesorería', '1 jefa de tesorería y 2 operadores'],
  ['Cobranzas', '1 supervisor y 2 operadores'],
  ['Operaciones', '1 jefe, 3 operadores y 3 administradores generales'],
  ['Comercial', '5 usuarios con acceso solo de lectura a toda la plataforma'],
];

export function Usuarios() {
  const { d } = useApp();
  return (
    <>
      <PageHead title="Usuarios" sub="Quién del banco usa Passa." />
      <div className="stack">
        <Alert title="Los usuarios los crea JusToken">En la POC 1 arrancas con un usuario general con perfil de agente de liquidez, que accede a todas las pantallas y acciones del banco. Si necesitas más usuarios, pídeselos a JusToken e indica qué permisos tiene que tener cada uno. Les llega un correo para ingresar.</Alert>
        <div className="tbl">
          <table>
            <thead><tr><th>Nombre</th><th>Perfil</th><th>Desde</th><th>Último ingreso</th><th>Estado</th></tr></thead>
            <tbody>{d.users.map((u) => <tr key={u.email}><td><div style={{ fontWeight: 500 }}>{u.name}</div><div className="sub">{u.email}</div></td><td>{u.profile}</td><td className="mono">{u.since}</td><td>{u.last}</td><td><Badge tone="ok">Activo</Badge></td></tr>)}</tbody>
          </table>
        </div>
        <Card title="Roles que informó BCI" sub="Los permisos de cada rol los indica BCI a medida que pide los usuarios." pad={false}>
          <table><thead><tr><th>Área</th><th>Usuarios</th></tr></thead><tbody>{AREAS.map(([a, u]) => <tr key={a}><td style={{ fontWeight: 500 }}>{a}</td><td>{u}</td></tr>)}</tbody></table>
        </Card>
      </div>
    </>
  );
}
