import { useState } from 'react';
import { FileText, ArrowLeftRight, Plus, Zap, Network } from 'lucide-react';
import { useApp } from '../store';
import { type Invoice, type Advance, type Data, clp, pct, rel, daysTo, short, cost, freeAmount, pairCommission, pendingTransfer, EMBA, TODAY, acctOf } from '../data';
import { CESSION, ADV_SUPPLIER, TRANSFER, supplierStatus } from '../labels';
import { Badge, Dialog, Alert, Stat, Empty, PageHead, Card, KV, Stepper, Steps, Field, SelBar, Tip, mask, num, Toolbar, MultiSelect, NoResults, useTable, SortTh, normText, DemoFill, RadioCard } from '../ui';
import NotFound from './NotFound';
import Ayuda from './Ayuda';

export default function Proveedor() {
  const { page } = useApp();
  const [name, arg] = splitPage(page);
  return (
    <main className="main center">
      {name === 'facturas' ? <Facturas /> :
        name === 'factura' ? <FacturaDetalle id={arg} /> :
        name === 'anticipar' ? <Anticipar pre={arg} /> :
        name === 'anticipaciones' ? <Anticipaciones /> :
        name === 'anticipacion' ? <AnticipacionDetalle id={arg} /> :
        name === 'transferencias' ? <Transferencias /> :
        name === 'transferir' ? <Transferir pre={arg} /> :
        name === 'transferencia' ? <TransferenciaDetalle id={arg} /> :
        name === 'red' ? <Red /> :
        name === 'cuenta' ? <MiCuenta /> :
        name === 'ayuda' ? <Ayuda /> : <NotFound />}
    </main>
  );
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function splitPage(p: string): [string, string] {
  const i = p.indexOf(':');
  return i < 0 ? [p, ''] : [p.slice(0, i), p.slice(i + 1)];
}

// Quien recibe una transferencia no ve la factura hasta que la cesión queda registrada
const visibleIn = (d: Data) => (inv: Invoice, me: string) => (inv.supplier === me || inv.parts.some((p) => p.from === me || (p.owner === me && !(p.how === 'transferencia' && pendingTransfer(d, p.transferId)))));

function Facturas() {
  const { d, me, go, update } = useApp();
  const [sel, setSel] = useState<string[]>([]);
  const [sort, setSort] = useState<'asc' | 'desc' | null>(null);
  const recibio = me === EMBA;
  // La bienvenida aparece recién después de aceptar los términos, y "Ver más tarde" no la vuelve a abrir
  const tutorial = recibio && !!d.termsAccepted['recibio'] && !d.termsAccepted['tutorial'] && !d.termsAccepted['tutorialLater'];
  const setTutorial = (_: boolean, later = false) => update((x) => { x.termsAccepted[later ? 'tutorialLater' : 'tutorial'] = true; });
  const list = d.invoices.filter((i) => visibleIn(d)(i, me)).sort((a, b) => order(a) - order(b));
  const st = (i: Invoice) => supplierStatus(i, me, d);
  const free = (i: Invoice) => freeAmount(i, me, d);
  const myAdv = (i: Invoice) => d.advances.find((a) => i.parts.some((p) => p.owner === me && p.advanceId === a.id));
  const partOf = (i: Invoice) => i.parts.filter((p) => p.owner === me).reduce((a, p) => a + p.amount, 0);
  const partOf0 = (i: Invoice) => i.parts.filter((p) => p.owner === me).reduce((a, p) => a + p.amount, 0);
  const inMonth = (i: Invoice) => partOf0(i) > 0 && ((i.status === 'vigente' && daysTo(i.due) <= 30 && daysTo(i.due) >= 0) || i.status === 'reparto');
  const t = useTable(list, {
    text: (i) => [i.id, i.payer, ...i.parts.map((p) => p.from ?? ''), String(i.amount), i.due].join(' '),
    status: (i) => st(i).label,
    statusOrder: ['Disponible', 'Atrasada', 'Pendiente de cesión', 'En una anticipación', 'Pagada', 'Anticipada', 'Transferida', 'No operada en Passa', 'Liquidada', 'Sin saldo'],
    extra: { mes: (i) => inMonth(i) },
  });
  const dueKey = (x: string) => x.split('/').reverse().join('');
  const shown = sort ? [...t.filtered].sort((a, b) => (dueKey(a.due) < dueKey(b.due) ? -1 : 1) * (sort === 'asc' ? 1 : -1)) : t.filtered;
  const avail = list.filter((i) => free(i) > 0);
  const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
  const late = list.filter((i) => i.status === 'atrasada');
  const inAdv = list.filter((i) => ['por_aprobar', 'falta_cesion', 'por_pagar'].includes(myAdv(i)?.status ?? ''));
  const myPart = (i: Invoice) => sum(i.parts.filter((p) => p.owner === me).map((p) => p.amount));
  const month = list.filter(inMonth);
  const shownAvail = shown.filter((i) => free(i) > 0);
  const allSel = shownAvail.length > 0 && shownAvail.every((i) => sel.includes(i.id));
  const selHead = <th style={{ width: 44 }}>{shownAvail.length > 0 && <input type="checkbox" className="check" aria-label="Elegir todas las disponibles" checked={allSel} onChange={(e) => setSel((s) => (e.target.checked ? [...new Set([...s, ...shownAvail.map((i) => i.id)])] : s.filter((x) => !shownAvail.some((i) => i.id === x))))} />}</th>;
  const selCell = (i: Invoice) => (
    <td onClick={(e) => e.stopPropagation()}>
      {free(i) > 0
        ? <input type="checkbox" className="check" aria-label={'Elegir ' + i.id} checked={sel.includes(i.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, i.id] : s.filter((x) => x !== i.id)))} />
        : <Tip text={blockedReason(i, me, d)} />}
    </td>
  );

  return (
    <>
      <PageHead title="Facturas" sub="Las que el banco cargó a tu nombre y las partes que te transfirieron."
        actions={<>
          <button className="btn secondary" onClick={() => go('transferir')}>Transferir</button>
          <button className="btn primary" onClick={() => go('anticipar')}>Anticipar</button>
        </>} />
      {!list.length ? (
        <div className="card"><Empty icon={<FileText size={18} />} title="Todavía no tienes facturas" text="Cuando el banco cargue una factura a tu nombre, aparece acá y te avisamos por correo." /></div>
      ) : (
        <>
          <div className="stats mb-6">
            <Stat label="Disponible para anticipar" value={clp(sum(avail.map(free)))} detail={`${avail.length} ${avail.length === 1 ? 'factura' : 'facturas'}`} {...t.only(['Disponible'])} />
            <Stat label="Pago atrasado" value={clp(sum(late.map(myPart)))} detail={late[0] ? `${late[0].id}, venció el ${late[0].due.slice(0, 5)}` : 'Sin atrasos'} {...(late.length ? t.only(['Atrasada']) : {})} />
            <Stat label="En una anticipación" value={clp(sum(inAdv.map((i) => myAdv(i)!.amount)))} detail={inAdv.length > 1 ? `${inAdv.length} anticipaciones en curso` : inAdv[0] ? `${myAdv(inAdv[0])!.id} · ${myAdv(inAdv[0])!.status === 'falta_cesion' ? 'pendiente de cesión' : myAdv(inAdv[0])!.status === 'por_aprobar' ? 'pendiente de aprobación' : 'aprobada'}` : 'Ninguna en curso'} {...t.only(['En una anticipación'])} />
            <Stat label="Por cobrar este mes" value={clp(sum(month.map(myPart)))} detail={`${month.length} ${month.length === 1 ? 'factura' : 'facturas'}`} {...(month.length ? t.onlyIf('mes') : {})} />
          </div>
          <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por factura, gran pagador o proveedor" active={t.active} onClear={t.clear} count={plural(shown.length, 'factura', 'facturas')}>
            <MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} />
          </Toolbar>
          {sel.length > 0 && (
            <SelBar actions={<>
              <button className="link" onClick={() => setSel([])}>Quitar selección</button>
              {sel.length === 1 && <button className="btn secondary sm" onClick={() => go('transferir:' + sel[0])}>Transferir</button>}
              <button className="btn primary sm" onClick={() => go('anticipar:' + sel.join(','))}>Anticipar</button>
            </>}>
              <b>{plural(sel.length, 'seleccionada', 'seleccionadas')}</b> · {clp(sum(list.filter((i) => sel.includes(i.id)).map(free)))} disponibles
            </SelBar>
          )}
          <div className="tbl">
            <table>
              <thead>
                  <tr>{selHead}<th>Factura</th><SortTh label="Vence" dir={sort} onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')} /><th className="right">Monto</th><th className="right">Disponible</th><th>Cesión</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {shown.map((i) => {
                  const s = st(i);
                  const recv = i.parts.find((p) => p.owner === me && p.how === 'transferencia');
                  return (
                    <tr key={i.id} className={'click' + (sel.includes(i.id) ? ' selected' : '')} onClick={() => go('factura:' + i.id)}>
                      {selCell(i)}
                      <td><div style={{ fontWeight: 500 }}>{i.id}</div><div className="sub">{short(i.payer)}{recv && i.supplier !== me ? ` · te la transfirió ${short(recv.from!)}` : ''}</div></td>
                      <td className="mono">{i.due}<div className="sub">{i.status === 'atrasada' ? `venció ${rel(i.due)}` : rel(i.due)}</div></td>
                      <td className="right mono">{clp(i.amount)}</td>
                      <td className="right mono">{i.status !== 'vigente' ? '—' : clp(free(i))}</td>
                      <td><Badge tone={CESSION[i.cession][1]}>{CESSION[i.cession][0]}</Badge></td>
                      <td><Badge tone={s.tone}>{s.label}</Badge>{s.sub && <div className="sub">{s.sub}</div>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!shown.length && <NoResults onClear={t.clear} />}
          </div>
        </>
      )}
      {tutorial && (
        <Dialog title="Te damos la bienvenida a Passa" desc="Ferretería Los Andes te transfirió una parte de una factura. Esto es lo que puedes hacer con ella." onClose={() => setTutorial(false, true)}
          actions={<><button className="btn secondary" onClick={() => setTutorial(false, true)}>Cerrar</button><button className="btn primary" onClick={() => setTutorial(false)}>Empezar</button></>}>
          <div className="stack" style={{ gap: 0 }}>
            {([['Ver lo que te transfirieron', 'Facturas', 'facturas'], ['Cobrarlo antes del vencimiento', 'Anticipar', 'anticipar'], ['Usarlo para pagarle a otro', 'Transferir', 'transferir']] as const).map(([a, b, to]) => (
              <button key={a} type="button" className="between tut-row" onClick={() => { setTutorial(false); if (to !== 'facturas') go(to); }}><span>{a}</span><span className="link">{b}</span></button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

function order(i: Invoice) {
  return ['vigente', 'atrasada', 'reparto', 'no_operada', 'liquidada'].indexOf(i.status) * 1000 + Math.max(-999, Math.min(999, 0));
}

function FacturaDetalle({ id }: { id: string }) {
  const { d, me, go } = useApp();
  const i = d.invoices.find((x) => x.id === id && visibleIn(d)(x, me));
  if (!i) return <NotFound />;
  const s = supplierStatus(i, me, d);
  const free = freeAmount(i, me, d);
  const mine = i.parts.filter((p) => p.owner === me);
  const recv = mine.find((p) => p.how === 'transferencia');
  const outs = d.transfers.filter((t) => t.invoiceId === i.id && t.from === me && t.status !== 'cancelada');
  const adv = d.advances.filter((a) => a.invoiceId === i.id && a.supplier === me);
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: i.id }]} title={<span className="row" style={{ gap: 12 }}>Factura {i.id} <Badge tone={s.tone}>{s.label}</Badge></span>}
        sub={`${i.payer} · ${daysTo(i.due) < 0 ? 'venció' : 'vence'} el ${i.due}`}
        actions={<>
                    {free > 0 && <><button className="btn secondary" onClick={() => go('transferir:' + i.id)}>Transferir</button><button className="btn primary" onClick={() => go('anticipar:' + i.id)}>Anticipar {clp(free)}</button></>}
        </>} />
      <div className="stack">
        {recv && i.status === 'vigente' && <Alert tone="info" title={`Te la transfirió ${recv.from}`}>Recibiste {clp(recv.amount)} de esta factura el {recv.date}. {pendingTransfer(d, recv.transferId) ? 'El banco está verificando la cesión: cuando termine, la puedes anticipar o transferir.' : 'Puedes esperar el vencimiento, anticiparla o transferirla.'}</Alert>}
        {i.status === 'atrasada' && <Alert tone="err" title="El gran pagador todavía no pagó">Venció {rel(i.due)}. Cuando el banco registre el pago, te transfiere tu parte y te avisamos por correo.</Alert>}
        {i.status === 'no_operada' && <Alert title="Ya no se puede anticipar ni transferir">Pasó el cierre para operar ({d.conditions.closeDays} días hábiles antes del vencimiento). El gran pagador te la paga directo a ti, fuera de Passa.</Alert>}
        {i.status === 'reparto' && <Alert tone="info" title="El gran pagador pagó la factura">El banco está repartiendo el pago a cada dueño. Te avisamos por correo cuando te transfiera tu parte.</Alert>}
        <div className="two split">
          <div className="stack">
          <Card title="Tus partes y el pago" pad={false}>
            <table>
              <thead><tr><th>Parte</th><th className="right">Monto</th><th>Cobro</th><th>Estado</th></tr></thead>
              <tbody>
                {outs.map((t) => <tr key={t.id}><td>Transferida a {short(t.to)}<div className="sub">{t.date} · {t.ref || 'Sin referencia'}</div></td><td className="right mono">{clp(t.amount)}</td><td>—<div className="sub">Lo cobra {short(t.to)}</div></td><td><Badge tone={TRANSFER[t.status][1]}>{t.status === 'cedida' ? 'Transferida' : TRANSFER[t.status][0]}</Badge></td></tr>)}
                {adv.filter((a) => a.status === 'pagada').map((a) => <tr key={a.id}><td>Anticipada · {a.id}<div className="sub">Te la pagó el banco</div></td><td className="right mono">{clp(a.amount)}</td><td className="mono">{a.paidAt?.slice(0, 10)}</td><td><Badge tone="primary">Anticipada</Badge></td></tr>)}
                {mine.map((p, k) => (
                  <tr key={k}><td>Tu parte<div className="sub">{p.how === 'transferencia' ? `Recibida de ${short(p.from!)}` : 'Emisor'}</div></td><td className="right mono">{clp(p.amount)}</td>
                    <td className="mono">{i.status === 'liquidada' ? i.liquidatedAt : i.due}<div className="sub">{i.status === 'liquidada' ? 'Te lo pagó el banco' : i.status === 'no_operada' ? 'Directo del gran pagador' : 'Al vencimiento'}</div></td>
                    <td><Badge tone={i.status === 'liquidada' ? 'ok' : p.advanceId ? 'info' : 'neutral'}>{i.status === 'liquidada' ? 'Cobrada' : p.advanceId ? 'En una anticipación' : 'Por cobrar'}</Badge></td></tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Datos">
            <KV k="Monto de la factura" v={clp(i.amount)} />
            <KV k="Gran pagador" v={i.payer} />
            <KV k="Vencimiento" v={i.due} />
            <KV k="Cesión" v={<Badge tone={CESSION[i.cession][1]}>{CESSION[i.cession][0]}</Badge>} />
            <KV k="El gran pagador le paga" v={i.status === 'no_operada' || i.cession !== 'cedida' ? 'A ti' : 'Al banco, que te paga tu parte'} />
            <KV k="Cobras en" v={`${acctOf(me).bank} · Cta. cte. ${acctOf(me).last}`} />
            {free > 0 && <KV k="Disponible para anticipar o transferir" v={clp(free)} strong />}
          </Card>
          </div>
        <Card title="Recorrido">
          <div className="timeline">
            <div><b>Cargada por el banco</b><span className="muted">{i.uploaded}</span></div>
            {outs.map((t) => <div key={t.id}><b>Transferencia a {short(t.to)}</b><span className="muted">{t.date}</span></div>)}
            {i.cededAt && <div><b>Cedida</b><span className="muted">{i.cededAt}</span></div>}
            {i.paidAt && <div><b>Pagada por el gran pagador</b><span className="muted">{i.paidAt}</span></div>}
            <div className={i.liquidatedAt ? '' : 'pending'}><b>{i.liquidatedAt ? 'Liquidada' : 'Cobro al vencimiento'}</b><span className="muted">{i.liquidatedAt ?? i.due}</span></div>
          </div>
        </Card>
        </div>
      </div>
    </>
  );
}


function Anticipar({ pre }: { pre: string }) {
  const { d, me, go, update, toast } = useApp();
  const eligible = d.invoices.filter((i) => visibleIn(d)(i, me) && freeAmount(i, me, d) > 0);
  const [sel, setSel] = useState<string[]>(pre ? pre.split(',').filter((x) => eligible.some((i) => i.id === x)) : []);
  const [tried, setTried] = useState(false);
  const [partial, setPartial] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const recvPart = (i: Invoice) => i.parts.find((p) => p.owner === me && p.how === 'transferencia');
  const amountOf = (i: Invoice) => {
    const max = freeAmount(i, me, d);
    const v = partial[i.id] !== undefined ? num(partial[i.id]) : max;
    return Math.min(v, max);
  };
  // Error del monto parcial de una factura elegida (se muestra en la misma fila)
  const amountErr = (i: Invoice) => {
    if (partial[i.id] === undefined || !sel.includes(i.id)) return '';
    const v = num(partial[i.id]); const max = freeAmount(i, me, d);
    if (!v) return 'Escribe un monto.';
    if (v > max) return `Puedes anticipar hasta ${clp(max)}.`;
    return '';
  };
  // Sin comisión de par propia: lo recibido por transferencia usa la del dueño original
  const cpOf = (i: Invoice) => pairCommission(d, i.payer, i.supplier);
  const rows = eligible.map((i) => ({ i, amount: amountOf(i), c: cost(amountOf(i), i.due, cpOf(i), d.conditions.rate) }));
  const [pq, setPq] = useState('');
  const visibleRows = rows.filter((r) => sel.includes(r.i.id) || !pq.trim() || normText([r.i.id, r.i.payer, ...r.i.parts.map((p) => p.from ?? '')].join(' ')).includes(normText(pq.trim())));
  const chosen = rows.filter((r) => sel.includes(r.i.id) && r.amount > 0);
  const valid = chosen.filter((r) => !amountErr(r.i));
  const total = valid.reduce((s, r) => s + r.amount, 0);
  const receive = valid.reduce((s, r) => s + r.c.receive, 0);
  const monthly = total ? valid.reduce((s, r) => s + r.c.monthly * r.amount, 0) / total : 0;
  const errs = rows.filter((r) => amountErr(r.i));

  const send = () => {
    const ids: string[] = [];
    update((x) => {
      for (const r of chosen) {
        const id = '#A-0' + x.nextAdvance++;
        ids.push(id);
        const inv = x.invoices.find((v) => v.id === r.i.id)!;
        // separa la parte anticipada si es parcial
        let left = r.amount;
        for (const p of inv.parts.filter((p) => p.owner === me && !p.advanceId && !(p.transferId && pendingTransfer(x, p.transferId)))) {
          if (left <= 0) break;
          if (p.amount <= left) { p.advanceId = id; left -= p.amount; } else { inv.parts.push({ ...p, amount: p.amount - left }); p.amount = left; p.advanceId = id; left = 0; }
        }
        x.advances.unshift({ id, supplier: me, payer: r.i.payer, invoiceId: r.i.id, amount: r.amount, days: r.c.days, ratePct: r.c.ratePct, interest: r.c.interest, commissionPct: r.c.commissionPct, commission: r.c.commission, iva: r.c.iva, receive: r.c.receive, monthly: r.c.monthly, status: 'por_aprobar', requested: TODAY + ' 16:30', deadline: 'el 07/12 antes de las 16:30', received: !!recvPart(r.i) });
      }
    });
    toast(ids.length === 1 ? `Solicitaste la anticipación ${ids[0]}` : `Solicitaste ${ids.length} anticipaciones`, `El banco tiene ${d.conditions.validity} horas hábiles para decidir. Te avisamos por correo.`);
    go('anticipacion:' + ids[0]);
  };

  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: 'Anticipar' }]} title="Anticipar facturas" sub="Cobra hoy lo que tus clientes te pagan al vencimiento. El banco te adelanta el dinero y después cobra la factura." />
      <div className="stack">
        <Card title="Cómo sigue después de solicitar la anticipación">
          <Steps items={[
            { t: 'Envías la solicitud', s: `El banco tiene ${d.conditions.validity} horas hábiles para decidir. Si no decide, la solicitud expira y la solicitas de nuevo.` },
            { t: 'El banco aprueba', s: 'Desde ahí la tasa queda fija. Si la factura no está cedida, la cedes en el SII y el banco verifica la cesión.' },
            { t: 'El banco te paga', s: `En el día, en tu cuenta ${acctOf(me).last}. Te avisamos por correo.` },
          ]} />
        </Card>
        <div className="two wide-left">
          <Card title="Elige las facturas" sub="Se anticipa todo lo disponible de cada factura. Si quieres, anticipa solo una parte y el resto lo cobras al vencimiento.">
            {eligible.length > 0 && <Toolbar q={pq} setQ={setPq} placeholder="Busca por factura o gran pagador" active={!!pq.trim()} onClear={() => setPq('')} count={plural(visibleRows.length, 'factura', 'facturas')} />}
            {eligible.length ? (
              <div className="tbl">
                <table>
                  <thead><tr><th style={{ width: 44 }} /><th>Factura</th><th className="right">Disponible</th><th className="right">A anticipar</th><th className="right">Recibes</th></tr></thead>
                  <tbody>
                    {visibleRows.map(({ i, amount, c }) => {
                      const on = sel.includes(i.id);
                      const recv = recvPart(i);
                      return (
                        <tr key={i.id} className={on ? 'selected' : ''}>
                          <td><input type="checkbox" className="check" aria-label={'Elegir ' + i.id} checked={on} onChange={(e) => setSel((s) => (e.target.checked ? [...s, i.id] : s.filter((x) => x !== i.id)))} /></td>
                          <td><div className="row"><b style={{ fontWeight: 500 }}>{i.id}</b><Badge tone={CESSION[i.cession][1]}>{CESSION[i.cession][0]}</Badge></div><div className="sub">{short(i.payer)} · {recv ? `te la transfirió ${short(recv.from!)}` : `vence ${i.due}`}</div></td>
                          <td className="right mono">{clp(freeAmount(i, me, d))}</td>
                          <td className="right mono">
                            {!on ? '—' : editing === i.id || amountErr(i) ? (
                              <div className="stack" style={{ gap: 4, alignItems: 'flex-end' }}>
                                <input autoFocus className="input mono" inputMode="numeric" style={{ width: 128, height: 32, textAlign: 'right' }} value={mask.money(partial[i.id] ?? String(amount))} aria-invalid={!!amountErr(i)}
                                  onChange={(e) => setPartial({ ...partial, [i.id]: mask.money(e.target.value) })} onBlur={() => setEditing(null)} onKeyDown={(e) => e.key === 'Enter' && setEditing(null)} aria-label={'Monto a anticipar de ' + i.id} />
                                {amountErr(i) && <div className="err-text small" role="alert">{amountErr(i)}</div>}
                                <button className="link small" onMouseDown={(e) => e.preventDefault()} onClick={() => { const { [i.id]: _, ...rest } = partial; setPartial(rest); setEditing(null); }}>Anticipar todo</button>
                              </div>
                            ) : (
                              <>{clp(amount)}<div><button className="link small" onClick={() => setEditing(i.id)}>{amount < freeAmount(i, me, d) ? 'Cambiar monto' : 'Anticipar una parte'}</button></div></>
                            )}
                          </td>
                          <td className="right mono">{on && !amountErr(i) ? clp(c.receive) : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon={<FileText size={18} />} title="No tienes facturas para anticipar" text="Las que tienen saldo disponible aparecen acá." />}
            <div className="muted small" style={{ marginTop: 12 }}>No aparecen las facturas vencidas, sin saldo, en otra anticipación o dentro del cierre para operar ({d.conditions.closeDays} días hábiles antes del vencimiento).</div>
          </Card>
          <Card title="Resumen">
            <KV k="Facturas" v={chosen.length} />
            <KV k="Monto a anticipar" v={clp(total)} />
            <KV k="Tasa de interés · todo incluido" v={total ? pct(monthly) + ' al mes' : '—'} />
            <div className="sep" />
            <div className="between" style={{ margin: '12px 0' }}><b>Recibes</b><span className="big mono">{clp(receive)}</span></div>
            <button className="btn primary block" onClick={() => (chosen.length && !errs.length ? setConfirm(true) : setTried(true))}>Solicitar anticipación</button>
            {tried && !chosen.length && <div className="err-text" style={{ marginTop: 8 }}>Elige al menos una factura en la lista.</div>}
            {tried && chosen.length > 0 && errs.length > 0 && <div className="err-text" style={{ marginTop: 8 }}>Corrige el monto de {errs.map((r) => r.i.id).join(', ')} para continuar.</div>}
            <div className="muted small" style={{ marginTop: 12 }}>El banco decide la solicitud entera en {d.conditions.validity} horas hábiles. Si no decide a tiempo, la solicitud expira y las facturas vuelven a estar disponibles.</div>
          </Card>
        </div>
      </div>
      {confirm && (
        <Dialog title="¿Solicitar la anticipación al banco?" desc="Una vez enviada no se puede cancelar. Mientras el banco decide, no puedes transferir ni volver a anticipar esta factura." onClose={() => setConfirm(false)}
          actions={<><button className="btn secondary" onClick={() => setConfirm(false)}>Cancelar</button><button className="btn primary" onClick={send}>Solicitar anticipación</button></>}>
          <div className="soft">
            {chosen.map((r) => <KV key={r.i.id} k={`${r.i.id} · ${short(r.i.payer)}`} v={clp(r.amount)} />)}
            <KV k="Tasa de interés · todo incluido" v={pct(monthly) + ' al mes'} />
            <KV k="Recibes" v={clp(receive)} strong />
          </div>
        </Dialog>
      )}
    </>
  );
}

function Anticipaciones() {
  const { d, me, go } = useApp();
  const all = d.advances.filter((a) => a.supplier === me);
  const t = useTable(all, { text: (a) => [a.id, a.invoiceId, a.payer].join(' '), status: (a) => ADV_SUPPLIER[a.status][0], statusOrder: ['Pendiente de cesión', 'Pendiente de aprobación', 'Aprobada', 'Rechazada', 'Expirada', 'Pagada'] });
  const sum = (s: string[]) => all.filter((a) => s.includes(a.status));
  const tot = (xs: Advance[]) => xs.reduce((s, a) => s + a.amount, 0);
  const list = t.filtered;
  return (
    <>
      <PageHead title="Anticipaciones" sub="Las que pediste y en qué quedaron." actions={<button className="btn primary" onClick={() => go('anticipar')}>Anticipar</button>} />
      {!all.length ? <div className="card"><Empty icon={<Zap size={18} />} title="Todavía no pediste anticipaciones" text="Elige una factura disponible y cobra hoy lo que te pagan al vencimiento." action={<button className="btn primary" onClick={() => go('anticipar')}>Anticipar</button>} /></div> : (
        <>
          <div className="stats mb-6">
            <Stat label="Aprobadas" value={clp(tot(sum(['falta_cesion', 'por_pagar'])))} detail={sum(['falta_cesion', 'por_pagar']).length ? `${sum(['falta_cesion', 'por_pagar']).length} · aprobadas, antes del pago` : 'Ninguna'} {...t.only(['Pendiente de cesión', 'Aprobada'].filter((x) => t.options.some((o) => o.v === x)))} />
            <Stat label="Esperando decisión" value={clp(tot(sum(['por_aprobar'])))} detail={sum(['por_aprobar']).length ? `${sum(['por_aprobar']).length} · el banco tiene ${d.conditions.validity} h hábiles` : 'Ninguna'} {...t.only(['Pendiente de aprobación'])} />
            <Stat label="Rechazadas o expiradas" value={clp(tot(sum(['rechazada', 'rechazada_cesion', 'expirada'])))} detail={sum(['rechazada', 'rechazada_cesion', 'expirada']).length ? plural(sum(['rechazada', 'rechazada_cesion', 'expirada']).length, 'anticipación', 'anticipaciones') : 'Ninguna'} {...t.only(['Rechazada', 'Expirada'].filter((x) => t.options.some((o) => o.v === x)))} />
            <Stat label="Recibidas" value={clp(sum(['pagada']).reduce((s, a) => s + a.receive, 0))} detail={sum(['pagada']).length ? plural(sum(['pagada']).length, 'anticipación pagada', 'anticipaciones pagadas') : 'Ninguna todavía'} {...t.only(['Pagada'])} />
          </div>
          <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por número, factura o gran pagador" active={t.active} onClear={t.clear} count={plural(list.length, 'anticipación', 'anticipaciones')}>
            <MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} />
          </Toolbar>
          <div className="tbl">
            <table>
              <thead><tr><th>Anticipación</th><th>Gran pagador</th><th>Factura</th><th className="right">Monto</th><th className="right">Recibes</th><th>Estado</th></tr></thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id} className="click" onClick={() => go('anticipacion:' + a.id)}>
                    <td style={{ fontWeight: 500 }}>{a.id}</td>
                    <td>{short(a.payer)}<div className="sub">1 factura</div></td>
                    <td>{a.invoiceId}</td>
                    <td className="right mono">{clp(a.amount)}</td>
                    <td className="right mono">{clp(a.receive)}</td>
                    <td><Badge tone={ADV_SUPPLIER[a.status][1]}>{ADV_SUPPLIER[a.status][0]}</Badge>
                      <div className="sub">{a.status === 'por_aprobar' ? `Decide ${a.deadline}` : a.status === 'falta_cesion' ? 'Cede la factura en el SII' : a.status === 'por_pagar' ? 'El banco te paga hoy' : ''}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.length && <NoResults onClear={t.clear} />}
          </div>
        </>
      )}
    </>
  );
}

function AnticipacionDetalle({ id }: { id: string }) {
  const { d, me, go } = useApp();
  const a = d.advances.find((x) => x.id === id && x.supplier === me);
  if (!a) return <NotFound />;
  const inv = d.invoices.find((i) => i.id === a.invoiceId);
  const [date, time] = a.requested.split(' ');
  const S = a.status;
  const steps: { t: string; s: string; state: 'done' | 'current' | 'pending' | 'error' }[] = [
    { t: 'Solicitada', s: `${date.slice(0, 5)}, ${time}`, state: 'done' },
    { t: 'Aprobación', s: S === 'por_aprobar' ? `Se decide ${a.deadline}` : S === 'expirada' ? 'No se decidió a tiempo' : S === 'rechazada' ? `Rechazada` : `Aprobada el ${a.approvedAt?.slice(0, 5)}, ${a.approvedAt?.slice(11)}`, state: S === 'por_aprobar' ? 'current' : S === 'expirada' || S === 'rechazada' ? 'error' : 'done' },
    { t: 'Cesión', s: S === 'falta_cesion' ? 'Cédela en el SII; el banco la verifica' : S === 'rechazada_cesion' ? 'No se concretó' : a.cessionAt ? `Verificada el ${a.cessionAt.slice(0, 5)}` : ['por_pagar', 'pagada'].includes(S) ? 'Ya estaba cedida' : '—', state: S === 'falta_cesion' ? 'current' : S === 'rechazada_cesion' ? 'error' : ['por_pagar', 'pagada'].includes(S) ? 'done' : 'pending' },
    { t: 'Pago', s: S === 'pagada' ? `Pagada el ${a.paidAt?.slice(0, 5)}` : ['rechazada', 'rechazada_cesion'].includes(S) ? 'Sin pago' : S === 'expirada' ? '—' : `En tu cuenta ${acctOf(me).last}`, state: S === 'pagada' ? 'done' : S === 'por_pagar' ? 'current' : 'pending' },
  ];
  const msg: Record<string, [string, string, 'plain' | 'info' | 'err' | 'ok']> = {
    por_aprobar: ['Tu solicitud está pendiente de aprobación', `Se decide ${a.deadline}. Si no se decide a tiempo, la solicitud expira y la factura vuelve a estar disponible.`, 'plain'],
    falta_cesion: [`Tu anticipación está aprobada: cede ${a.invoiceId} en el SII`, `La tasa ya quedó fija. Cede la factura completa en el SII; cuando el banco verifique la cesión, te paga. Desde ahí, ${short(a.payer)} ya no te paga esta factura a ti.`, 'info'],
    por_pagar: ['La cesión está verificada: te pagan hoy', `Te avisamos por correo cuando el pago esté en tu cuenta ${acctOf(me).last}.`, 'info'],
    pagada: [`Te pagaron ${clp(a.receive)}`, `Pago del ${a.paidAt?.slice(0, 10)} en tu cuenta ${acctOf(me).last}.`, 'ok'],
    rechazada: ['La anticipación fue rechazada', `${a.invoiceId} vuelve a estar disponible: puedes anticiparla de nuevo o transferirla.`, 'err'],
    rechazada_cesion: [`La cesión de ${a.invoiceId} no se concretó`, `Por eso la anticipación quedó rechazada y no hay pago. ${a.invoiceId} vuelve a estar disponible.`, 'err'],
    expirada: ['La solicitud expiró', `No se decidió a tiempo: la solicitud expiró y ${a.invoiceId} volvió a estar disponible. Si la solicitas de nuevo, se calcula con la tasa de ese momento, así que lo que recibes puede cambiar.`, 'plain'],
  };
  const m = msg[S];
  return (
    <>
      <PageHead crumbs={[{ label: 'Anticipaciones', go: () => go('anticipaciones') }, { label: a.id }]} title={<span className="row" style={{ gap: 12 }}>Anticipación {a.id} <Badge tone={ADV_SUPPLIER[S][1]}>{ADV_SUPPLIER[S][0]}</Badge></span>}
        sub={`Solicitada el ${date} a las ${time} · 1 factura`}
        actions={<>
          {['expirada', 'rechazada', 'rechazada_cesion'].includes(S) && inv && freeAmount(inv, me, d) > 0 && <button className="btn primary" onClick={() => go('anticipar:' + a.invoiceId)}>Solicitar de nuevo</button>}
        </>} />
      <div className="stack">
        <Stepper steps={steps} />
        <Alert tone={m[2]} title={m[0]}>{m[1]}</Alert>
        <div className="two wide-left">
          <Card title="Facturas en esta anticipación">
            <div className="tbl">
              <table>
                <thead><tr><th>Factura</th><th className="right">Anticipado</th><th className="right">Costo</th><th className="right">Recibes</th></tr></thead>
                <tbody><tr><td><div style={{ fontWeight: 500 }}>{a.invoiceId}</div><div className="sub">{short(a.payer)} · vence {inv?.due}</div></td><td className="right mono">{clp(a.amount)}</td><td className="right mono">{clp(-(a.amount - a.receive))}</td><td className="right mono">{clp(a.receive)}</td></tr></tbody>
              </table>
            </div>
          </Card>
          <Card title="Resumen">
            <KV k="Monto a anticipar" v={clp(a.amount)} />
            <KV k="Tasa de interés · todo incluido" v={pct(a.monthly) + ' al mes'} />
            <div className="sep" />
            <div className="between" style={{ margin: '12px 0' }}><b>{S === 'pagada' ? 'Recibiste' : ['rechazada', 'rechazada_cesion', 'expirada'].includes(S) ? 'Ibas a recibir' : 'Recibes'}</b><span className="big mono">{clp(a.receive)}</span></div>
            {a.approvedAt && <KV k="Aprobada" v={a.approvedAt.replace(' ', ', ')} />}
            {a.paidAt && <KV k="Pagada" v={a.paidAt.replace(' ', ', ')} />}
            {a.expiredAt && <KV k="Expiró" v={a.expiredAt.replace(' ', ', ')} />}
            <KV k={S === 'pagada' ? 'Cuenta' : 'Te paga en'} v={`Cuenta corriente ${acctOf(me).last}`} />
          </Card>
        </div>
      </div>
    </>
  );
}

function Transferencias() {
  const { d, me, go, toast, update } = useApp();
  const all = d.transfers.filter((t) => t.from === me || (t.to === me && t.status === 'cedida'));
  const kind = (t: (typeof all)[number]) => (t.from === me ? 'Hecha' : 'Recibida');
  const [tipo, setTipo] = useState<string[]>([]);
  const t0 = useTable(all, { text: (t) => [t.invoiceId, t.to, t.from, t.ref].join(' '), status: (t) => TRANSFER[t.status][0], statusOrder: ['Esperando registro', 'Pendiente de cesión', 'Cedida', 'Cancelada'], extra: { hechas: (t) => t.from === me && t.status === 'cedida', recibidas: (t) => t.to === me && t.status === 'cedida' } });
  const by = (f: (t: (typeof all)[number]) => boolean) => all.filter(f);
  const tsum = (xs: typeof all) => clp(xs.reduce((a, b) => a + b.amount, 0));
  const wait = by((t) => t.status === 'esperando_registro'), pc = by((t) => t.status === 'pendiente_cesion'), done = by((t) => t.from === me && t.status === 'cedida'), rec = by((t) => t.to === me && t.status === 'cedida');
  const list = t0.filtered.filter((t) => !tipo.length || tipo.includes(kind(t)));
  const inv = (id: string) => d.invoices.find((i) => i.id === id);
  const kinds = ['Hecha', 'Recibida'].map((k) => ({ v: k, l: k === 'Hecha' ? 'Hechas' : 'Recibidas', n: all.filter((t) => kind(t) === k).length }));
  const active = t0.active || tipo.length > 0;
  const clear = () => { t0.clear(); setTipo([]); };
  return (
    <>
      <PageHead title="Transferencias" sub="Las que hiciste y las que recibiste." actions={<button className="btn primary" onClick={() => go('transferir')}>Transferir factura</button>} />
      {!all.length ? (
        <div className="card"><Empty icon={<ArrowLeftRight size={18} />} title="Todavía no hiciste transferencias" text="Usa una factura de tu gran pagador para pagarle a otro proveedor, sin comisión." action={<button className="btn primary" onClick={() => go('transferir')}>Transferir factura</button>} /></div>
      ) : (
        <>
          <div className="stats mb-6">
            <Stat label="Esperando registro" value={tsum(wait)} detail={wait.length ? `${plural(wait.length, 'proveedor invitado', 'proveedores invitados')} · puedes reenviar la invitación` : 'Nadie pendiente'} {...(wait.length ? t0.only(['Esperando registro']) : {})} />
            <Stat label="Pendientes de cesión" value={tsum(pc)} detail={pc.length ? `${plural(pc.length, 'transferencia', 'transferencias')} · el banco verifica la cesión` : 'Ninguna en espera'} {...(pc.length ? t0.only(['Pendiente de cesión']) : {})} />
            <Stat label="Transferiste" value={tsum(done)} detail={done.length ? plural(done.length, 'transferencia hecha', 'transferencias hechas') : 'Ninguna todavía'} {...(done.length ? t0.onlyIf('hechas') : {})} />
            <Stat label="Recibiste" value={tsum(rec)} detail={rec.length ? plural(rec.length, 'parte de factura', 'partes de facturas') : 'Ninguna todavía'} {...(rec.length ? t0.onlyIf('recibidas') : {})} />
          </div>
          <Toolbar q={t0.q} setQ={t0.setQ} placeholder="Busca por factura, proveedor o referencia" active={active} onClear={clear} count={plural(list.length, 'transferencia', 'transferencias')}>
            <MultiSelect label="Tipo" options={kinds} value={tipo} onChange={setTipo} />
            <MultiSelect label="Estado" options={t0.options} value={t0.st} onChange={t0.setSt} />
          </Toolbar>
          <div className="tbl">
            <table>
              <thead><tr><th>Fecha</th><th>Factura</th><th>Con</th><th className="right">Monto</th><th>Vence</th><th>Estado</th></tr></thead>
              <tbody>
                {list.map((t) => (
                  <tr key={t.id} className="click" onClick={() => go('transferencia:' + t.id)}>
                    <td className="mono">{t.date}</td>
                    <td>{t.invoiceId}</td>
                    <td>{kind(t) === 'Hecha' ? `A ${t.to}` : `De ${t.from}`}{t.ref && <div className="sub">{t.ref}</div>}</td>
                    <td className="right mono">{clp(t.amount)}</td>
                    <td className="mono">{inv(t.invoiceId)?.due}</td>
                    <td><Badge tone={TRANSFER[t.status][1]}>{TRANSFER[t.status][0]}</Badge>
                      {t.status === 'esperando_registro' && <div><button className="link small" onClick={(e) => { e.stopPropagation(); update(() => {}); toast('Reenviaste la invitación', t.toEmail); }}>Reenviar invitación</button></div>}
                      {t.reason && <div className="sub">{t.reason}</div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!list.length && <NoResults onClear={clear} />}
          </div>
        </>
      )}
    </>
  );
}

function TransferenciaDetalle({ id }: { id: string }) {
  const { d, me, go, goRole, toast } = useApp();
  const t = d.transfers.find((x) => x.id === id && (x.from === me || x.to === me));
  if (!t) return <NotFound />;
  const inv = d.invoices.find((i) => i.id === t.invoiceId);
  const steps = t.status === 'esperando_registro'
    ? [['Invitación enviada', `${t.date} · le enviamos un correo`, 'done'], ['Registro aprobado', 'El banco aprueba o rechaza su registro', 'current'], ['Transferida', 'Se ejecuta sola al aprobarse. Si se rechaza, se cancela', 'pending']]
    : [['Transferencia solicitada', t.date, 'done'], ['Cesión', t.status === 'pendiente_cesion' ? 'Se cede en el SII y el banco la verifica' : t.status === 'cancelada' ? 'No se concretó' : 'Verificada o ya estaba cedida', t.status === 'pendiente_cesion' ? 'current' : t.status === 'cancelada' ? 'error' : 'done'], ['Cedida', `${short(t.to)} cobra su parte`, t.status === 'cedida' ? 'done' : 'pending']];
  return (
    <>
      <PageHead crumbs={[{ label: 'Transferencias', go: () => go('transferencias') }, { label: t.invoiceId }]} title={<span className="row" style={{ gap: 12 }}>Transferencia de {t.invoiceId} <Badge tone={TRANSFER[t.status][1]}>{TRANSFER[t.status][0]}</Badge></span>}
        sub={`${t.from === me ? 'A ' + t.to : 'De ' + t.from} · ${t.date}`}
        actions={t.status === 'esperando_registro' && t.from === me && <><button className="btn ghost" onClick={() => goRole('invitado', 'crear:' + t.to)}>Ver como invitado (demo)</button><button className="btn secondary" onClick={() => toast('Reenviaste la invitación', t.toEmail)}>Reenviar invitación</button></>} />
      <div className="two split">
        <Card title="Detalle">
          <KV k="Factura" v={`${t.invoiceId} · ${inv?.payer}`} />
          <KV k="Monto transferido" v={`${clp(t.amount)} de ${clp(inv?.amount ?? 0)}`} />
          <KV k={t.from === me ? 'Recibe' : 'Te la transfirió'} v={t.from === me ? t.to + (t.toEmail ? ' · ' + t.toEmail : '') : t.from} />
          <KV k="Referencia" v={t.ref || '—'} />
          <KV k="Vencimiento" v={inv?.due} />
          {t.reason && <KV k="Motivo" v={t.reason} />}
        </Card>
        <Card title="Recorrido">
          <div className="timeline">
            {steps.map(([a, b, s]) => <div key={a} className={s}><b>{a}</b><span className="muted">{b}</span></div>)}
          </div>
        </Card>
      </div>
    </>
  );
}

const RUT_RE = /^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/;
type Dest = 'red' | 'rut' | 'nuevo';

function Transferir({ pre }: { pre: string }) {
  const { d, me, go, update, toast } = useApp();
  const avail = d.invoices.filter((i) => visibleIn(d)(i, me) && freeAmount(i, me, d) > 0);
  // Ve solo a los proveedores con los que ya está conectado
  const dests = d.connections.filter((c) => c.from === me || c.to === me).map((c) => (c.from === me ? c.to : c.from));
  const [inv, setInv] = useState(pre && avail.some((i) => i.id === pre) ? pre : avail[0]?.id ?? '');
  const [mode, setMode] = useState<Dest>(dests.length ? 'red' : 'rut');
  const [to, setTo] = useState(dests[0] ?? '');
  const [f, setF] = useState({ rs: '', rut: '', contact: '', email: '' });
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const cur = avail.find((i) => i.id === inv);
  const free = cur ? freeAmount(cur, me, d) : 0;
  const n = Number(amount.replace(/\D/g, ''));
  const over = n > free;
  const found = mode === 'rut' ? d.participants.find((p) => p.role === 'Proveedor' && p.rut === f.rut.trim() && p.name !== me) : undefined;
  const recipient = mode === 'red' ? to : mode === 'rut' ? found?.name ?? f.rs.trim() : f.rs.trim() || 'Proveedor por registrarse';
  const rutOf = (x: string) => d.participants.find((p) => p.name === x)?.rut;
  const mutual = (p: (typeof d.participants)[number]) => p.status === 'aprobado';

  const check = () => {
    const e: Record<string, string> = {};
    if (!cur) e.inv = 'Elige una factura.';
    if (!n) e.amount = 'Escribe el monto.';
    else if (over) e.amount = `Puedes transferir hasta ${clp(free)}.`;
    if (mode === 'red' && !to) e.to = 'Elige un proveedor.';
    if (mode !== 'red') {
      if (!f.rs.trim()) e.rs = 'Escribe la razón social, como figura en el SII.';
      if (!RUT_RE.test(f.rut.trim())) e.rut = 'Revisa el RUT. Ejemplo: 76.993.110-2';
    }
    if (mode === 'rut' && RUT_RE.test(f.rut.trim())) {
      if (!found) e.rut = 'No encontramos ese RUT entre los proveedores de Passa. Si no está, elige "No está en Passa".';
      else if (!mutual(found)) e.rut = 'Ese proveedor todavía no tiene el registro aprobado.';
      else if (normText(found.name) !== normText(f.rs.trim())) e.rs = `Con ese RUT está registrada ${found.name}. Revisa la razón social.`;
    }
    if (mode === 'nuevo') {
      if (RUT_RE.test(f.rut.trim()) && d.participants.some((p) => p.rut === f.rut.trim())) e.rut = 'Ese RUT ya está en Passa: elige "Otro proveedor de Passa".';
      if (!f.contact.trim()) e.contact = 'Escribe el nombre del contacto.';
      if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Revisa el correo. Ejemplo: pagos@empresa.cl';
    }
    setErr(e);
    if (!Object.keys(e).length) setConfirm(true);
  };
  const send = () => {
    let tid = '';
    update((x) => {
      tid = 'T-0' + x.nextTransfer++;
      const v = x.invoices.find((i) => i.id === inv)!;
      const status = mode === 'nuevo' ? 'esperando_registro' : v.cession === 'cedida' ? 'cedida' : 'pendiente_cesion';
      x.transfers.unshift({ id: tid, date: TODAY, invoiceId: inv, from: me, to: recipient, toEmail: mode === 'nuevo' ? f.email : undefined, amount: n, ref, status });
      let left = n;
      for (const p of v.parts.filter((p) => p.owner === me && !p.advanceId && !(p.transferId && pendingTransfer(x, p.transferId)))) {
        if (left <= 0) break;
        const take = Math.min(p.amount, left);
        p.amount -= take; left -= take;
      }
      v.parts = v.parts.filter((p) => p.amount > 0);
      v.parts.push({ owner: recipient, amount: n, how: 'transferencia', from: me, date: TODAY, ref, transferId: status === 'cedida' ? undefined : tid });
      if (status === 'pendiente_cesion') v.cession = 'en_curso';
      // La conexión se crea con la transferencia, sin aprobación del banco
      if (mode === 'rut' && !x.connections.some((c) => (c.from === me && c.to === recipient) || (c.to === me && c.from === recipient))) x.connections.unshift({ id: 'C-' + (x.connections.length + 10), from: me, to: recipient, payers: short(v.payer), date: TODAY, ref: `Transferencia de ${inv}` });
      if (mode === 'nuevo' && !x.participants.some((p) => p.name === recipient)) {
        x.participants.push({ name: recipient, rut: f.rut.trim(), role: 'Proveedor', invitedBy: short(me) + ' · con una transferencia', contact: f.contact.trim(), email: f.email.trim(), since: '—', invitedAt: TODAY, sent: '—', status: 'invitado', expires: 'en 7 días', pendingTransfer: tid });
      }
    });
    toast(mode === 'nuevo' ? `Invitaste a ${recipient} y le transferiste ${clp(n)}` : `Transferiste ${clp(n)} a ${short(recipient)}`, mode === 'nuevo' ? 'Le llegó un correo con quién le transfiere, el monto y el enlace para registrarse. Se ejecuta sola cuando el banco apruebe su registro.' : cur?.cession === 'cedida' ? 'Le avisamos por correo. Ya la puede cobrar, anticipar o transferir.' : 'La factura se cede en el SII y el banco verifica la cesión antes de que la pueda usar.');
    go('transferencia:' + tid);
  };

  if (!avail.length) return (
    <>
      <PageHead crumbs={[{ label: 'Transferencias', go: () => go('transferencias') }, { label: 'Nueva' }]} title="Transferir factura" />
      <div className="card"><Empty icon={<ArrowLeftRight size={18} />} title="No tienes saldo para transferir" text="Necesitas una factura disponible, sin anticipaciones en curso y fuera del cierre para operar." action={<button className="btn secondary" onClick={() => go('facturas')}>Ir a facturas</button>} /></div>
    </>
  );

  const opts: [Dest, string, string][] = [
    ...(dests.length ? [['red', 'Un proveedor conectado', 'Ya le transferiste o te transfirió antes.'] as [Dest, string, string]] : []),
    ['rut', 'Otro proveedor de Passa', 'Lo identificas por razón social y RUT. Quedan conectados al transferir.'],
    ['nuevo', 'Un proveedor que no está en Passa', 'Le llega un correo para registrarse. Su parte queda reservada hasta que el banco apruebe el registro.'],
  ];
  return (
    <>
      <PageHead crumbs={[{ label: 'Transferencias', go: () => go('transferencias') }, { label: 'Nueva' }]} title="Transferir factura" sub={`Págale a otro proveedor con una parte o el total de una factura de ${cur ? short(cur.payer) : 'tu gran pagador'}, sin comisión.`} />
      <div className="two wide-left">
        <Card>
          <div className="stack">
            <DemoFill onClick={() => { setAmount(String(Math.min(free, 30000))); setRef('Pago OC 4471'); if (mode === 'rut') setF({ ...f, rs: 'Aceros Pacífico SpA', rut: '76.552.310-K' }); if (mode === 'nuevo') setF({ rs: 'Transportes Andes Sur SpA', rut: '76.884.210-3', contact: 'Pedro Molina', email: 'pagos@andessur.cl' }); setErr({}); }} />
            <Field label="Factura" error={err.inv}>
              <select className="input" value={inv} onChange={(e) => { setInv(e.target.value); setAmount(''); }}>
                {avail.map((i) => <option key={i.id} value={i.id}>{i.id} · {short(i.payer)} · {clp(freeAmount(i, me, d))} · vence {i.due}</option>)}
              </select>
            </Field>
            <div className="field"><label>A quién le transfieres</label>
              <div className="stack" style={{ gap: 8 }}>{opts.map(([k, t, sub]) => <RadioCard key={k} on={mode === k} title={t} text={sub} onClick={() => { setMode(k); setErr({}); }} />)}</div>
            </div>
            {mode === 'red' && (
              <Field label="Proveedor" error={err.to}>
                <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>
                  {dests.map((x) => <option key={x} value={x}>{x} · {rutOf(x)}</option>)}
                </select>
              </Field>
            )}
            {mode !== 'red' && (
              <div className="grid2">
                <Field label="Razón social" hint="Como figura en el SII." error={err.rs}><input className="input" placeholder="Transportes Cordillera SpA" value={f.rs} onChange={(e) => setF({ ...f, rs: e.target.value })} /></Field>
                <Field label="RUT" error={err.rut}><input className="input" placeholder="76.993.110-2" value={f.rut} onChange={(e) => setF({ ...f, rut: mask.rut(e.target.value) })} /></Field>
                {mode === 'nuevo' && <Field label="Nombre del contacto" error={err.contact}><input className="input" placeholder="Marcela Ríos" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>}
                {mode === 'nuevo' && <Field label="Correo" hint="Le llega la invitación para registrarse." error={err.email}><input className="input" placeholder="pagos@empresa.cl" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>}
              </div>
            )}
            <div className="grid2">
              <Field label="Monto a transferir" hint={`Disponible para transferir: ${clp(free)}`} error={err.amount || (over ? `Puedes transferir hasta ${clp(free)}.` : undefined)}>
                <input className="input mono" inputMode="numeric" placeholder="$0" value={mask.money(amount)} onChange={(e) => setAmount(mask.money(e.target.value))} aria-invalid={over} />
              </Field>
              <Field label="Referencia (opcional)" hint="La ve quien recibe."><input className="input" placeholder="Pago OC 4471" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
            </div>
          </div>
        </Card>
        <Card title="Resumen">
          <KV k="Transfieres" v={n && !over ? clp(n) : '—'} />
          <KV k={`Te queda de ${inv}`} v={n && !over ? clp(free - n) : '—'} />
          <KV k="Comisión" v="Sin comisión" />
          <KV k="Recibe" v={mode === 'nuevo' ? `${recipient} (por registrarse)` : recipient || '—'} />
          <KV k="Cobra al vencimiento" v={cur?.due} />
          <button className="btn primary block" style={{ marginTop: 12 }} onClick={check}>{mode === 'nuevo' ? 'Enviar invitación y transferir' : 'Continuar'}</button>
          <div className="muted small" style={{ marginTop: 12 }}>{mode === 'nuevo' ? 'Se ejecuta sola cuando el banco apruebe su registro. Si lo rechaza, la transferencia se cancela y la parte vuelve a ti.' : 'Si es la primera vez que se opera la factura, se cede en el SII y el banco verifica la cesión antes de completar la transferencia.'}</div>
        </Card>
      </div>
      {confirm && (
        <Dialog title={`¿Transferir ${clp(n)} a ${short(recipient)}?`} desc="Una vez enviada no se puede cancelar. Si la cesión de la factura no se concreta, la transferencia se cancela entera." onClose={() => setConfirm(false)}
          actions={<><button className="btn secondary" onClick={() => setConfirm(false)}>Cancelar</button><button className="btn primary" onClick={send}>Transferir</button></>}>
          <div className="soft">
            <KV k={`${inv} · ${cur ? short(cur.payer) : ''}`} v={clp(n)} />
            <KV k="Comisión" v="Sin comisión" />
            <KV k={`Te queda de ${inv}`} v={clp(free - n)} />
            <KV k="Recibe" v={`${recipient}${mode === 'red' ? ' · ' + (rutOf(to) ?? '') : ' · ' + f.rut}`} />
          </div>
        </Dialog>
      )}
    </>
  );
}

function Red() {
  const { d, me, update, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ rs: '', rut: '', contact: '', email: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const payers = [...new Set(d.invoices.filter((i) => visibleIn(d)(i, me)).map((i) => i.payer))];
  const mineC = d.connections.filter((c) => c.from === me || c.to === me);
  const invited = d.participants.filter((p) => p.invitedBy.startsWith(short(me)) && !p.pendingTransfer);
  const rutOf = (n: string) => d.participants.find((p) => p.name === n)?.rut ?? '—';
  const otherOf = (c: (typeof mineC)[number]) => (c.from === me ? c.to : c.from);
  const tc = useTable(mineC, { text: (c) => otherOf(c) + ' ' + rutOf(otherOf(c)), noSort: true });
  const send = () => {
    const e: Record<string, string> = {};
    if (!f.rs.trim()) e.rs = 'Escribe la razón social.';
    if (!RUT_RE.test(f.rut.trim())) e.rut = 'Revisa el RUT. Ejemplo: 76.884.210-3';
    else if (d.participants.some((p) => p.rut === f.rut.trim())) e.rut = 'Esa empresa ya está en Passa: le puedes transferir con su RUT.';
    if (!f.contact.trim()) e.contact = 'Escribe el nombre del contacto.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Revisa el correo. Ejemplo: pagos@empresa.cl';
    setErr(e);
    if (Object.keys(e).length) return;
    update((x) => x.participants.push({ name: f.rs.trim(), rut: f.rut.trim(), role: 'Proveedor', invitedBy: short(me), contact: f.contact.trim(), email: f.email.trim(), since: '—', invitedAt: TODAY, sent: '—', status: 'invitado', expires: 'en 7 días', commission: 1 }));
    toast('Invitaste a ' + f.rs.trim(), 'Le llegó un correo para registrarse. El banco aprueba el registro.');
    setOpen(false); setF({ rs: '', rut: '', contact: '', email: '' });
  };
  return (
    <>
      <PageHead title="Mi red" sub="Con quién operas en Passa." actions={<button className="btn secondary" onClick={() => setOpen(true)}>Invitar proveedor</button>} />
      <div className="stack">
        <Card title="Grandes pagadores" pad={false}>
          <table>
            <thead><tr><th>Empresa</th><th className="right">Facturas activas</th><th>Estado</th></tr></thead>
            <tbody>{payers.map((p) => <tr key={p}><td><div style={{ fontWeight: 500 }}>{p}</div><div className="sub">{rutOf(p)}</div></td><td className="right mono">{d.invoices.filter((i) => i.payer === p && visibleIn(d)(i, me) && i.status === 'vigente').length}</td><td><Badge tone="ok">Activo</Badge></td></tr>)}</tbody>
          </table>
        </Card>
        <Card title="Proveedores conectados" sub="A quién ya le transferiste o quién te transfirió. Para sumar a otro, transfiérele con su razón social y RUT." pad={false}>
          {mineC.length ? (<>
            <div style={{ padding: '0 16px' }}><Toolbar q={tc.q} setQ={tc.setQ} placeholder="Busca por empresa o RUT" active={tc.active} onClear={tc.clear} count={plural(tc.filtered.length, 'proveedor', 'proveedores')} /></div>
            <table>
              <thead><tr><th>Empresa</th><th>Desde</th><th>Cómo se conectaron</th></tr></thead>
              <tbody>{tc.filtered.map((c) => { const other = otherOf(c); return <tr key={c.id}><td><div style={{ fontWeight: 500 }}>{other}</div><div className="sub">{rutOf(other)}</div></td><td className="mono">{c.date}</td><td>{c.ref}</td></tr>; })}</tbody>
            </table>
            {!tc.filtered.length && <NoResults onClear={tc.clear} />}
          </>) : <Empty icon={<Network size={18} />} title="Todavía no tienes proveedores conectados" text="Cuando le transfieras a otro proveedor, quedan conectados." />}
        </Card>
        {invited.length > 0 && (
          <Card title="Invitaste" pad={false}>
            <table><thead><tr><th>Empresa</th><th>Invitada el</th><th>Estado</th></tr></thead>
              <tbody>{invited.map((p) => <tr key={p.name}><td><div style={{ fontWeight: 500 }}>{p.name}</div><div className="sub">{p.rut}</div></td><td className="mono">{p.invitedAt}</td><td><Badge tone={p.status === 'aprobado' ? 'ok' : p.status === 'rechazado' ? 'err' : 'info'}>{p.status === 'aprobado' ? 'Aprobado' : p.status === 'rechazado' ? 'No aprobado' : p.status === 'por_aprobar' ? 'En revisión del banco' : 'Invitación enviada'}</Badge></td></tr>)}</tbody></table>
          </Card>
        )}
      </div>
      {open && (
        <Dialog title="Invitar proveedor" desc="Le llega un correo para registrarse, sin que le transfieras nada todavía. El banco aprueba el registro." onClose={() => setOpen(false)}
          actions={<><button className="btn secondary" onClick={() => setOpen(false)}>Cancelar</button><button className="btn primary" onClick={send}>Enviar invitación</button></>}>
          <DemoFill onClick={() => { setF({ rs: 'Transportes Andes Sur SpA', rut: '76.884.210-3', contact: 'Pedro Molina', email: 'pagos@andessur.cl' }); setErr({}); }} />
          <Field label="Razón social" error={err.rs}><input className="input" value={f.rs} onChange={(e) => setF({ ...f, rs: e.target.value })} placeholder="Transportes Andes Sur SpA" /></Field>
          <Field label="RUT" error={err.rut}><input className="input" value={f.rut} onChange={(e) => setF({ ...f, rut: mask.rut(e.target.value) })} placeholder="76.884.210-3" /></Field>
          <Field label="Nombre del contacto" error={err.contact}><input className="input" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="Pedro Molina" /></Field>
          <Field label="Correo" error={err.email}><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="pagos@empresa.cl" /></Field>
        </Dialog>
      )}
    </>
  );
}

// Mi cuenta del proveedor: ahí está la cuenta donde el banco le paga. En la POC 1 no se edita.
function MiCuenta() {
  const { d, me } = useApp();
  const p = d.participants.find((x) => x.name === me);
  const email = me === EMBA ? 'finanzas@embalajesdelsur.cl' : p?.email;
  return (
    <>
      <PageHead title="Mi cuenta" sub="Los datos de tu empresa en Passa." />
      <div className="two split">
        <Card title="Empresa">
          <KV k="Razón social" v={me} /><KV k="RUT" v={p?.rut ?? '—'} /><KV k="Correo" v={email ?? '—'} />
        </Card>
        <Card title="Cuenta para recibir pagos" sub="Ahí te paga el banco las anticipaciones y lo que te corresponde al vencimiento.">
          <KV k="Banco" v={acctOf(me).bank} /><KV k="Cuenta corriente" v={acctOf(me).last} />
          <div className="muted small" style={{ marginTop: 8 }}>En la POC 1 estos datos no se editan desde acá.</div>
        </Card>
      </div>
    </>
  );
}

export function blockedReason(i: Invoice, me: string, d: Data) {
  if (i.status === 'liquidada') return 'Ya se cobró: no se puede anticipar ni transferir.';
  if (i.status === 'reparto') return 'El gran pagador ya pagó: el banco está repartiendo el pago.';
  if (i.status === 'atrasada') return 'Venció y el banco todavía no registró el pago: ya no se puede anticipar ni transferir.';
  if (i.status === 'no_operada') return 'Pasó el cierre para operar: la cobras directo.';
  const mine = i.parts.filter((p) => p.owner === me);
  const adv = mine.map((p) => d.advances.find((a) => a.id === p.advanceId)).find(Boolean);
  if (adv) return adv.status === 'pagada' ? `Ya la anticipaste (${adv.id}).` : `Ya está en la anticipación ${adv.id}.`;
  if (!mine.length && i.parts.some((p) => p.owner === 'Banco' && p.from === me)) return 'Ya la anticipaste.';
  if (mine.some((p) => p.how === 'transferencia' && pendingTransfer(d, p.transferId))) return 'El banco está verificando la cesión: cuando termine la puedes usar.';
  if (daysTo(i.due) <= d.conditions.closeDays) return `Está dentro del cierre para operar (${d.conditions.closeDays} días hábiles antes del vencimiento).`;
  return 'No te queda saldo disponible en esta factura.';
}
