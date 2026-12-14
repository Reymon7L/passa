import React, { useState } from 'react';
import { CheckCircle2, Zap, FileText, FileSignature, PanelLeftClose, PanelLeftOpen, House, Users, SlidersHorizontal, UserCog, Briefcase, History } from 'lucide-react';
import { useApp } from '../store';
import { type Data, type Invoice, type Advance, TODAY, TODAY_LONG, clp, pct, rel, daysTo, short, limitOf, CONS, FERRE, EMBA, RETAIL, acctOf, addLog } from '../data';
import { ADV_BANK, CESSION, cessionToneBank, type Tone } from '../labels';
import { Badge, Tabs, Dialog, Alert, Stat, Empty, PageHead, Card, KV, SelBar, Upload as UploadBox, RadioCard, Field, Toolbar, MultiSelect, NoResults, useTable, Tip, useConfirm, DemoFill } from '../ui';
import NotFound from './NotFound';
import Ayuda from './Ayuda';
import { splitPage, plural } from './Proveedor';
import { Participantes, RevisarAlta, Condiciones, Usuarios } from './BancoRed';

export function counts(d: Data) {
  const adv = d.advances.filter((a) => a.status === 'por_aprobar').length;
  const pay = d.advances.filter((a) => a.status === 'por_pagar').length;
  const ces = d.invoices.filter((i) => i.cession === 'en_curso').length;
  const cob = d.invoices.filter((i) => i.status === 'atrasada').length;
  const rep = d.invoices.filter((i) => i.status === 'reparto').length;
  const alt = d.participants.filter((p) => p.status === 'por_aprobar').length;
  return { adv, pay, ces, cob, rep, fac: cob + rep, alt };
}

export default function Banco() {
  const { d, page, go } = useApp();
  const [name, arg] = splitPage(page);
  const c = counts(d);
  const nav: (string | [string, string, React.ReactNode, number?])[] = [
    ['inicio', 'Inicio', <House size={16} />],
    'Operación',
    ['facturas', 'Facturas', <FileText size={16} />, c.fac],
    ['anticipaciones', 'Anticipaciones', <Zap size={16} />, c.adv + c.pay],
    ['cesiones', 'Cesiones', <FileSignature size={16} />, c.ces],
    ['cartera', 'Cartera', <Briefcase size={16} />],
    'Red',
    ['participantes', 'Participantes', <Users size={16} />, c.alt],
    'Configuración',
    ['condiciones', 'Condiciones', <SlidersHorizontal size={16} />],
    ['historial', 'Historial', <History size={16} />],
    ['usuarios', 'Usuarios', <UserCog size={16} />],
  ];
  const alias: Record<string, string> = { anticipacion: 'anticipaciones', pagar: 'anticipaciones', factura: 'facturas', reparto: 'facturas', planilla: 'facturas', revisar: 'facturas', cesion: 'cesiones', alta: 'participantes' };
  const cur = alias[name] ?? name;
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '')}>
      <nav className="side" aria-label="Menú del banco">
        <button className="side-toggle" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? 'Abrir menú' : 'Cerrar menú'} aria-expanded={!collapsed} title={collapsed ? 'Abrir menú' : undefined}>
          {collapsed ? <PanelLeftOpen size={16} /> : <><PanelLeftClose size={16} /><span>Cerrar menú</span></>}
        </button>
        {nav.map((n) => typeof n === 'string' ? (collapsed ? <hr key={n} className="side-sep" /> : <div key={n} className="group">{n}</div>) : (
          <button key={n[0]} className={'side-item' + (cur === n[0] ? ' on' : '')} aria-current={cur === n[0] ? 'page' : undefined} aria-label={collapsed ? n[1] + (n[3] ? `, ${n[3]} pendientes` : '') : undefined} data-tip={collapsed ? n[1] : undefined} onClick={() => go(n[0])}>
            <span className="side-ic">{n[2]}{collapsed && !!n[3] && <span className="count dot-count">{n[3]}</span>}</span>
            <span className="grow side-label">{n[1]}</span>
            {!!n[3] && <span className="count side-count">{n[3]}</span>}
          </button>
        ))}
      </nav>
      <main className="main">
        {name === 'inicio' ? <Inicio /> :
          name === 'facturas' ? <Facturas key={page} tab={arg} /> :
          name === 'factura' ? <FacturaBanco id={arg} /> :
          name === 'planilla' ? <Planilla /> :
          name === 'revisar' ? <Revisar /> :
          name === 'reparto' ? <Reparto id={arg} /> :
          name === 'anticipaciones' ? <Anticipaciones key={page} /> :
          name === 'anticipacion' ? <Decidir id={arg} /> :
          name === 'pagar' ? <Pagar id={arg} /> :
          name === 'cesiones' ? <Cesiones key={page} pend={arg === 'pendientes'} /> :
          name === 'cesion' ? <VerificarCesion id={arg} /> :
          name === 'cartera' ? <Cartera /> :
          name === 'participantes' ? <Participantes key={page} tab={arg} /> :
          name === 'alta' ? <RevisarAlta name={arg} /> :
          name === 'condiciones' ? <Condiciones key={page} tab={arg} /> :
          name === 'historial' ? <Historial /> :
          name === 'usuarios' ? <Usuarios /> : name === 'ayuda' ? <Ayuda /> : <NotFound />}
      </main>
    </div>
  );
}

