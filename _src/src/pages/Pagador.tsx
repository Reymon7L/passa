import { useState } from 'react';
import { FileText, Users, CheckCircle2, Circle } from 'lucide-react';
import { useApp } from '../store';
import { type Invoice, CONS, TODAY, clp, rel, daysTo, short, limitOf, pendingTransfer } from '../data';
import { PART, type Tone } from '../labels';
import { Badge, Alert, Stat, Empty, PageHead, Card, KV, Field, mask, Toolbar, MultiSelect, NoResults, useTable, SortTh, DemoFill } from '../ui';
import NotFound from './NotFound';
import Ayuda from './Ayuda';
import { splitPage, plural } from './Proveedor';

const ME = CONS;

export default function Pagador() {
  const { page } = useApp();
  const [name, arg] = splitPage(page);
  return (
    <main className="main center">
      {name === 'inicio' ? <Inicio /> :
        name === 'facturas' ? <Facturas /> :
        name === 'factura' ? <Detalle id={arg} /> :
        name === 'proveedores' ? <Proveedores /> :
        name === 'invitar' ? <Invitar /> : name === 'ayuda' ? <Ayuda /> : <NotFound />}
    </main>
  );
}

function gpStatus(i: Invoice): { label: string; tone: Tone; sub?: string } {
  const owners = new Set(i.parts.map((p) => p.owner)).size;
  switch (i.status) {
    case 'no_operada': return { label: 'No operada en Passa', tone: 'neutral', sub: 'Se la pagas directo al proveedor' };
    case 'atrasada': return { label: 'Atrasada', tone: 'err', sub: 'El banco no registró el pago' };
    case 'reparto': return { label: 'Pagada', tone: 'ok', sub: 'El banco reparte a cada dueño' };
    case 'liquidada': return { label: 'Liquidada', tone: 'ok' };
    default:
      if (i.cession === 'sin_ceder') return { label: 'Vigente', tone: 'ok', sub: 'Se la pagas al proveedor' };
      if (i.cession === 'en_curso') return { label: 'Cesión en curso', tone: 'info', sub: 'El banco la está verificando' };
      return { label: 'Cedida', tone: 'info', sub: i.parts.some((p) => p.owner === 'Banco') ? `Anticipada · ${owners} ${owners === 1 ? 'dueño' : 'dueños'}` : `${owners} ${owners === 1 ? 'dueño' : 'dueños'}` };
  }
}
const paysAt = (i: Invoice) => (i.status === 'no_operada' || i.cession !== 'cedida' ? short(i.supplier) : 'Al banco');

