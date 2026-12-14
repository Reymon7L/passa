import './styles.css';
import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Eye, EyeOff, Check } from 'lucide-react';
import { initialData, FERRE, EMBA, CONS, BANK, type Data, type Role } from './data';
import { AppCtx } from './store';
import { Logo, Toast, Dialog, PasswordRules, pwValid, DemoFill } from './ui';
import loginPanel from './assets/login-panel.png';
import Proveedor from './pages/Proveedor';
import Pagador from './pages/Pagador';
import Banco from './pages/Banco';
import Invitado from './pages/Invitado';

const HOME: Record<Role, string> = { proveedor: 'facturas', recibio: 'facturas', pagador: 'inicio', banco: 'inicio', invitado: 'crear' };
const COMPANY: Record<Role, string> = { proveedor: FERRE, recibio: EMBA, pagador: CONS, banco: BANK, invitado: '' };
const INITIALS: Record<Role, string> = { proveedor: 'FL', recibio: 'ES', pagador: 'CA', banco: 'BO', invitado: '' };
const EMAIL: Record<Role, string> = { proveedor: 'pagos@ferreterialosandes.cl', recibio: 'finanzas@embalajesdelsur.cl', pagador: 'tesoreria@constructoraandina.cl', banco: 'c.munoz@banco.cl', invitado: '' };
const ROLES: [Role, string][] = [['proveedor', 'Proveedor · Ferretería'], ['recibio', 'Proveedor · Embalajes'], ['pagador', 'Gran pagador'], ['banco', 'Banco']];

function roleFromEmail(email: string): Role {
  const e = email.toLowerCase();
  if (e.includes('banco')) return 'banco';
  if (e.includes('constructora') || e.includes('pagador')) return 'pagador';
  if (e.includes('embalajes')) return 'recibio';
  return 'proveedor';
}