function Inicio() {
  const { d, go } = useApp();
  const c = counts(d);
  const paid = d.advances.filter((a) => a.status === 'pagada' || a.status === 'por_pagar' || a.status === 'falta_cesion');
  const used = d.limits.reduce((s, l) => s + l.used, 0), lim = d.limits.reduce((s, l) => s + l.limit, 0);
  const ceded = d.invoices.filter((i) => i.status === 'vigente' && i.cession === 'cedida');
  const late = d.invoices.filter((i) => i.status === 'atrasada');
  const repartos = d.invoices.filter((i) => i.status === 'reparto');
  const firstAdv = d.advances.find((a) => a.status === 'por_aprobar');
  const todo: [number, string, string, string, string, string][] = [
    [c.adv, 'solicitud de anticipación por decidir', 'solicitudes de anticipación por decidir', firstAdv ? `La primera expira ${firstAdv.deadline}` : '', 'Revisar', 'anticipaciones:por_aprobar'],
    [c.ces, 'cesión por verificar', 'cesiones por verificar', 'El proveedor cedió la factura en el SII: verifica que se hizo', 'Verificar', 'cesiones:pendientes'],
    [c.pay, 'anticipación por pagar', 'anticipaciones por pagar', 'Aprobadas y con la cesión verificada: págalas en el día', 'Pagar', 'anticipaciones:por_pagar'],
    [c.alt, 'registro por aprobar', 'registros por aprobar', 'Proveedores que completaron sus datos', 'Revisar', 'participantes:aprobar'],
    [late.length, 'pago al vencimiento sin confirmar', 'pagos al vencimiento sin confirmar', late[0] ? `${late[0].id} · venció el ${late[0].due}` : '', 'Confirmar', 'facturas:atrasadas'],
    [repartos.length, 'reparto pendiente', 'repartos pendientes', repartos[0] ? `${repartos[0].id} · descarga el archivo y paga a cada dueño` : '', 'Repartir', repartos[0] ? 'reparto:' + repartos[0].id : 'facturas:repartos'],
  ];
  const pending = todo.filter((t) => t[0] > 0);
  const openAdv = d.advances.filter((a) => ['pagada', 'por_pagar', 'falta_cesion'].includes(a.status) && d.invoices.find((i) => i.id === a.invoiceId)?.status !== 'liquidada');
  const exposure = [...new Set(openAdv.map((a) => a.supplier))].map((s) => [s, openAdv.filter((a) => a.supplier === s).reduce((x, a) => x + a.amount, 0), openAdv.filter((a) => a.supplier === s).length] as [string, number, number]).sort((x, y) => y[1] - x[1]);
  return (
    <>
      <PageHead title="Inicio" sub={TODAY_LONG} actions={<button className="btn primary" onClick={() => go('planilla')}>Cargar facturas</button>} />
      <div className="stats mb-6 three">
        <Stat label="Anticipado en diciembre" value={clp(paid.reduce((s, a) => s + a.amount, 0))} detail={plural(paid.length, 'anticipación', 'anticipaciones')} />
        <Stat label="Crédito usado" value={clp(used)} detail={`${Math.round((used / lim) * 100)} % de lo asignado a grandes pagadores`} />
        <Stat label="Facturas cedidas vigentes" value={clp(ceded.reduce((s, i) => s + i.amount, 0))} detail={plural(ceded.length, 'factura', 'facturas')} />
      </div>
      <div className="two">
        <Card title="Esperan tu decisión" pad={false}>
          {pending.length ? pending.map(([n, one, many, sub, cta, to]) => (
            <div key={many} className="todo">
              <div><div style={{ fontWeight: 500 }}>{n} {n === 1 ? one : many}</div><div className="muted small">{sub}</div></div>
              <button className="btn secondary sm" onClick={() => go(to)}>{cta}</button>
            </div>
          )) : <Empty icon={<CheckCircle2 size={18} />} title="Estás al día" text="No hay registros, cesiones ni solicitudes de anticipación esperando tu decisión." />}
        </Card>
        <div className="stack">
          <Card title="Límite de crédito por gran pagador" actions={<button className="link small" onClick={() => go('condiciones:limites')}>Editar límites</button>}>
            {[...d.limits].sort((a, b) => b.used / b.limit - a.used / a.limit).slice(0, 5).map((l) => (
              <div key={l.payer} style={{ marginBottom: 12 }}>
                <div className="between"><span style={{ fontWeight: 500 }}>{l.payer}</span><span className="muted">{clp(l.used)} de {clp(l.limit)}</span></div>
                <div className={'progress' + (l.used / l.limit > 0.9 ? ' warn' : '')} style={{ marginTop: 6 }}><div style={{ width: Math.min(100, (l.used / l.limit) * 100) + '%' }} /></div>
                <div className="sub" style={{ marginTop: 4 }}>Disponible: {clp(l.limit - l.used)}</div>
              </div>
            ))}
          </Card>
          <Card title="Saldo por proveedor" sub="Anticipado y todavía sin cobrar al gran pagador." pad={false} actions={<button className="link small" style={{ whiteSpace: 'nowrap' }} onClick={() => go('cartera')}>Ver cartera</button>}>
            {exposure.length ? (
              <table>
                <thead><tr><th>Proveedor</th><th className="right">Sin cobrar</th><th className="right">Anticipaciones</th></tr></thead>
                <tbody>{exposure.slice(0, 5).map(([s, amt, n]) => <tr key={s}><td>{s}</td><td className="right mono">{clp(amt)}</td><td className="right mono">{n}</td></tr>)}</tbody>
              </table>
            ) : <Empty icon={<CheckCircle2 size={18} />} title="Sin saldo anticipado" text="Cuando apruebes una anticipación, aparece acá hasta que el gran pagador pague la factura." />}
          </Card>
        </div>
      </div>
    </>
  );
}

// Estado de una factura para el banco (amarillo = el banco tiene que hacer algo)
const INV_WHY = (i: Invoice) => i.status === 'atrasada' ? 'Venció sin pago registrado. Confirma el pago cuando el gran pagador te pague.' : i.status === 'reparto' ? 'El gran pagador pagó. Descarga el archivo y reparte el pago.' : i.status === 'liquidada' ? 'Ya está liquidada.' : i.status === 'no_operada' ? 'Pasó el cierre para operar sin que se anticipe ni transfiera: se cobra fuera de Passa.' : 'Vigente hasta el vencimiento.';
const ADV_WHY: Partial<Record<string, string>> = { falta_cesion: 'Ya la aprobaste. Falta que el proveedor ceda la factura y que verifiques la cesión.', por_pagar: 'Ya la aprobaste. Págala desde su detalle.', pagada: 'Ya la pagaste.', rechazada: 'La rechazaste.', rechazada_cesion: 'Se rechazó porque la cesión no se concretó.', expirada: 'Venció el plazo para decidir.' };
function bankInvStatus(i: Invoice): [string, Tone] {
  switch (i.status) {
    case 'reparto': return ['Reparto pendiente', 'warn'];
    case 'atrasada': return ['Atrasada', 'err'];
    case 'liquidada': return ['Liquidada', 'ok'];
    case 'no_operada': return ['No operada en Passa', 'neutral'];
    default: return i.cession === 'cedida' ? ['Cedida · por cobrar', 'info'] : i.cession === 'en_curso' ? ['Cesión por verificar', 'warn'] : ['Vigente', 'ok'];
  }
}
const FAC_ROUTE: Record<string, string[]> = { repartos: ['Reparto pendiente'], atrasadas: ['Atrasada'] };
const FAC_ORDER = ['Atrasada', 'Reparto pendiente', 'Cesión por verificar', 'Vigente', 'Cedida · por cobrar', 'Liquidada', 'No operada en Passa'];

