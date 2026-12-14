import { useState } from 'react';
import { Clock } from 'lucide-react';
import { useApp } from '../store';
import { TODAY, clp } from '../data';
import { Logo, Field, Stepper, mask, PasswordRules, pwValid, DemoFill } from '../ui';
import { splitPage } from './Proveedor';

// Lo que ve un proveedor invitado: crear cuenta, completar datos, revisión
export default function Invitado() {
  const { d, page, goRole } = useApp();
  const [step, name] = splitPage(page);
  const p = d.participants.find((x) => x.name === name);
  const back = () => goRole(p?.invitedBy.includes('con una transferencia') ? 'proveedor' : 'pagador', p?.invitedBy.includes('con una transferencia') ? 'transferencias' : 'proveedores');
  return (
    <div className="guest">
      <header className="guest-top">
        <Logo height={30} />
        <button className="btn ghost sm" onClick={back}>Salir de la vista de invitado</button>
      </header>
      <div className="guest-body">
        {!p ? <div className="muted">No encontramos la invitación.</div> :
          step === 'vencida' || p.status === 'vencida' ? <Vencida /> :
          step === 'crear' && p.status === 'invitado' ? <Crear name={name} /> :
          step === 'empresa' || p.status === 'invitado' ? <Empresa name={name} /> :
          p.status === 'rechazado' ? <Rechazado name={name} /> :
          <Revision name={name} />}
      </div>
    </div>
  );
}

function Vencida() {
    return (
      <div className="guest-card">
        <h1 className="h2">Tu invitación venció</h1>
        <p className="muted">Pídele a quien te invitó que te reenvíe la invitación desde su cuenta.</p>
      </div>
    );
  }

function Crear({ name }: { name: string }) {
  const { d: dd } = useApp();
  const p = dd.participants.find((x) => x.name === name);
  const d = dd;
    const { go } = useApp();
    const [pw, setPw] = useState('');
    const [pw2, setPw2] = useState('');
    const [err, setErr] = useState<Record<string, string>>({});
    const [terms, setTerms] = useState(false);
    const t = p!.pendingTransfer && d.transfers.find((x) => x.id === p!.pendingTransfer);
    const submit = () => {
      const e: Record<string, string> = {};
      if (!pw) e.pw = 'Escribe una contraseña.'; else if (!pwValid(pw)) e.pw = 'Le falta cumplir lo que está en rojo.';
      if (pw && !pw2) e.pw2 = 'Repite la contraseña.'; else if (pw !== pw2) e.pw2 = 'Las contraseñas no coinciden.';
      if (!terms) e.terms = 'Acepta los términos de uso para seguir.';
      setErr(e);
      if (!Object.keys(e).length) go('empresa:' + name);
    };
    return (
      <div className="guest-card">
        <h1 className="h2">Crea tu cuenta</h1>
        <p className="muted">{t ? `${t.from} te quiere transferir ${clp(t.amount)}. Crea tu contraseña y completa el registro para recibirlo: la transferencia se ejecuta cuando el banco apruebe tu registro.` : `${p!.invitedBy.split(' · ')[0]} te invitó a Passa. Crea tu contraseña y completa el registro: puedes operar cuando el banco lo apruebe.`}</p>
        <div className="stack">
          <Field label="E-mail"><input className="input" value={p!.email} readOnly /></Field>
          <Field label="Contraseña" error={err.pw}><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err.pw} /><PasswordRules pw={pw} tried={!!err.pw} /></Field>
          <Field label="Repite la contraseña" error={err.pw2}><input className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          <label className="row"><input type="checkbox" className="check" checked={terms} onChange={(e) => setTerms(e.target.checked)} /> Leí y acepto los términos de uso</label>
          {err.terms && <span className="err-text">{err.terms}</span>}
          <button className="btn primary block" onClick={submit}>Crear cuenta</button>
          <DemoFill label="Completar contraseña de ejemplo (demo)" onClick={() => { setPw('Passa12345'); setPw2('Passa12345'); setTerms(true); }} />
        </div>
      </div>
    );
  }