function Inicio() {
  const { d, go } = useApp();
  const inv = d.invoices.filter((i) => i.payer === ME);
  const sup = d.participants.filter((p) => p.role === 'Proveedor' && p.invitedBy.includes('Constructora'));
  const lim = limitOf(d, ME)!;
  const late = inv.filter((i) => i.status === 'atrasada');
  const week = inv.filter((i) => i.status === 'vigente' && daysTo(i.due) >= 0 && daysTo(i.due) <= 7);
  const next = inv.filter((i) => i.status === 'vigente').sort((a, b) => daysTo(a.due) - daysTo(b.due))[0];
  const upcoming = inv.filter((i) => ['atrasada', 'vigente'].includes(i.status)).sort((a, b) => daysTo(a.due) - daysTo(b.due)).slice(0, 5);
  const timesTransferred = (i: Invoice) => d.transfers.filter((t) => t.invoiceId === i.id && t.status === 'cedida').length;
  const active = inv.filter((i) => i.status === 'vigente');
  const t0 = active.filter((i) => timesTransferred(i) === 0), t1 = active.filter((i) => timesTransferred(i) === 1), t2 = active.filter((i) => timesTransferred(i) >= 2);
  const s = (xs: Invoice[]) => clp(xs.reduce((a, b) => a + b.amount, 0));
  const noInvoices = !inv.length;
  if (noInvoices) return <PrimerIngreso />;
  return (
    <>
      <PageHead title="Inicio" sub={ME} actions={<button className="btn primary" onClick={() => go('invitar')}>Invitar proveedor</button>} />
      <div className="stats mb-6">
        <Stat label="Pagos atrasados" value={s(late)} detail={`${late.length} ${late.length === 1 ? 'factura' : 'facturas'}`} />
        <Stat label="Vencen en los próximos 7 días" value={s(week)} detail={next ? `La próxima: ${next.id} · ${next.due}` : 'Sin vencimientos'} />
        <Stat label="Crédito usado" value={clp(lim.used)} detail={`${Math.round((lim.used / lim.limit) * 100)} % de tu límite de ${clp(lim.limit)}`} />
        <Stat label="Crédito disponible" value={clp(lim.limit - lim.used)} detail="Para anticipaciones de tus proveedores" />
      </div>
      <div className="two wide-left">
        <Card title="Próximos pagos">
          <div className="tbl">
            <table>
              <thead><tr><th>Factura</th><th>Proveedor</th><th className="right">Monto</th><th>Vence</th><th>Pagas a</th></tr></thead>
              <tbody>{upcoming.map((i) => (
                <tr key={i.id} className="click" onClick={() => go('factura:' + i.id)}><td>{i.id}</td><td>{i.supplier}</td><td className="right mono">{clp(i.amount)}</td><td className="mono">{i.due}{i.status === 'atrasada' && <div><Badge tone="err">Atrasada</Badge></div>}</td><td>{paysAt(i)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
        <div className="stack">
          <Card title="Proveedores">
            <KV k="Aprobados" v={sup.filter((p) => p.status === 'aprobado').length} />
            <KV k="En revisión del banco" v={sup.filter((p) => p.status === 'por_aprobar').length} />
            <KV k="Invitaciones abiertas" v={sup.filter((p) => p.status === 'invitado').length} />
            <button className="btn secondary block" style={{ marginTop: 12 }} onClick={() => go('proveedores')}>Ver proveedores</button>
          </Card>
          <Card title="Tu cartera por transferencias">
            <KV k={`Sin transferir · ${t0.length} facturas`} v={s(t0)} />
            <KV k={`Transferidas 1 vez · ${t1.length} facturas`} v={s(t1)} />
            <KV k="Transferidas 2 o más veces" v={s(t2)} />
          </Card>
        </div>
      </div>
    </>
  );
}

function PrimerIngreso() {
  const { d, go } = useApp();
  const sup = d.participants.filter((p) => p.role === 'Proveedor' && p.invitedBy.includes('Constructora'));
  const steps: { t: string; s: string; done: boolean; cta?: [string, string]; note?: string }[] = [
    { t: 'Crea tu cuenta', s: 'Listo. Ya puedes invitar a tus proveedores.', done: true },
    { t: 'Invita a tus proveedores', s: 'Les llega un correo para registrarse. El banco aprueba cada registro.', done: sup.length > 0, cta: ['Invitar proveedores', 'invitar'] },
    { t: 'El banco aprueba sus registros', s: 'Te avisamos por correo cuando los apruebe.', done: sup.some((p) => p.status === 'aprobado'), note: 'Lo hace el banco' },
    { t: 'El banco carga tus facturas', s: 'Las que ya aceptaste. Tus proveedores las ven apenas el banco las carga.', done: false, note: 'Lo hace el banco' },
  ];
  const done = steps.filter((x) => x.done).length;
  return (
    <>
      <PageHead title="Te damos la bienvenida a Passa" sub={`${ME} · Te faltan ${steps.length - done} pasos para empezar a operar.`} />
      <div className="two">
        <Card title="Para empezar" sub={`${done} de ${steps.length} listos`}>
          <div className="progress mb-4"><div style={{ width: (done / steps.length) * 100 + '%' }} /></div>
          {steps.map((x) => (
            <div key={x.t} className="between" style={{ padding: '10px 0', borderTop: '1px solid var(--border)', alignItems: 'flex-start' }}>
              <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>{x.done ? <CheckCircle2 size={20} color="var(--success)" /> : <Circle size={20} color="#a3a3a3" />}<div><div style={{ fontWeight: 500 }}>{x.t}</div><div className="muted small">{x.s}</div></div></div>
              {!x.done && x.cta && <button className="btn secondary sm" onClick={() => go(x.cta![1])}>{x.cta[0]}</button>}
              {!x.done && x.note && <span className="muted small">{x.note}</span>}
            </div>
          ))}
        </Card>
        <div className="card"><Empty icon={<FileText size={18} />} title="Tu cartera está vacía" text="Cuando el banco cargue tus facturas, aquí vas a ver cuánto tienes por pagar, a quién y cuándo vence." /></div>
      </div>
    </>
  );
}

function Facturas() {
  const { d, go } = useApp();
  const ORD = ['atrasada', 'no_operada', 'reparto', 'vigente', 'liquidada'];
  const inv = d.invoices.filter((i) => i.payer === ME).sort((a, b) => ORD.indexOf(a.status) - ORD.indexOf(b.status));
  const sum = (xs: Invoice[]) => clp(xs.reduce((a, b) => a + b.amount, 0));
  const week = inv.filter((i) => i.status === 'vigente' && daysTo(i.due) <= 7);
  const next = inv.filter((i) => i.status === 'vigente').sort((a, b) => daysTo(a.due) - daysTo(b.due))[0];
  const late = inv.filter((i) => i.status === 'atrasada');
  const multi = inv.filter((i) => i.status === 'vigente' && new Set(i.parts.map((p) => p.owner)).size > 1);
  const [sort, setSort] = useState<'asc' | 'desc' | null>(null);
  const t = useTable(inv, { text: (i) => [i.id, i.supplier, String(i.amount), i.due].join(' '), extra: { semana: (i) => i.status === 'vigente' && daysTo(i.due) <= 7 }, status: (i) => gpStatus(i).label, statusOrder: ['Atrasada', 'Vigente', 'Cesión en curso', 'Cedida', 'Pagada', 'No operada en Passa', 'Liquidada'] });
  const dueKey = (x: string) => x.split('/').reverse().join('');
  const rows = sort ? [...t.filtered].sort((a, b) => (dueKey(a.due) < dueKey(b.due) ? -1 : 1) * (sort === 'asc' ? 1 : -1)) : t.filtered;
  return (
    <>
      <PageHead title="Facturas" sub="Tus cuentas por cobrar en Passa: las que el banco cargó a nombre de tus proveedores. Sigues la operación; los pagos los registra el banco." />
      <div className="stack">
        <Alert title="A quién pagas cada factura">Las facturas cedidas se las pagas completas al banco, aunque tengan varios dueños. Las que nadie anticipó ni transfirió se las pagas directo al proveedor.</Alert>
        <div className="stats three">
          <Stat label="Vencidas sin pagar" value={sum(late)} detail={`${late.length} ${late.length === 1 ? 'factura' : 'facturas'}${late[0] ? ' · ' + late[0].id : ''}`} {...(late.length ? t.only(['Atrasada']) : {})} />
          <Stat label="Vencen en los próximos 7 días" value={sum(week)} detail={next ? `La próxima: ${next.id} · ${next.due}` : '—'} {...(week.length ? t.onlyIf('semana') : {})} />
          <Stat label="Con varios dueños" value={sum(multi)} detail={`${multi.length} ${multi.length === 1 ? 'factura' : 'facturas'} transferidas o anticipadas en parte`} />
        </div>
        <div>
        <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por factura o proveedor" active={t.active} onClear={t.clear} count={plural(rows.length, 'factura', 'facturas')}>
          <MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} />
        </Toolbar>
        <div className="tbl">
          <table>
            <thead><tr><th>Factura</th><th>Proveedor</th><th className="right">Monto</th><SortTh label="Vence" dir={sort} onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')} /><th>Pagas a</th><th>Estado</th></tr></thead>
            <tbody>
              {rows.map((i) => {
                const s = gpStatus(i);
                return (
                  <tr key={i.id} className="click" onClick={() => go('factura:' + i.id)}>
                    <td style={{ fontWeight: 500 }}>{i.id}</td><td>{short(i.supplier)}</td><td className="right mono">{clp(i.amount)}</td>
                    <td className="mono">{i.due}<div className="sub">{i.status === 'atrasada' ? `venció el ${i.due.slice(0, 5)}` : rel(i.due)}</div></td>
                    <td>{paysAt(i)}</td>
                    <td><Badge tone={s.tone}>{s.label}</Badge>{s.sub && <div className="sub">{s.sub}</div>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <NoResults onClear={t.clear} />}
        </div>
        </div>
      </div>
    </>
  );
}

function Detalle({ id }: { id: string }) {
  const { d, go, toast } = useApp();
  const i = d.invoices.find((x) => x.id === id && x.payer === ME);
  if (!i) return <NotFound />;
  const s = gpStatus(i);
  // Una parte transferida recién es de quien la recibe cuando el banco registra la cesión
  const owners = i.parts.map((p) => (pendingTransfer(d, p.transferId) ? { ...p, owner: i.supplier, how: 'emisor' as const } : p)).reduce<Record<string, { amount: number; how: string }>>((acc, p) => {
    const k = p.owner === 'Banco' ? 'Banco de la operación' : p.owner;
    acc[k] = { amount: (acc[k]?.amount ?? 0) + p.amount, how: p.owner === 'Banco' ? `Anticipación${p.advanceId ? ' ' + p.advanceId : ''}` : p.how === 'emisor' ? 'Emisor' : `Transferencia del ${p.date}` };
    return acc;
  }, {});
  const moves = [
    [i.uploaded, 'Cargada por el banco', clp(i.amount)],
    ...d.transfers.filter((t) => t.invoiceId === i.id && t.status === 'cedida').map((t) => [t.date, `Transferencia a ${short(t.to)}`, clp(t.amount)]),
    ...(i.cededAt ? [[i.cededAt, 'Cedida al banco', clp(i.amount)]] : []),
    ...(i.paidAt ? [[i.paidAt, 'El banco registró tu pago', clp(i.amount)]] : []),
  ];
  const ceded = i.cession === 'cedida' && i.status !== 'no_operada';
  const viaTransfer = d.transfers.some((t) => t.invoiceId === i.id && t.status === 'cedida');
  const paid = ['reparto', 'liquidada'].includes(i.status);
  const track: [string, string, string][] = [
    ['Cargada por el banco', i.uploaded, ''],
    ...(i.status === 'no_operada' ? [] : [[i.cession === 'cedida' ? 'Cedida al banco' : 'Cesión', i.cededAt ? `${i.cededAt}${viaTransfer ? ' · por una transferencia' : ''}` : i.cession === 'en_curso' ? 'El banco la está verificando' : 'Si el proveedor la anticipa o transfiere', i.cededAt ? '' : i.cession === 'en_curso' ? 'current' : 'pending'] as [string, string, string]]),
    [paid ? 'El banco registró tu pago' : 'Pago al vencimiento', i.paidAt ?? i.due, paid ? '' : i.status === 'atrasada' ? 'error' : 'pending'],
    ['Liquidada', i.liquidatedAt ?? 'Cuando el banco reparte a cada dueño', i.liquidatedAt ? '' : 'pending'],
  ];
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: i.id }]} title={<span className="row" style={{ gap: 12 }}>Factura {i.id} <Badge tone={s.tone}>{s.label}</Badge></span>} sub={`${i.supplier} · ${daysTo(i.due) < 0 ? 'venció' : 'vence'} el ${i.due}`}
  />
      <div className="stack">
        {i.status === 'atrasada' && <Alert tone="err" title="Esta factura venció y el banco no registró el pago">Queda marcada como atrasada, sin multas ni otras reglas. Cuando el banco registre el pago, le paga a cada dueño.</Alert>}
        <div className="two split">
        <div className="stack">
        {(
          <div className="two">
            <Card title="A quién pagar" sub={ceded ? `Esta factura tiene ${Object.keys(owners).length} ${Object.keys(owners).length === 1 ? 'dueño' : 'dueños'}. El banco recibe el pago completo y le paga a cada uno su parte.` : i.cession === 'en_curso' ? 'El banco está verificando la cesión. Hasta que te avisemos por correo, se la pagas al proveedor.' : 'Nadie la anticipó ni la transfirió: se la pagas directo al proveedor.'}>
              <KV k="Pagas a" v={ceded ? 'El banco' : i.supplier} />
              <div className="sep" /><KV k="Monto a pagar" v={clp(i.amount)} strong /><KV k="Fecha de pago" v={i.due} />
            </Card>
            <Card title="Dueños de la factura" pad={false}>
              <table><thead><tr><th>Dueño</th><th>Cómo la obtuvo</th><th className="right">Parte</th></tr></thead>
                <tbody>{Object.entries(owners).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v.how}</td><td className="right mono">{clp(v.amount)}</td></tr>)}</tbody></table>
            </Card>
          </div>
        )}
        <Card title="Movimientos" pad={false}>
          <table><thead><tr><th>Fecha</th><th>Movimiento</th><th className="right">Monto</th></tr></thead>
            <tbody>{moves.map(([a, b, c]) => <tr key={b + a}><td className="mono">{a}</td><td>{b}</td><td className="right mono">{c}</td></tr>)}</tbody></table>
        </Card>
        </div>
        <Card title="Recorrido">
          <div className="timeline">
            {track.map(([t, sub, st]) => <div key={t} className={st}><b>{t}</b><span className="muted">{sub}</span></div>)}
          </div>
        </Card>
        </div>
      </div>
    </>
  );
}

function Proveedores() {
  const { d, go, goRole, update, toast } = useApp();
  const list = d.participants.filter((p) => p.role === 'Proveedor' && p.invitedBy.includes('Constructora'));
  const count = (n: string) => d.invoices.filter((i) => i.payer === ME && i.supplier === n).length;
  const label = (p: (typeof list)[number]) => (p.status === 'por_aprobar' ? 'En revisión del banco' : p.status === 'aprobado' ? 'Aprobado' : p.status === 'rechazado' ? 'No aprobado' : PART[p.status][0]);
  const t = useTable(list, { text: (p) => [p.name, p.rut, p.email, p.contact].join(' '), status: label, statusOrder: ['Invitación expirada', 'Invitación enviada', 'En revisión del banco', 'Aprobado', 'No aprobado'] });
  return (
    <>
      <PageHead title="Proveedores" sub="Los que invitaste a Passa. El registro vale recién cuando el banco lo aprueba." actions={<button className="btn primary" onClick={() => go('invitar')}>Invitar proveedor</button>} />
      <div className="stack">
        <div className="stats three">
          <Stat label="Invitaciones abiertas" value={String(list.filter((p) => p.status === 'invitado').length)} detail={list.find((p) => p.status === 'invitado')?.expires ? `Una expira ${list.find((p) => p.status === 'invitado')?.expires}` : '—'} {...t.only(['Invitación enviada'])} />
          <Stat label="En revisión del banco" value={String(list.filter((p) => p.status === 'por_aprobar').length)} detail="Completaron su registro" {...t.only(['En revisión del banco'])} />
          <Stat label="Aprobados" value={String(list.filter((p) => p.status === 'aprobado').length)} detail="Operan con tus facturas" {...t.only(['Aprobado'])} />
        </div>
        <div>
        {list.length > 0 && <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por empresa, RUT o contacto" active={t.active} onClear={t.clear} count={plural(t.filtered.length, 'proveedor', 'proveedores')}><MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} /></Toolbar>}
        <div className="tbl">
          {list.length ? (<>
            <table>
              <thead><tr><th>Proveedor</th><th>Contacto</th><th>Desde</th><th className="right">Facturas cargadas</th><th>Estado</th><th /></tr></thead>
              <tbody>{t.filtered.map((p) => (
                <tr key={p.name}>
                  <td><div style={{ fontWeight: 500 }}>{p.name}</div><div className="sub">{p.rut}</div></td><td>{p.email}</td><td className="mono">{p.since}</td><td className="right mono">{count(p.name)}</td>
                  <td><Badge tone={p.status === 'por_aprobar' ? 'info' : PART[p.status][1]}>{label(p)}</Badge>{p.status === 'invitado' && p.expires && <div className="sub">Expira {p.expires}</div>}</td>
                  <td className="right"><div className="row" style={{ justifyContent: 'flex-end' }}>
                    {(p.status === 'invitado' || p.status === 'vencida') && <button className="btn secondary sm" onClick={() => { update((x) => { const q = x.participants.find((r) => r.name === p.name)!; q.status = 'invitado'; q.expires = 'en 7 días'; }); toast('Reenviaste la invitación', `${p.email} · vence en 7 días`); }}>Reenviar invitación</button>}
                    {['invitado', 'vencida'].includes(p.status) && <button className="btn ghost sm" title="Ver lo que ve el proveedor invitado" onClick={() => goRole('invitado', (p.status === 'vencida' ? 'vencida:' : 'crear:') + p.name)}>Ver como invitado</button>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
            {!t.filtered.length && <NoResults onClear={t.clear} />}
          </>) : <Empty icon={<Users size={18} />} title="Todavía no invitaste proveedores" text="Invítalos para que puedan anticipar o transferir tus facturas." />}
        </div>
        </div>
      </div>
    </>
  );
}

function Invitar() {
  const { d, go, update, toast } = useApp();
  const [f, setF] = useState({ rut: '', name: '', contact: '', email: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const send = () => {
    const e: Record<string, string> = {};
    if (!f.rut.trim()) e.rut = 'Escribe el RUT de la empresa.';
    else if (!/^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/.test(f.rut.trim())) e.rut = 'Revisa el RUT. Ejemplo: 77.540.118-3';
    else if (d.participants.some((p) => p.rut === f.rut.trim())) e.rut = 'Esta empresa ya está en Passa.';
    if (!f.name.trim()) e.name = 'Escribe la razón social.';
    if (!f.contact.trim()) e.contact = 'Escribe el nombre del contacto.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Revisa el e-mail. Ejemplo: nombre@empresa.cl';
    setErr(e);
    if (Object.keys(e).length) return;
    update((x) => x.participants.push({ name: f.name.trim(), rut: f.rut.trim(), role: 'Proveedor', invitedBy: 'Constructora Andina', contact: f.contact.trim(), email: f.email.trim(), since: '—', invitedAt: TODAY, sent: '—', status: 'invitado', expires: 'en 7 días', commission: 1 }));
    toast('Invitaste a ' + f.name.trim(), `Le llegó un correo a ${f.email}. Cuando se registre, el banco aprueba el registro.`);
    go('proveedores');
  };
  return (
    <>
      <PageHead crumbs={[{ label: 'Proveedores', go: () => go('proveedores') }, { label: 'Invitar' }]} title="Invitar proveedor" sub="Le llega un correo para registrarse. La invitación va al banco para su aprobación: el registro vale recién cuando el banco lo aprueba." />
      <div className="two split">
      <Card>
        <div className="stack">
          <DemoFill onClick={() => { setF({ rut: '76.812.430-5', name: 'Aserradero Biobío SpA', contact: 'Daniela Rojas', email: 'drojas@aserraderobiobio.cl' }); setErr({}); }} />
          <Field label="RUT de la empresa" error={err.rut}><input className="input" placeholder="77.540.118-3" value={f.rut} onChange={(e) => setF({ ...f, rut: mask.rut(e.target.value) })} /></Field>
          <Field label="Razón social" error={err.name}><input className="input" placeholder="Maderas del Ñuble SpA" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Nombre del contacto" error={err.contact}><input className="input" placeholder="Carolina Fuentes" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
          <Field label="E-mail del contacto" error={err.email}><input className="input" placeholder="cfuentes@empresa.cl" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn secondary" onClick={() => go('proveedores')}>Cancelar</button><button className="btn primary" onClick={send}>Enviar invitación</button></div>
          <div className="muted small">Después de invitarlo, en la lista puedes usar "Ver como invitado" para recorrer su alta.</div>
        </div>
      </Card>
        <Card title="Qué pasa después">
          <div className="timeline">
            <div className="current"><b>Le llega la invitación</b><span className="muted">Si no se registra, puedes reenviarla desde Proveedores.</span></div>
            <div className="pending"><b>Se registra</b><span className="muted">Crea su contraseña, acepta los términos y completa sus datos.</span></div>
            <div className="pending"><b>El banco aprueba o rechaza el registro</b><span className="muted">Desde ahí puede operar con tus facturas. Te avisamos por correo.</span></div>
          </div>
        </Card>
      </div>
    </>
  );
}