function Facturas({ tab: initial }: { tab: string }) {
  const { d, go } = useApp();
  const [pay, setPay] = useState<string | null>(null);
  const all = d.invoices;
  const t = useTable(all, { text: (i) => [i.id, i.payer, i.supplier, String(i.amount)].join(' '), status: (i) => bankInvStatus(i)[0], statusOrder: FAC_ORDER, initial: FAC_ROUTE[initial] });
  const list = [...t.filtered].sort((a, b) => FAC_ORDER.indexOf(bankInvStatus(a)[0]) - FAC_ORDER.indexOf(bankInvStatus(b)[0]));
  const cnt = (st: string) => all.filter((i) => i.status === st);
  const amount = (xs: Invoice[]) => clp(xs.reduce((s, i) => s + i.amount, 0));
  return (
    <>
      <PageHead title="Facturas" sub="Las cuentas por cobrar que cargaste, de la carga a la liquidación. Cargar una factura no usa límite." actions={<button className="btn primary" onClick={() => go('planilla')}>Cargar facturas</button>} />
      <div className="stats mb-6">
        <Stat label="Vigentes" value={amount(cnt('vigente'))} detail={plural(cnt('vigente').length, 'factura', 'facturas')} {...t.only(['Vigente', 'Cedida · por cobrar', 'Cesión por verificar'].filter((x) => t.options.some((o) => o.v === x)))} />
        <Stat label="Atrasadas" value={amount(cnt('atrasada'))} detail={`${cnt('atrasada').length} · confirma el pago cuando llegue`} {...t.only(['Atrasada'])} />
        <Stat label="Repartos pendientes" value={amount(cnt('reparto'))} detail={plural(cnt('reparto').length, 'factura pagada', 'facturas pagadas')} {...t.only(['Reparto pendiente'])} />
        <Stat label="Liquidadas" value={amount(cnt('liquidada'))} detail={plural(cnt('liquidada').length, 'factura', 'facturas')} {...t.only(['Liquidada'])} />
      </div>
      <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por factura, gran pagador o proveedor" active={t.active} onClear={t.clear} count={plural(list.length, 'factura', 'facturas')}>
        <MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} />
      </Toolbar>
      <div className="tbl">
        <table>
          <thead><tr>
            <th style={{ width: 44 }} /><th>Factura</th><th>Gran pagador · proveedor</th><th className="right">Monto</th><th>Vence</th><th>Estado</th><th />
          </tr></thead>
          <tbody>
            {list.map((i) => {
              const [label, tone] = bankInvStatus(i);
              return (
                <tr key={i.id} className="click" onClick={() => go(i.status === 'reparto' ? 'reparto:' + i.id : 'factura:' + i.id)}>
                  <td onClick={(e) => e.stopPropagation()}><Tip text={INV_WHY(i)} /></td>
                  <td style={{ fontWeight: 500 }}>{i.id}<div className="sub">Cargada el {i.uploaded}</div></td>
                  <td>{short(i.payer)}<div className="sub">{short(i.supplier)}</div></td>
                  <td className="right mono">{clp(i.amount)}</td>
                  <td className="mono">{i.due}<div className="sub">{rel(i.due)}</div></td>
                  <td><Badge tone={tone}>{label}</Badge></td>
                  <td className="right" onClick={(e) => e.stopPropagation()}>
                    {i.status === 'atrasada' && <button className="btn secondary sm" onClick={() => setPay(i.id)}>Confirmar pago</button>}
                    {i.status === 'reparto' && <button className="btn secondary sm" onClick={() => go('reparto:' + i.id)}>Repartir</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && (t.active ? <NoResults onClear={t.clear} /> : <Empty icon={<CheckCircle2 size={18} />} title="Todavía no hay facturas" text="Cuando cargues una planilla, aparecen acá." />)}
      </div>
      {pay && <ConfirmarPago id={pay} onClose={() => setPay(null)} />}
    </>
  );
}

// Planilla de carga (Input - Nómina para indexa). Cargar es aprobar.
const ROWS = [
  { id: 'F 2301', payer: CONS, sup: FERRE, amount: 120000, due: '15/03/2027', row: 1, type: '33', err: '' },
  { id: 'F 2302', payer: CONS, sup: EMBA, amount: 84000, due: '20/03/2027', row: 2, type: '33', err: '' },
  { id: 'R 0390', payer: RETAIL, sup: FERRE, amount: 280000, due: '30/03/2027', row: 3, type: '33', err: '' },
  { id: 'F 2304', payer: CONS, sup: FERRE, amount: 60000, due: '15/03/2027', row: 4, type: '30', err: 'Tipo de documento 30: queda fuera de la POC 1' },
  { id: 'F 2305', payer: CONS, sup: 'Servicios Eléctricos Biobío Ltda.', amount: 150000, due: '30/03/2027', row: 5, type: '33', err: 'El proveedor no está aprobado en Passa' },
  { id: 'F 2306', payer: CONS, sup: FERRE, amount: 45000, due: '04/12/2026', row: 6, type: '33', err: 'Vence dentro del cierre para operar' },
  { id: 'F 2252', payer: CONS, sup: FERRE, amount: 95000, due: '15/01/2027', row: 7, type: '33', err: 'Ya está cargada' },
];

function Planilla() {
  const { go, toast } = useApp();
  const [files, setFiles] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: 'Cargar facturas' }]} title="Cargar facturas" sub="Sube la planilla con las facturas que los grandes pagadores ya aceptaron. Al confirmar la carga, cada proveedor las ve disponibles." />
      <div className="two split">
        <Card title="Planilla">
          <div className="stack">
            <Field label="Archivo .xlsx o .csv">
              <UploadBox label="Arrastra la planilla o elige desde tu equipo" hint="En la demo se carga una planilla de ejemplo." files={files} onAdd={(f) => setFiles([f])} sample="nomina-diciembre.xlsx" multiple={false} />
              {tried && !files.length && <span className="err-text">Sube la planilla para revisarla.</span>}
            </Field>
            <DemoFill onClick={() => setFiles(['nomina-diciembre.xlsx'])} />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn secondary" onClick={() => go('facturas')}>Cancelar</button>
              <button className="btn primary" onClick={() => (files.length ? go('revisar') : setTried(true))}>Revisar planilla</button>
            </div>
          </div>
        </Card>
        <Card title="Columnas de la planilla">
          <div className="stack" style={{ gap: 12 }}>
            <div className="muted small">Una fila por factura, según el modelo de entrada de BCI:</div>
            <ul className="cols-list">{['RUT y dígito verificador del pagador', 'Nombre del pagador', 'RUT y dígito verificador del proveedor', 'Razón social del proveedor', 'Tipo de documento (33: con cesión)', 'Número de la factura', 'Fecha del documento', 'Fecha de pago (es el vencimiento)', 'Monto'].map((c) => <li key={c}>{c}</li>)}</ul>
            <div className="muted small">Quedan fuera, con su motivo, las filas que no son tipo 33, las de proveedores no aprobados, las que vencen dentro del cierre para operar y las que ya están cargadas.</div>
            <button className="btn secondary sm" style={{ alignSelf: 'flex-start' }} onClick={() => toast('Descargaste la planilla modelo', 'nomina-modelo.xlsx')}>Descargar planilla modelo</button>
          </div>
        </Card>
      </div>
    </>
  );
}