function Empresa({ name }: { name: string }) {
  const { d, update, go, toast } = useApp();
  const p = d.participants.find((x) => x.name === name)!;
  const [f, setF] = useState({ rut: p.rut === '—' ? '' : p.rut, bank: 'Banco de Chile', account: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const send = () => {
    const e: Record<string, string> = {};
    if (!/^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/.test(f.rut.trim())) e.rut = 'Revisa el RUT. Ejemplo: 77.540.118-3';
    if (!f.account.trim()) e.account = 'Escribe el número de cuenta.';
    setErr(e);
    if (Object.keys(e).length) return;
    update((x) => { const q = x.participants.find((r) => r.name === name)!; Object.assign(q, { rut: f.rut.trim(), account: `${f.bank} · Cta. cte. ${f.account}`, status: 'por_aprobar', sent: TODAY }); });
    toast('Enviaste tu registro al banco', 'Te avisamos por correo cuando lo apruebe.');
    go('revision:' + name);
  };
  const demo = () => setF({ rut: f.rut || '77.540.118-3', bank: 'Banco de Chile', account: '00 412 8873 05' });
  return (
    <div className="guest-wide">
      <Stepper steps={[{ t: 'Contraseña y términos', s: 'Listo', state: 'done' }, { t: 'Datos', s: 'Paso 2 de 3', state: 'current' }, { t: 'Aprobación del banco', s: 'El banco aprueba o rechaza', state: 'pending' }]} />
      <div className="card" style={{ padding: 24 }}>
        <div className="between mb-4"><h2>Datos de la empresa</h2><DemoFill onClick={demo} /></div>
        <div className="grid2">
          <Field label="RUT" error={err.rut}><input className="input" value={f.rut} onChange={(e) => setF({ ...f, rut: mask.rut(e.target.value) })} placeholder="77.540.118-3" /></Field>
          <Field label="Razón social"><input className="input" value={name} readOnly /></Field>
        </div>
        <h3 style={{ margin: '24px 0 12px' }}>Cuenta para recibir pagos</h3>
        <div className="grid2">
          <Field label="Banco"><select className="input" value={f.bank} onChange={(e) => setF({ ...f, bank: e.target.value })}>{['Banco de Chile', 'Banco Estado', 'Santander', 'BCI', 'Itaú', 'Scotiabank'].map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field label="Cuenta de abono" hint="A nombre de la empresa, con el mismo RUT." error={err.account}><input className="input mono" inputMode="numeric" value={f.account} onChange={(e) => setF({ ...f, account: mask.account(e.target.value) })} placeholder="00 412 8873 05" /></Field>
        </div>
        <div className="muted small" style={{ marginTop: 12 }}>Los datos que pide el registro están a definir con BCI. En la POC 1 no se suben documentos.</div>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 24 }}>
          <button className="btn primary" onClick={send}>Enviar al banco</button>
        </div>
      </div>
    </div>
  );
}

function Revision({ name }: { name: string }) {
  const { d: dd } = useApp();
  const p = dd.participants.find((x) => x.name === name);
  const d = dd;
    return (
      <div className="guest-card">
        <h1 className="h2">{p!.status === 'aprobado' ? 'Tu registro está aprobado' : 'Alta en revisión'}</h1>
        <p className="muted">{p!.status === 'aprobado' ? `${name} ya puede operar en Passa.` : `El banco revisa el registro de ${name}. Hasta que lo apruebe no puedes operar. Te avisamos por correo.`}</p>
        <div className="timeline">
          <div className="done"><b>Contraseña y términos</b><span className="muted">Listo</span></div>
          <div className="done"><b>Datos de la empresa</b><span className="muted">Enviados el {p!.sent}</span></div>
          <div className={p!.status === 'aprobado' ? 'done' : 'current'}><b>Aprobación del banco</b><span className="muted">{p!.status === 'aprobado' ? `Aprobado el ${p!.since}` : 'El banco aprueba o rechaza el registro'}</span></div>
        </div>
        {p!.status !== 'aprobado' && <div className="muted small row" style={{ marginTop: 16 }}><Clock size={14} /> Demo: cambia a Banco, en Participantes, para aprobar o rechazar.</div>}
      </div>
    );
  }

function Rechazado({ name }: { name: string }) {
  return (
    <div className="guest-card">
      <h1 className="h2">Tu registro no fue aprobado</h1>
      <p className="muted">El banco no aprobó el registro de {name}, así que no puedes operar en Passa. Si tenías una transferencia esperando, se canceló.</p>
    </div>
  );
}