export default function App() {
  const [d, setD] = useState<Data>(initialData);
  const [logged, setLogged] = useState(false);
  const [loginNote, setLoginNote] = useState<'' | 'cerrada'>('');
  const [role, setRole] = useState<Role>('proveedor');
  const [pages, setPages] = useState<Record<Role, string>>({ ...HOME });
  const [toastMsg, setToast] = useState<{ text: string; sub?: string; k: number } | null>(null);
  const [menu, setMenu] = useState(false);

  const update = useCallback((fn: (d: Data) => void) => {
    setD((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);
  const go = useCallback((page: string) => {
    setPages((p) => ({ ...p, [role]: page }));
    setMenu(false);
    window.scrollTo(0, 0);
  }, [role]);
  const goRole = useCallback((r: Role, page: string) => {
    setRole(r);
    setLogged(true);
    setPages((p) => ({ ...p, [r]: page }));
    window.scrollTo(0, 0);
  }, []);
  const toast = useCallback((text: string, sub?: string) => setToast({ text, sub, k: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => { setMenu(false); }, [role]);

  const reset = () => {
    setD(initialData());
    setPages({ ...HOME });
    if (role === 'invitado') setRole('pagador');
    toast('Reiniciaste la demo', 'Los datos volvieron al punto de partida.');
  };

  const ctx = { d, role, me: COMPANY[role], page: pages[role], update, go, goRole, toast };
  const needsTerms = logged && role !== 'invitado' && !d.termsAccepted[role];

  return (
    <AppCtx.Provider value={ctx}>
      <div className="demo">
        <span style={{ fontWeight: 600 }}>Demo</span>
        <span style={{ opacity: 0.7 }}>Ver como</span>
        <div className="seg" role="tablist" aria-label="Perfil de la demo">
          {ROLES.map(([r, l]) => (
            <button key={r} className={logged && role === r ? 'on' : ''} onClick={() => { setLogged(true); setRole(r); }}>{l}</button>
          ))}
        </div>
        <span style={{ opacity: 0.7 }} className="grow">
          {!logged ? 'Ingresa con cualquier e-mail y contraseña, o elige un perfil' : role === 'invitado' ? 'Estás viendo el alta de un proveedor invitado' : 'Lo que hagas acá se ve en los otros perfiles'}
        </span>
        <button className="link row" onClick={reset} style={{ gap: 6 }}><RotateCcw size={14} /> Reiniciar datos</button>
      </div>

      {!logged ? (
        <Login note={loginNote} onLogin={(r) => { setRole(r); setPages({ ...HOME }); setLogged(true); setLoginNote(''); }} />
      ) : role === 'invitado' ? (
        <Invitado />
      ) : (
        <>
          <header className="topbar">
            <button onClick={() => go(HOME[role])} className="logo-btn" aria-label="Ir al inicio"><Logo height={34} /></button>
            {(role === 'proveedor' || role === 'recibio') && <TopNav items={[['facturas', 'Facturas'], ['anticipaciones', 'Anticipaciones'], ['transferencias', 'Transferencias'], ['red', 'Mi red']]} />}
            {role === 'pagador' && <TopNav items={[['inicio', 'Inicio'], ['facturas', 'Facturas'], ['proveedores', 'Proveedores']]} />}
            {role === 'banco' && <div className="grow" />}
            <div className="who">
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
                <span>{COMPANY[role]}</span>
                <span className="avatar">{INITIALS[role]}</span>
                
              </button>
              {menu && (
                <div className="menu" role="menu" onMouseLeave={() => setMenu(false)}>
                  <div className="label">{EMAIL[role]}</div>
                  {(role === 'proveedor' || role === 'recibio') && <button role="menuitem" onClick={() => { setMenu(false); go('cuenta'); }}><span className="row">Mi cuenta</span></button>}
                  <button role="menuitem" onClick={() => { setMenu(false); go('ayuda'); }}><span className="row">Ayuda</span></button>
                  <hr />
                  <div className="label">Idioma de la plataforma</div>
                  {['Español', 'Português', 'English'].map((l) => (
                    <button key={l} role="menuitemradio" aria-checked={l === 'Español'} onClick={() => { setMenu(false); if (l !== 'Español') toast('La demo está solo en español', 'Passa también va a estar en portugués e inglés.'); }}>
                      <span>{l}</span>{l === 'Español' && <Check size={16} />}
                    </button>
                  ))}
                  <hr />
                  <button role="menuitem" onClick={() => { setMenu(false); setLogged(false); setLoginNote('cerrada'); }}><span className="row">Cerrar sesión</span></button>
                </div>
              )}
            </div>
          </header>
          {(role === 'proveedor' || role === 'recibio') && <Proveedor />}
          {role === 'pagador' && <Pagador />}
          {role === 'banco' && <Banco />}
        </>
      )}

      {needsTerms && <Terms onAccept={() => update((x) => { x.termsAccepted[role] = true; })} onExit={() => { setLogged(false); }} />}
      {toastMsg && <Toast key={toastMsg.k} text={toastMsg.text} sub={toastMsg.sub} onClose={closeToast} />}
    </AppCtx.Provider>
  );

  function TopNav({ items }: { items: [string, string][] }) {
    const cur = pages[role].split(':')[0];
    const alias: Record<string, string> = { factura: 'facturas', anticipar: 'facturas', anticipacion: 'anticipaciones', transferir: 'transferencias', transferencia: 'transferencias', invitar: 'proveedores' };
    const active = alias[cur] ?? cur;
    return (
      <nav className="nav">
        {items.map(([id, label]) => (
          <button key={id} className={active === id ? 'on' : ''} onClick={() => go(id)}>{label}</button>
        ))}
      </nav>
    );
  }
}

function Terms({ onAccept, onExit }: { onAccept: () => void; onExit: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <Dialog title="Términos de uso" desc="Antes de usar Passa, lee y acepta los términos. Los aceptas una sola vez, en el primer ingreso. Si no los aceptas, solo puedes cerrar sesión." onClose={onExit}
      actions={<><button className="btn secondary" onClick={onExit}>Cerrar sesión</button><button className="btn primary" disabled={!ok} title={ok ? '' : 'Marca que leíste los términos'} onClick={onAccept}>Aceptar y continuar</button></>}>
      <div className="terms">
        <p>1. Objeto. Passa es una plataforma para anticipar y transferir facturas por cobrar dentro de una operación.</p>
        <p>2. Usuarios. Cada usuario es responsable de sus credenciales.</p>
        <p>3. Datos. Los datos que se cargan se usan para operar.</p>
        <p className="muted">(El texto de los términos lo define BCI.)</p>
      </div>
      <label className="row"><input type="checkbox" className="check" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Leí y acepto los términos de uso</label>
    </Dialog>
  );
}

function Login({ onLogin, note }: { onLogin: (r: Role) => void; note: '' | 'cerrada' }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<{ email?: string; pw?: string; pw2?: string; code?: string }>({});
  const [imageFailed, setImageFailed] = useState(false);
  const [view, setView] = useState<'login' | 'forgot' | 'reset'>('login');
  const [code, setCode] = useState('');
  const validEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v);

  // Sin <form>: algunos visores bloquean el envío de formularios (iframe sin allow-forms)
  const submit = () => {
    const er: typeof err = {};
    if (view === 'reset') {
      if (!/^\d{6}$/.test(code.trim())) er.code = 'Escribe el código de 6 dígitos que te llegó por correo.';
      if (!pw) er.pw = 'Escribe la contraseña nueva.';
      else if (!pwValid(pw)) er.pw = 'Le falta cumplir lo que está en rojo.';
      if (!pw2 && pw) er.pw2 = 'Repite la contraseña.';
      if (pw2 !== pw) er.pw2 = 'Las contraseñas no coinciden.';
      setErr(er);
      if (!Object.keys(er).length) onLogin(roleFromEmail(email || 'pagos@ferreterialosandes.cl'));
      return;
    }
    if (!email.trim()) er.email = 'Escribe tu e-mail.';
    else if (!validEmail(email)) er.email = 'Revisa el formato del e-mail. Ejemplo: nombre@empresa.cl';
    if (view === 'login' && !pw) er.pw = 'Escribe tu contraseña.';
    setErr(er);
    if (Object.keys(er).length) return;
    if (view === 'forgot') { setPw(''); setPw2(''); setCode(''); setView('reset'); }
    else onLogin(roleFromEmail(email));
  };

  const head = {
    login: ['Ingresar a Passa', note === 'cerrada' ? 'Cerraste sesión. Ingresa de nuevo cuando quieras.' : 'Escribe tu e-mail y contraseña para entrar.'],
    forgot: ['Restablecer contraseña', 'Escribe tu e-mail y te enviamos un código para crear una contraseña nueva.'],
    reset: ['Crea una contraseña nueva', `Si ${email || 'tu e-mail'} tiene una cuenta en Passa, le llegó un código. Escríbelo junto con tu contraseña nueva.`],
  }[view];

  return (
    <div className="grid min-h-[calc(100dvh-44px)] items-stretch gap-6 bg-white p-6 lg:grid-cols-2">
      <main className="flex items-center justify-center py-12 sm:px-10">
        <div className="w-full max-w-[374px]">
          <div className="grid gap-6" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') submit(); }}>
            <div className="grid gap-2 text-left">
              <h1 style={{ fontSize: 24, lineHeight: '32px' }}>{head[0]}</h1>
              <div className="muted">{head[1]}</div>
            </div>
            {view === 'reset' ? (
              <>
                <div className="field">
                  <label htmlFor="code">Código</label>
                  <input id="code" className="input mono" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} aria-invalid={!!err.code} />
                  {err.code && <span role="alert" className="err-text">{err.code}</span>}
                  <div className="muted small">¿No te llegó? <button type="button" className="link small" onClick={() => setErr({})}>Pedir otro código</button></div>
                </div>
                <div className="field">
                  <label htmlFor="pw">Contraseña nueva</label>
                  <input id="pw" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err.pw} />
                  <PasswordRules pw={pw} tried={!!err.pw} />
                  {err.pw && <span role="alert" className="err-text">{err.pw}</span>}
                </div>
                <div className="field">
                  <label htmlFor="pw2">Repite la contraseña</label>
                  <input id="pw2" className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-invalid={!!err.pw2} />
                  {err.pw2 && <span role="alert" className="err-text">{err.pw2}</span>}
                </div>
                <button className="btn primary" type="button" style={{ justifyContent: 'center' }} onClick={submit}>Guardar e ingresar</button>
                <DemoFill label="Completar código y contraseña de ejemplo (demo)" onClick={() => { setCode('482915'); setPw('Passa12345'); setPw2('Passa12345'); }} />
                <button type="button" className="btn ghost" style={{ justifyContent: 'center' }} onClick={() => setView('login')}>Volver a ingresar</button>
              </>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="email">E-mail</label>
                  <input id="email" className="input" type="email" placeholder="nombre@empresa.cl" aria-invalid={!!err.email} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
                  {err.email && <span role="alert" className="err-text">{err.email}</span>}
                </div>
                {view === 'login' && (
                  <div className="field">
                    <div className="between">
                      <label htmlFor="pw">Contraseña</label>
                      <button type="button" className="link small" onClick={() => { setView('forgot'); setErr({}); setPw(''); }}>¿Olvidaste tu contraseña?</button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input id="pw" className="input" aria-invalid={!!err.pw} type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" style={{ paddingRight: 40 }} />
                      <button type="button" className="btn ghost sm" style={{ position: 'absolute', right: 2, top: 2, padding: '0 8px' }} onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                        {show ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {err.pw && <span role="alert" className="err-text">{err.pw}</span>}
                  </div>
                )}
                <button className="btn primary" type="button" style={{ justifyContent: 'center' }} onClick={submit}>{view === 'forgot' ? 'Enviar código' : 'Ingresar'}</button>
                {view === 'forgot' && <DemoFill onClick={() => { setEmail('pagos@ferreterialosandes.cl'); setErr({}); }} />}
                {view === 'forgot' && <button type="button" className="btn ghost" style={{ justifyContent: 'center' }} onClick={() => setView('login')}>Volver a ingresar</button>}
                {view === 'login' && (
                  <div className="demo-hint">
                    <b>Demo:</b> cualquier contraseña sirve. El e-mail define el perfil:
                    <ul>
                      <li><button type="button" className="link small" onClick={() => { setEmail('pagos@ferreterialosandes.cl'); setPw('Passa12345'); setErr({}); }}>pagos@ferreterialosandes.cl</button> · proveedor</li>
                      <li><button type="button" className="link small" onClick={() => { setEmail('finanzas@embalajesdelsur.cl'); setPw('Passa12345'); setErr({}); }}>finanzas@embalajesdelsur.cl</button> · proveedor (llegó por una transferencia)</li>
                      <li><button type="button" className="link small" onClick={() => { setEmail('tesoreria@constructoraandina.cl'); setPw('Passa12345'); setErr({}); }}>tesoreria@constructoraandina.cl</button> · gran pagador</li>
                      <li><button type="button" className="link small" onClick={() => { setEmail('c.munoz@banco.cl'); setPw('Passa12345'); setErr({}); }}>c.munoz@banco.cl</button> · banco</li>
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <aside className="relative hidden min-h-[560px] overflow-hidden rounded-3xl bg-[#071d3a] lg:block">
        {imageFailed ? <div className="grid gap-4 p-10 text-white"><Logo white height={44} /><h2>Convierte tus facturas en liquidez, sin esperar el vencimiento</h2></div> : <img src={loginPanel} alt="Passa: convierte tus facturas en liquidez, sin esperar el vencimiento" className="absolute inset-0 h-full w-full object-cover object-left-top" onError={() => setImageFailed(true)} />}
      </aside>
    </div>
  );
}