function Revisar() {
  const { d, go, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const isDup = (id: string) => d.invoices.some((i) => i.id === id);
  const errOf = (r: (typeof ROWS)[number]) => r.err || (isDup(r.id) ? 'Ya está cargada' : '');
  const ok = ROWS.filter((r) => !errOf(r));
  const out = ROWS.filter((r) => errOf(r));
  const tot = (xs: typeof ROWS) => xs.reduce((a, b) => a + b.amount, 0);
  const t = useTable(ROWS, { text: (r) => [r.id, r.sup, r.payer, errOf(r)].join(' '), status: (r) => (errOf(r) ? 'Queda fuera' : 'Lista para cargar'), statusOrder: ['Lista para cargar', 'Queda fuera'] });
  const sups = new Set(ok.map((r) => r.sup)).size;
  const send = () => {
    update((x) => {
      for (const r of ok) x.invoices.unshift({ id: r.id, payer: r.payer, supplier: r.sup, amount: r.amount, issued: TODAY, due: r.due, uploaded: TODAY, status: 'vigente', cession: 'sin_ceder', doc: r.id.replace(' ', '') + '.xml', parts: [{ owner: r.sup, amount: r.amount, how: 'emisor' }] });
      addLog(x, 'Cargó una planilla', `nomina-diciembre.xlsx · ${plural(ok.length, 'factura', 'facturas')}`);
    });
    toast(`Cargaste ${plural(ok.length, 'factura', 'facturas')}`, `Ya están disponibles. Le avisamos a ${plural(sups, 'proveedor', 'proveedores')} por correo, uno por proveedor.`);
    go('facturas');
  };
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: 'Revisar planilla' }]} title="Revisar planilla"
        sub={`nomina-diciembre.xlsx · ${ROWS.length} filas. Revisa qué entra antes de confirmar la carga.`}
        actions={<><button className="btn secondary" onClick={() => go('planilla')}>Subir otra planilla</button><button className="btn primary" disabled={!ok.length} title={ok.length ? '' : 'Estas facturas ya están cargadas'} onClick={() => ask({ title: `¿Cargar ${plural(ok.length, 'factura', 'facturas')}?`, cta: 'Confirmar carga', text: <>Por {clp(tot(ok))}. Cargar es aprobar: cada proveedor ve sus facturas disponibles y le avisamos por correo.</>, impact: out.length ? `${plural(out.length, 'fila queda', 'filas quedan')} fuera. Cargar facturas no usa el límite de crédito.` : 'Cargar facturas no usa el límite de crédito.', onOk: send })}>Confirmar carga</button></>} />
      <div className="stack">
        <div className="stats two-col">
          <Stat label="Se van a cargar" value={clp(tot(ok))} detail={plural(ok.length, 'factura', 'facturas')} {...(ok.length ? t.only(['Lista para cargar']) : {})} />
          <Stat label="Quedan fuera" value={clp(tot(out))} detail={`${plural(out.length, 'fila', 'filas')} · mira el motivo en la tabla`} {...(out.length ? t.only(['Queda fuera']) : {})} />
        </div>
        {!ok.length && <Alert title="Ya cargaste estas facturas">Sube otra planilla para cargar facturas nuevas.</Alert>}
        <div>
          <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por factura, proveedor o motivo" active={t.active} onClear={t.clear} count={plural(t.filtered.length, 'fila', 'filas')}><MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} /></Toolbar>
          <div className="tbl">
            <table>
              <thead><tr><th>Factura</th><th>Gran pagador · proveedor</th><th className="right">Monto</th><th>Fecha de pago</th><th>Tipo</th><th>Estado</th></tr></thead>
              <tbody>
                {t.filtered.map((r) => (
                  <tr key={r.id}>
                    <td><div style={{ fontWeight: 500 }}>{r.id}</div><div className="sub">fila {r.row}</div></td><td>{short(r.payer)}<div className="sub">{short(r.sup)}</div></td><td className="right mono">{clp(r.amount)}</td><td className="mono">{r.due}</td><td>{r.type}</td>
                    <td>{errOf(r) ? <><Badge tone="err">Queda fuera</Badge><div className="sub">{errOf(r)}</div></> : <Badge tone="ok">Lista para cargar</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!t.filtered.length && <NoResults onClear={t.clear} />}
          </div>
        </div>
      </div>
      {confirmEl}
    </>
  );
}

// El pago al vencimiento lo confirma solo el banco, con un botón. Libera el límite.
function confirmPayment(x: Data, id: string) {
  const v = x.invoices.find((y) => y.id === id)!;
  v.status = 'reparto'; v.paidAt = TODAY;
  for (const a of x.advances) if (a.invoiceId === id && ['pagada', 'por_pagar', 'falta_cesion'].includes(a.status)) { const l = x.limits.find((q) => q.payer === a.payer); if (l) l.used = Math.max(0, l.used - a.amount); }
  addLog(x, 'Confirmó el pago al vencimiento', `${id} · ${short(v.payer)}`);
}

function ConfirmarPago({ id, onClose }: { id: string; onClose: () => void }) {
  const { d, go, update, toast } = useApp();
  const i = d.invoices.find((x) => x.id === id)!;
  const owners = new Set(i.parts.map((p) => p.owner)).size;
  return (
    <Dialog title={`¿Confirmar el pago de ${id}?`} desc={`Confirmas que ${short(i.payer)} te pagó ${clp(i.amount)}, el valor nominal de la factura.`} onClose={onClose}
      actions={<><button className="btn secondary" onClick={onClose}>Cancelar</button><button className="btn primary" onClick={() => { update((x) => confirmPayment(x, id)); toast(`Confirmaste el pago de ${id}`, `Quedó Pagada y se liberó el límite. Les avisamos a ${plural(owners, 'dueño', 'dueños')} cuánto le corresponde a cada uno.`); onClose(); go('reparto:' + id); }}>Confirmar pago</button></>}>
      <div className="soft"><KV k="Monto" v={clp(i.amount)} /><KV k="Vencimiento" v={i.due} /><KV k="Dueños" v={owners} /></div>
      <div className="muted small">Sin comprobantes: queda en el historial con tu usuario. Después, reparte el pago entre los dueños.</div>
    </Dialog>
  );
}

function FacturaBanco({ id }: { id: string }) {
  const { d, go } = useApp();
  const [pay, setPay] = useState(false);
  const i = d.invoices.find((x) => x.id === id);
  if (!i) return <NotFound />;
  const payer = d.participants.find((p) => p.name === i.payer);
  const sup = d.participants.find((p) => p.name === i.supplier);
  const [label, tone] = bankInvStatus(i);
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: i.id }]} title={<span className="row" style={{ gap: 12 }}>Factura {i.id} <Badge tone={tone}>{label}</Badge></span>}
        sub={`Cargada el ${i.uploaded} a nombre de ${short(i.supplier)}`}
        actions={i.status === 'atrasada' ? <button className="btn primary" onClick={() => setPay(true)}>Confirmar pago</button> : i.status === 'reparto' ? <button className="btn primary" onClick={() => go('reparto:' + id)}>Repartir</button> : null} />
      <div className="stack">
        {i.status === 'atrasada' && <Alert tone="err" title="Venció sin pago registrado">Queda marcada como atrasada, sin multas ni otras reglas. Cuando {short(i.payer)} pague, confirma el pago.</Alert>}
        <div className="two">
          <Card title="Datos cargados">
            <KV k="Gran pagador" v={`${i.payer} · ${payer?.rut ?? ''}`} />
            <KV k="Proveedor" v={`${i.supplier} · ${sup?.rut ?? ''}`} />
            <KV k="Tipo de documento" v="33 · operación con cesión" />
            <KV k="Número" v={i.id} />
            <KV k="Fecha del documento" v={i.issued} />
            <KV k="Fecha de pago" v={i.due} />
            <KV k="Monto" v={clp(i.amount)} strong />
          </Card>
          <Card title="Lo que le corresponde a cada uno" pad={false}>
            <table><tbody>{i.parts.map((p, k) => <tr key={k}><td>{p.owner === 'Banco' ? 'Banco (anticipación)' : p.owner}<div className="sub">{p.owner === 'Banco' ? `Anticipada por ${short(p.from!)}` : p.how === 'emisor' ? 'Proveedor original' : `Recibió una transferencia de ${short(p.from!)}`}</div></td><td className="right mono">{clp(p.amount)}</td></tr>)}</tbody></table>
          </Card>
        </div>
      </div>
      {pay && <ConfirmarPago id={id} onClose={() => setPay(false)} />}
    </>
  );
}

function Reparto({ id }: { id: string }) {
  const { d, go, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const i = d.invoices.find((x) => x.id === id);
  if (!i) return <NotFound />;
  const owners = i.parts.filter((p) => p.owner !== 'Banco');
  const bankPart = i.parts.filter((p) => p.owner === 'Banco').reduce((s, p) => s + p.amount, 0);
  const acct = (o: string) => `${acctOf(o).bank} · Cta. cte. ${acctOf(o).last}`;
  const file = `reparto-${i.id.replace(' ', '')}.xlsx`;
  return (
    <>
      <PageHead crumbs={[{ label: 'Facturas', go: () => go('facturas') }, { label: 'Repartos pendientes', go: () => go('facturas:repartos') }, { label: i.id }]}
        title={<span className="row" style={{ gap: 12 }}>Factura {i.id} <Badge tone={i.status === 'liquidada' ? 'ok' : 'warn'}>{i.status === 'liquidada' ? 'Liquidada' : 'Reparto pendiente'}</Badge></span>}
        sub={`${short(i.payer)} pagó ${clp(i.amount)}${i.paidAt ? ' el ' + i.paidAt : ''}`}
        actions={i.status === 'reparto' && <><button className="btn secondary" onClick={() => { update((x) => { x.invoices.find((y) => y.id === id)!.splitFileAt = TODAY; }); toast('Descargaste el archivo para el reparto', file); }}>Descargar archivo para el reparto</button><button className="btn primary" disabled={!i.splitFileAt} title={i.splitFileAt ? '' : 'Descarga primero el archivo para el reparto'} onClick={() => ask({ title: `¿Confirmar el reparto de ${id}?`, cta: 'Confirmar reparto', text: 'Confirmas que le pagaste a cada dueño lo que le corresponde. La factura queda Liquidada y le avisamos a cada dueño.', impact: 'No se puede deshacer.', onOk: () => { update((x) => { const v = x.invoices.find((y) => y.id === id)!; v.status = 'liquidada'; v.liquidatedAt = TODAY; addLog(x, 'Confirmó el reparto', id); }); toast(`Confirmaste el reparto de ${id}`, 'La factura quedó Liquidada. Le avisamos a cada dueño.'); go('facturas'); } })}>Confirmar reparto</button></>} />
      <div className="stack">
        {i.status === 'reparto' ? <Alert title="Descarga el archivo, paga a cada dueño y confirma el reparto">El archivo trae los datos de la factura y, por cada dueño, la cuenta de abono, el código y el nombre del banco. Los pagos se hacen fuera de Passa.</Alert> : <Alert tone="ok" title="Reparto confirmado">La factura quedó Liquidada el {i.liquidatedAt}.</Alert>}
        <div className="two wide-left">
          <Card title="Reparto" sub={bankPart ? `Tu parte (${clp(bankPart)}) es la anticipación: no se reparte.` : undefined} pad={false}>
            <table>
              <thead><tr><th>Dueño</th><th>Cuenta de abono</th><th className="right">Le corresponde</th></tr></thead>
              <tbody>{owners.map((p, k) => (
                <tr key={k}><td>{p.owner}<div className="sub">{p.how === 'emisor' ? 'Proveedor original' : 'Recibió una transferencia'}</div></td><td>{acct(p.owner)}</td><td className="right mono">{clp(p.amount)}</td></tr>
              ))}</tbody>
            </table>
          </Card>
          <Card title="Archivo para el reparto">
            <KV k="Archivo" v={file} /><KV k="Descargado" v={i.splitFileAt ?? 'Todavía no'} />
            <div className="muted small" style={{ marginTop: 8 }}>A definir con BCI: si va una fila por dueño, qué monto lleva cada fila y si se genera solo al vencimiento.</div>
          </Card>
        </div>
      </div>
      {confirmEl}
    </>
  );
}

function Cartera() {
  const { d, toast } = useApp();
  const [tab, setTab] = useState('vigente');
  const fin = d.advances.filter((a) => a.status === 'pagada').map((a) => ({ a, i: d.invoices.find((x) => x.id === a.invoiceId)! }));
  const vig = fin.filter(({ i }) => i.status !== 'liquidada');
  const his = fin.filter(({ i }) => i.status === 'liquidada');
  const rows = tab === 'vigente' ? vig : his;
  const tot = (xs: typeof fin) => clp(xs.reduce((s, { a }) => s + a.amount, 0));
  return (
    <>
      <PageHead title="Cartera" sub="Lo que financiaste, por operación." actions={<button className="btn secondary" onClick={() => toast('Descargaste la cartera', 'cartera-03-12-2026.xlsx')}>Descargar Excel</button>} />
      <div className="stats two-col mb-6">
        <Stat label="Vigente" value={tot(vig)} detail={`${plural(vig.length, 'operación', 'operaciones')} · vencidas y no vencidas`} />
        <Stat label="Histórica" value={tot(his)} detail={plural(his.length, 'operación liquidada', 'operaciones liquidadas')} />
      </div>
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[{ id: 'vigente', label: 'Vigente' }, { id: 'historica', label: 'Histórica' }]} /></div>
      <div className="tbl">
        {rows.length ? (
          <table>
            <thead><tr><th>Operación</th><th>Gran pagador · proveedor</th><th>Factura</th><th className="right">Financiado</th><th>Vence</th><th>Situación</th></tr></thead>
            <tbody>{rows.map(({ a, i }) => (
              <tr key={a.id}><td style={{ fontWeight: 500 }}>{a.id}<div className="sub">Pagada el {a.paidAt?.slice(0, 10)}</div></td><td>{short(a.payer)}<div className="sub">{short(a.supplier)}</div></td><td>{i.id}</td><td className="right mono">{clp(a.amount)}</td><td className="mono">{i.due}<div className="sub">{rel(i.due)}</div></td>
                <td><Badge tone={i.status === 'liquidada' ? 'ok' : daysTo(i.due) < 0 ? 'err' : 'info'}>{i.status === 'liquidada' ? 'Liquidada' : daysTo(i.due) < 0 ? 'Vencida' : 'No vencida'}</Badge></td></tr>
            ))}</tbody>
          </table>
        ) : <Empty icon={<CheckCircle2 size={18} />} title={tab === 'vigente' ? 'No hay operaciones vigentes' : 'Todavía no hay operaciones liquidadas'} text="Las anticipaciones pagadas aparecen acá." />}
      </div>
      <div className="muted small" style={{ marginTop: 12 }}>A definir con BCI: las columnas finales de la descarga.</div>
    </>
  );
}

function Historial() {
  const { d } = useApp();
  const t = useTable(d.log, { text: (l) => [l.who, l.what, l.ref].join(' '), noSort: true });
  return (
    <>
      <PageHead title="Historial de decisiones" sub="Quién aprobó, rechazó, verificó o pagó cada cosa. Solo lo ve el banco." />
      <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por usuario, acción, factura o empresa" active={t.active} onClear={t.clear} count={plural(t.filtered.length, 'registro', 'registros')} />
      <div className="tbl">
        <table>
          <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Sobre</th></tr></thead>
          <tbody>{t.filtered.map((l, k) => <tr key={k}><td className="mono">{l.when}</td><td>{l.who}</td><td>{l.what}</td><td>{l.ref}</td></tr>)}</tbody>
        </table>
        {!t.filtered.length && <NoResults onClear={t.clear} />}
      </div>
    </>
  );
}

// Anticipaciones del banco
function fits(d: Data, a: Advance) {
  const l = limitOf(d, a.payer);
  return !l || a.amount <= l.limit - l.used;
}

function approveAdvance(x: Data, id: string) {
  const a = x.advances.find((y) => y.id === id)!;
  const inv = x.invoices.find((i) => i.id === a.invoiceId)!;
  a.approvedAt = TODAY + ' 17:05';
  if (inv.cession === 'cedida') a.status = 'por_pagar';
  else { a.status = 'falta_cesion'; inv.cession = 'en_curso'; }
  const l = x.limits.find((q) => q.payer === a.payer);
  if (l) l.used += a.amount;
  addLog(x, 'Aprobó la anticipación', `${a.id} · ${a.invoiceId}`);
}
function rejectAdvance(x: Data, id: string) {
  const a = x.advances.find((y) => y.id === id)!;
  a.status = 'rechazada';
  releaseParts(x, a);
  addLog(x, 'Rechazó la anticipación', `${a.id} · ${a.invoiceId}`);
}
function releaseParts(x: Data, a: Advance) {
  const inv = x.invoices.find((i) => i.id === a.invoiceId);
  inv?.parts.forEach((p) => { if (p.advanceId === a.id) p.advanceId = undefined; });
}

function Anticipaciones() {
  const { d, go, update, toast, page } = useApp();
  const [ask, confirmEl] = useConfirm();
  const [sel, setSel] = useState<string[]>([]);
  const onlyPay = page.endsWith('por_pagar');
  const onlyPend = page.endsWith('por_aprobar');
  const by = (s: string[]) => d.advances.filter((a) => s.includes(a.status));
  const tot = (xs: Advance[]) => xs.reduce((s, a) => s + a.amount, 0);
  const pend = by(['por_aprobar']);
  const labelOf = (a: Advance) => (a.status === 'por_aprobar' && !fits(d, a) ? 'No entra en el límite' : ADV_BANK[a.status][0]);
  const t = useTable(d.advances, { text: (a) => [a.id, a.invoiceId, a.supplier, a.payer].join(' '), status: labelOf, statusOrder: ['Por aprobar', 'No entra en el límite', 'Aprobada, falta la cesión', 'Aprobada, lista para pagar', 'Pagada', 'Rechazada', 'Rechazada por la cesión', 'Expirada'], initial: onlyPay ? ['Aprobada, lista para pagar'] : onlyPend ? ['Por aprobar'] : undefined });
  const list = t.filtered;
  const chosen = d.advances.filter((a) => sel.includes(a.id));
  const payers = [...new Set(chosen.map((a) => short(a.payer)))];
  const fitAll = (() => {
    const used: Record<string, number> = {};
    return chosen.every((a) => { const l = limitOf(d, a.payer); used[a.payer] = (used[a.payer] ?? 0) + a.amount; return !l || used[a.payer] <= l.limit - l.used; });
  })();
  return (
    <>
      <PageHead title="Anticipaciones" sub={`Las solicitudes de los proveedores, desde que llegan hasta que las pagas. Decides cada solicitud entera dentro de las ${d.conditions.validity} horas hábiles.`} />
      <div className="stats mb-6">
        <Stat label="Por aprobar" value={clp(tot(pend))} detail={`${pend.length} · ${pend.filter((a) => a.deadline.startsWith('hoy')).length} vencen hoy · ${pend.filter((a) => !fits(d, a)).length} no entra en el límite`} {...t.only(['Por aprobar'])} />
        <Stat label="Aprobadas, falta la cesión" value={clp(tot(by(['falta_cesion'])))} detail={by(['falta_cesion']).length ? `${by(['falta_cesion']).length} · el pago espera la cesión` : 'Ninguna'} {...t.only(['Aprobada, falta la cesión'])} />
        <Stat label="Listas para pagar" value={clp(tot(by(['por_pagar'])))} detail={by(['por_pagar']).length ? `${by(['por_pagar']).length} · con la cesión registrada` : 'Ninguna'} {...t.only(['Aprobada, lista para pagar'])} />
        <Stat label="Rechazadas o expiradas" value={clp(tot(by(['rechazada', 'rechazada_cesion', 'expirada'])))} detail={plural(by(['rechazada', 'rechazada_cesion', 'expirada']).length, 'anticipación', 'anticipaciones')} {...t.only(['Rechazada', 'Rechazada por la cesión', 'Expirada'].filter((x) => t.options.some((o) => o.v === x)))} />
      </div>
      <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por número, proveedor o factura" active={t.active} onClear={t.clear} count={plural(list.length, 'anticipación', 'anticipaciones')}>
        <MultiSelect label="Estado" options={t.options} value={t.st} onChange={(v) => { t.setSt(v); setSel([]); }} />
      </Toolbar>
      <div className="tbl">
        {sel.length > 0 && (
          <div style={{ padding: 12 }}><SelBar actions={<><button className="btn secondary sm" onClick={() => ask({ title: `¿Rechazar ${plural(sel.length, 'solicitud', 'solicitudes')}?`, cta: 'Rechazar', danger: true, text: 'Se rechaza cada solicitud entera, sin motivo. Las facturas vuelven a estar disponibles y le avisamos a cada proveedor por correo.', impact: 'No se puede deshacer.', onOk: () => { update((x) => sel.forEach((id) => rejectAdvance(x, id))); toast(`Rechazaste ${plural(sel.length, 'solicitud', 'solicitudes')}`, 'Le avisamos a cada proveedor.'); setSel([]); } })}>Rechazar</button><button className="btn primary sm" onClick={() => !fitAll ? toast('El lote supera el límite', `No se aprobó ninguna. Lo seleccionado supera el límite disponible de ${payers.join(' y ')}: saca solicitudes del lote o decide de a una.`) : ask({ title: `¿Aprobar ${plural(sel.length, 'anticipación', 'anticipaciones')}?`, cta: 'Aprobar', text: <>Se usan {clp(tot(chosen))} del límite de {payers.join(' y ')} y el costo de cada una queda fijo.</>, impact: 'En las facturas sin ceder, el proveedor la cede en el SII y tú verificas la cesión antes de pagar.', onOk: () => { update((x) => sel.forEach((id) => approveAdvance(x, id))); toast(`Aprobaste ${sel.length} ${sel.length === 1 ? 'anticipación' : 'anticipaciones'}`, 'En las facturas sin ceder, falta la cesión.'); setSel([]); } })}>Aprobar {sel.length}</button></>}>
            <b>{sel.length} {sel.length === 1 ? 'seleccionada' : 'seleccionadas'}</b> · {clp(tot(chosen))} · {fitAll ? `Entran en el límite de ${payers.join(' y ')}` : 'Supera el límite: no se puede aprobar el lote'}
          </SelBar></div>
        )}
        {(
          <table>
            <thead><tr><th style={{ width: 44 }} /><th>Anticipación</th><th>Gran pagador · proveedor</th><th>Factura</th><th className="right">Monto</th><th className="right">Pagas</th><th>Estado</th></tr></thead>
            <tbody>{list.map((a) => {
              const over = a.status === 'por_aprobar' && !fits(d, a);
              const l = limitOf(d, a.payer);
              const [label, tone] = over ? ['No entra en el límite', 'err'] as const : ADV_BANK[a.status];
              const sub = a.status === 'por_aprobar' ? (over ? `Faltan ${clp(a.amount - (l!.limit - l!.used))} de límite` : `Decide ${a.deadline}`) : a.status === 'falta_cesion' ? 'Falta la cesión' : a.status === 'por_pagar' ? 'Págala en el día' : a.reason ?? '';
              return (
                <tr key={a.id} className="click" onClick={() => go('anticipacion:' + a.id)}>
                  <td onClick={(e) => e.stopPropagation()}>{a.status === 'por_aprobar' && !over ? <input type="checkbox" className="check" aria-label={'Seleccionar ' + a.id} checked={sel.includes(a.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, a.id] : s.filter((x) => x !== a.id)))} /> : <Tip text={over ? `No entra en el límite de ${short(a.payer)}: faltan ${clp(a.amount - (l!.limit - l!.used))}. Sube el límite o recházala.` : ADV_WHY[a.status] ?? 'No tiene nada para aprobar.'} />}</td>
                  <td style={{ fontWeight: 500 }}>{a.id}</td>
                  <td>{short(a.payer)}<div className="sub">{short(a.supplier)}</div></td>
                  <td>{a.invoiceId}</td>
                  <td className="right mono">{clp(a.amount)}</td>
                  <td className="right mono">{clp(a.receive)}</td>
                  <td><Badge tone={tone}>{label}</Badge>{sub && <div className="sub">{sub}</div>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
        {!list.length && <NoResults onClear={t.clear} />}
      </div>
      {confirmEl}
    </>
  );
}

function Decidir({ id }: { id: string }) {
  const { d, go, update, toast } = useApp();
  const [dlg, setDlg] = useState<'' | 'rechazar' | 'aprobar'>('');
  const a = d.advances.find((x) => x.id === id);
  if (!a) return <NotFound />;
  const inv = d.invoices.find((i) => i.id === a.invoiceId)!;
  const l = limitOf(d, a.payer);
  const free = l ? l.limit - l.used : 0;
  const over = a.status === 'por_aprobar' && l && a.amount > free;
  const [date, time] = a.requested.split(' ');
  return (
    <>
      <PageHead crumbs={[{ label: 'Anticipaciones', go: () => go('anticipaciones') }, { label: a.id }]} title={<span className="row" style={{ gap: 12 }}>Anticipación {a.id} {a.status !== 'por_aprobar' && <Badge tone={ADV_BANK[a.status][1]}>{ADV_BANK[a.status][0]}</Badge>}</span>}
        sub={`Solicitada el ${date} a las ${time} por ${short(a.supplier)} · 1 factura`}
        actions={<>
          {a.status === 'por_aprobar' && <><button className="btn secondary" onClick={() => setDlg('rechazar')}>Rechazar</button><button className="btn primary" disabled={!!over} title={over ? 'No entra en el límite del gran pagador' : ''} onClick={() => setDlg('aprobar')}>Aprobar</button></>}
          {a.status === 'falta_cesion' && inv.cession === 'en_curso' && <button className="btn primary" onClick={() => go('cesion:' + a.invoiceId)}>Verificar cesión</button>}
          {a.status === 'por_pagar' && <button className="btn primary" onClick={() => go('pagar:' + a.id)}>Pagar {clp(a.receive)}</button>}
        </>} />
      <div className="stack">
        {a.status === 'por_aprobar' && (over
          ? <Alert tone="err" title={`No entra en el límite de ${short(a.payer)}`} action={<button className="btn secondary sm" onClick={() => go('condiciones:limites')}>Subir el límite</button>}>Faltan {clp(a.amount - free)}. Puedes rechazarla o subir el límite en Condiciones y volver a decidir.</Alert>
          : <Alert title={`Decide ${a.deadline}`}>Tienes {d.conditions.validity} horas hábiles. Si no decides a tiempo, la solicitud expira y las facturas vuelven a estar disponibles.</Alert>)}
        {a.status === 'falta_cesion' && <Alert tone="info" title="Aprobada: falta la cesión">{inv.cession === 'en_curso' ? `${short(a.supplier)} cedió ${a.invoiceId} en el SII: verifica la cesión para pagarla.` : `Le avisamos a ${short(a.supplier)} que ceda ${a.invoiceId} en el SII. Cuando lo haga, verificas la cesión y la pagas.`}</Alert>}
        {a.status === 'por_pagar' && <Alert tone="info" title="La cesión está verificada: págala en el día">Transfiere a {short(a.supplier)} desde tu banco, fuera de Passa, y confirma el pago.</Alert>}
        {a.status === 'rechazada' && <Alert tone="err" title="Rechazada">{a.reason ?? 'La rechazaste.'}</Alert>}
        {a.status === 'rechazada_cesion' && <Alert tone="err" title="Rechazada por la cesión">La cesión no se concretó y se liberó el límite.</Alert>}
        <div className="two wide-left">
          <div className="stack">
            <Card title="Factura">
              <div className="tbl"><table>
                <thead><tr><th>Factura</th><th>Gran pagador</th><th>Vence</th><th>Cesión</th><th className="right">Monto</th></tr></thead>
                <tbody><tr><td>{inv.id}</td><td>{short(inv.payer)}</td><td className="mono">{inv.due}<div className="sub">{rel(inv.due)}</div></td><td><Badge tone={cessionToneBank(inv.cession)}>{CESSION[inv.cession][0]}</Badge></td><td className="right mono">{clp(a.amount)}</td></tr></tbody>
              </table></div>
              {a.status === 'por_aprobar' && <div className="muted small" style={{ marginTop: 12 }}>{over ? `No se puede aprobar: el monto supera el límite disponible de ${short(a.payer)}.` : inv.cession === 'cedida' ? 'La factura ya está cedida: si apruebas, la puedes pagar enseguida.' : `Si apruebas, ${short(a.supplier)} cede ${inv.id} en el SII y tú verificas la cesión antes de pagar.`}</div>}
            </Card>
            {l && (
              <Card title={`Límite de crédito de ${short(a.payer)}`}>
                <div className={'progress' + (over ? ' err' : '')} style={{ marginBottom: 12 }}><div style={{ width: Math.min(100, (l.used / l.limit) * 100) + '%' }} /></div>
                <KV k="Total" v={clp(l.limit)} /><KV k="Usado" v={clp(l.used)} /><KV k="Disponible" v={clp(free)} />
                {a.status === 'por_aprobar' && <KV k={over ? 'Faltan para aprobar' : 'Si apruebas, quedan'} v={clp(over ? a.amount - free : free - a.amount)} strong />}
              </Card>
            )}
          </div>
          <Card title="Montos" sub={`Tasa fijada al solicitar: ${date.slice(0, 5)}, ${time}. Al aprobar, el costo queda fijo.`}>
            <KV k="Monto anticipado" v={clp(a.amount)} />
            <KV k={`Interés · ${pct(a.ratePct)} al mes · ${a.days} días`} v={clp(a.interest)} />
            <KV k={`Comisión del par · ${pct(a.commissionPct)}`} v={clp(a.commission)} />
            <KV k="IVA de la comisión · 19%" v={clp(a.iva)} />
            <div className="sep" />
            <div className="between" style={{ margin: '12px 0' }}><b>{over ? 'Pagarías' : 'Pagas'} a {short(a.supplier)}</b><span className="big mono">{clp(a.receive)}</span></div>
            <KV k="Tasa total que ve el proveedor" v={pct(a.monthly) + ' al mes'} />
          </Card>
        </div>
      </div>
      {dlg === 'rechazar' && (
        <Dialog title={`¿Rechazar la solicitud ${a.id}?`} desc={`Se rechaza entera, sin motivo. ${a.invoiceId} vuelve a estar disponible y le avisamos a ${short(a.supplier)} por correo. No se puede deshacer.`} onClose={() => setDlg('')}
          actions={<><button className="btn secondary" onClick={() => setDlg('')}>Cancelar</button><button className="btn danger" onClick={() => { update((x) => rejectAdvance(x, id)); toast(`Rechazaste ${id}`, `Le avisamos a ${short(a.supplier)}.`); setDlg(''); }}>Rechazar solicitud</button></>}>
          <div className="muted small">Queda en el historial con tu usuario.</div>
        </Dialog>
      )}
      {dlg === 'aprobar' && (
        <Dialog title={`¿Aprobar ${a.id}?`} desc={`Se usan ${clp(a.amount)} del límite de ${short(a.payer)}, por el valor nominal, y la tasa queda fija. ${inv.cession === 'cedida' ? 'La factura ya está cedida: después la pagas.' : `Le avisamos a ${short(a.supplier)} que ceda la factura en el SII.`}`} onClose={() => setDlg('')}
          actions={<><button className="btn secondary" onClick={() => setDlg('')}>Cancelar</button><button className="btn primary" onClick={() => { update((x) => approveAdvance(x, id)); toast(`Aprobaste ${id}`, inv.cession === 'cedida' ? 'Ya la puedes pagar.' : 'Le avisamos al proveedor que ceda la factura.'); setDlg(''); }}>Aprobar</button></>} />
      )}
    </>
  );
}

function Pagar({ id }: { id: string }) {
  const { d, go, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const a = d.advances.find((x) => x.id === id);
  if (!a || a.status !== 'por_pagar') return <NotFound />;
  const sup = d.participants.find((p) => p.name === a.supplier);
  const save = () => {
    update((x) => {
      const y = x.advances.find((z) => z.id === id)!;
      y.status = 'pagada'; y.paidAt = TODAY + ' 16:40'; y.cessionAt = y.cessionAt ?? TODAY;
      const inv = x.invoices.find((i) => i.id === y.invoiceId)!;
      inv.parts.forEach((p) => { if (p.advanceId === id) { p.from = p.owner; p.owner = 'Banco'; p.how = 'anticipacion'; } });
      addLog(x, 'Confirmó el pago de la anticipación', `${id} · ${y.invoiceId}`);
    });
    toast(`Confirmaste el pago de ${id}`, `${clp(a.receive)} a ${short(a.supplier)}. Le avisamos por correo.`);
    go('anticipacion:' + id);
  };
  return (
    <>
      <PageHead crumbs={[{ label: 'Anticipaciones', go: () => go('anticipaciones') }, { label: a.id, go: () => go('anticipacion:' + a.id) }, { label: 'Pagar' }]} title={`Pagar la anticipación ${a.id}`} sub={`Aprobada el ${a.approvedAt?.replace(' ', ' a las ')} · cesión de ${a.invoiceId} verificada`} />
      <div className="stack">
        <Alert tone="info" title="Paga fuera de Passa y confirma con el botón">Transfiere a {short(a.supplier)} desde tu banco, dentro del mismo día. En la POC 1 no se suben comprobantes: el pago queda registrado con tu usuario.</Alert>
        <div className="two">
          <Card title="Transferencia">
            <div className="between" style={{ marginBottom: 12 }}><span className="muted">Pagas</span><span className="big mono">{clp(a.receive)}</span></div>
            <KV k="A" v={a.supplier} /><KV k="RUT" v={sup?.rut} /><KV k="Banco" v={acctOf(a.supplier).bank} /><KV k="Cuenta corriente" v={acctOf(a.supplier).last} />
          </Card>
          <Card title="Confirmación">
            <div className="stack">
              <div className="muted">Cuando hayas transferido, confirma el pago. {short(a.supplier)} ve su anticipación como Pagada y le avisamos por correo.</div>
              <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn secondary" onClick={() => go('anticipacion:' + id)}>Cancelar</button><button className="btn primary" onClick={() => ask({ title: `¿Confirmar el pago de ${id}?`, cta: 'Confirmar pago', text: <>Pagaste <b>{clp(a.receive)}</b> a {short(a.supplier)}.</>, impact: 'Revisa el monto y la cuenta antes de confirmar: después no se puede editar.', onOk: save })}>Confirmar pago</button></div>
            </div>
          </Card>
        </div>
      </div>
      {confirmEl}
    </>
  );
}

function Cesiones({ pend: onlyPend }: { pend?: boolean }) {
  const { d, go } = useApp();
  const all = d.invoices.filter((i) => i.cession !== 'sin_ceder').sort((x, y) => (x.cession === 'en_curso' ? 0 : 1) - (y.cession === 'en_curso' ? 0 : 1));
  const stOf = (i: Invoice) => (i.cession === 'en_curso' ? 'Por verificar' : 'Verificada');
  const t = useTable(all, { text: (i) => [i.id, i.supplier, i.payer].join(' '), status: stOf, statusOrder: ['Por verificar', 'Verificada'], initial: onlyPend ? ['Por verificar'] : undefined });
  const why = (i: Invoice) => {
    const a = d.advances.find((x) => x.invoiceId === i.id && x.status === 'falta_cesion');
    const tr = d.transfers.filter((x) => x.invoiceId === i.id && x.status === 'pendiente_cesion');
    return [a ? `Anticipación ${a.id}, aprobada el ${a.approvedAt?.slice(0, 5)}` : '', ...tr.map((x) => `Transferencia a ${short(x.to)} (${clp(x.amount)})`)].filter(Boolean).join(' · ');
  };
  const pend = all.filter((i) => i.cession === 'en_curso');
  return (
    <>
      <PageHead title="Cesiones" sub="La cesión se hace en el SII, fuera de Passa, solo la primera vez que se anticipa o transfiere una factura y siempre por la factura completa. Acá verificas que se hizo." />
      <div className="stats two-col mb-6">
        <Stat label="Por verificar" value={clp(pend.reduce((s, i) => s + i.amount, 0))} detail={plural(pend.length, 'factura espera tu verificación', 'facturas esperan tu verificación')} {...t.only(['Por verificar'])} />
        <Stat label="Verificadas" value={clp(all.filter((i) => i.cession === 'cedida').reduce((s, i) => s + i.amount, 0))} detail={plural(all.length - pend.length, 'factura cedida', 'facturas cedidas')} {...t.only(['Verificada'])} />
      </div>
      <Toolbar q={t.q} setQ={t.setQ} placeholder="Busca por factura, proveedor o gran pagador" active={t.active} onClear={t.clear} count={plural(t.filtered.length, 'factura', 'facturas')}>
        <MultiSelect label="Estado" options={t.options} value={t.st} onChange={t.setSt} />
      </Toolbar>
      <div className="tbl">
        {all.length ? (<>
          <table>
            <thead><tr><th>Factura</th><th>Cede</th><th>Gran pagador</th><th className="right">Monto</th><th>Espera la cesión</th><th>Estado</th><th /></tr></thead>
            <tbody>{t.filtered.map((i) => (
              <tr key={i.id} className={i.cession === 'en_curso' ? 'click' : ''} onClick={() => i.cession === 'en_curso' && go('cesion:' + i.id)}>
                <td style={{ fontWeight: 500 }}>{i.id}</td><td>{i.supplier}</td><td>{short(i.payer)}</td><td className="right mono">{clp(i.amount)}</td><td className="small">{i.cession === 'en_curso' ? why(i) : i.cededAt ? `Verificada el ${i.cededAt}` : '—'}</td>
                <td><Badge tone={i.cession === 'en_curso' ? 'warn' : 'info'}>{stOf(i)}</Badge></td>
                <td className="right">{i.cession === 'en_curso' && <button className="btn secondary sm">Verificar</button>}</td>
              </tr>
            ))}</tbody>
          </table>
          {!t.filtered.length && <NoResults onClear={t.clear} />}
        </>) : <Empty icon={<CheckCircle2 size={18} />} title="No hay cesiones por verificar" text="Cuando un proveedor ceda una factura en el SII por una anticipación o una transferencia, aparece acá." />}
      </div>
    </>
  );
}

function VerificarCesion({ id }: { id: string }) {
  const { d, go, update, toast } = useApp();
  const [ask, confirmEl] = useConfirm();
  const i = d.invoices.find((x) => x.id === id);
  const [res, setRes] = useState<'' | 'ok' | 'no'>('');
  const [tried, setTried] = useState(false);
  if (!i || i.cession !== 'en_curso') return <NotFound />;
  const a = d.advances.find((x) => x.invoiceId === i.id && x.status === 'falta_cesion');
  const ts = d.transfers.filter((x) => x.invoiceId === i.id && x.status === 'pendiente_cesion');
  const what = a ? `la anticipación ${a.id}` : `la transferencia a ${short(ts[0]?.to ?? '')}`;
  const save = () => {
    update((x) => {
      const v = x.invoices.find((y) => y.id === id)!;
      if (res === 'ok') {
        v.cession = 'cedida'; v.cededAt = TODAY;
        x.advances.forEach((y) => { if (y.invoiceId === id && y.status === 'falta_cesion') { y.status = 'por_pagar'; y.cessionAt = TODAY; } });
        x.transfers.forEach((t) => { if (t.invoiceId === id && t.status === 'pendiente_cesion') { t.status = 'cedida'; v.parts.forEach((p) => { if (p.transferId === t.id) p.transferId = undefined; }); } });
        addLog(x, 'Verificó la cesión', id);
      } else {
        v.cession = 'sin_ceder';
        x.advances.forEach((y) => { if (y.invoiceId === id && y.status === 'falta_cesion') { y.status = 'rechazada_cesion'; releaseParts(x, y); const l = x.limits.find((q) => q.payer === y.payer); if (l) l.used -= y.amount; } });
        x.transfers.forEach((t) => { if (t.invoiceId === id && t.status === 'pendiente_cesion') { t.status = 'cancelada'; t.reason = 'Se canceló: la cesión no se concretó'; const part = v.parts.find((p) => p.transferId === t.id); if (part) { part.owner = t.from; part.how = 'emisor'; part.transferId = undefined; part.from = undefined; } } });
        addLog(x, 'Rechazó la cesión', id);
      }
    });
    toast(res === 'ok' ? `Verificaste la cesión de ${id}` : `Marcaste la cesión de ${id} como rechazada`, res === 'ok' ? (a ? `Ya puedes pagar ${a.id}.` : 'La transferencia quedó hecha.') : 'Le avisamos al proveedor por correo.');
    go(res === 'ok' && a ? 'anticipacion:' + a.id : 'cesiones');
  };
  return (
    <>
      <PageHead crumbs={[{ label: 'Cesiones', go: () => go('cesiones') }, { label: id }]} title={`Verificar la cesión de ${id}`} sub={`${short(i.supplier)} cedió la factura completa en el SII. Verifica que la cesión se hizo y marca el resultado.`} />
      <div className="two">
        <Card title="Datos">
          <KV k="Factura" v={`${i.id} · ${clp(i.amount)}`} /><KV k="Gran pagador" v={i.payer} /><KV k="Cede" v={i.supplier} /><KV k="Vence" v={i.due} />
          <KV k="Espera la cesión" v={a ? `Anticipación ${a.id}, aprobada el ${a.approvedAt?.slice(0, 5)}` : ts.map((t) => `Transferencia ${t.id}`).join(', ')} />
        </Card>
        <Card title="Resultado">
          <div className="stack">
            <div className="grid2">
              <RadioCard on={res === 'ok'} title="Cesión concluida" text={a ? `Sigue al pago de ${a.id}.` : 'La transferencia queda hecha.'} onClick={() => setRes('ok')} />
              <RadioCard on={res === 'no'} title="Cesión rechazada" text={a ? `Se rechaza ${a.id} entera, no hay pago y se libera el límite.` : 'Se cancela la transferencia entera.'} onClick={() => setRes('no')} />
            </div>
            {tried && !res && <span className="err-text">Elige el resultado de {what}.</span>}
            <div className="muted small">Las cesiones ya verificadas siguen valiendo aunque después se rechace una anticipación.</div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn secondary" onClick={() => go('cesiones')}>Cancelar</button>
              <button className="btn primary" onClick={() => (res ? ask({ title: res === 'ok' ? `¿Marcar la cesión de ${id} como concluida?` : `¿Marcar la cesión de ${id} como rechazada?`, cta: 'Guardar resultado', danger: res === 'no', text: res === 'ok' ? (a ? `Ya puedes pagar ${a.id}.` : 'La transferencia queda hecha.') : (a ? `Se rechaza ${a.id} entera, no hay pago y se libera el límite.` : 'Se cancela la transferencia entera.'), impact: res === 'no' ? 'Le avisamos al proveedor por correo. No se puede deshacer.' : undefined, onOk: save }) : setTried(true))}>Guardar resultado</button>
            </div>
          </div>
        </Card>
      </div>
      {confirmEl}
    </>
  );
}
