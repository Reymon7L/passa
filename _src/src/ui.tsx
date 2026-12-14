import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, CheckCircle2, X, Upload as UploadIcon, FileText, Info, ChevronDown, ArrowDown, ArrowUp, SearchX, Minus, Plus, WandSparkles } from 'lucide-react';

export function Logo({ white = false, height = 33 }: { white?: boolean; height?: number }) {
  const arcs = white ? '#FFFEFA' : '#9AC0F8';
  const circles = white ? '#FFFEFA' : '#2769CC';
  const word = white ? '#FFFEFA' : '#071D3A';
  const jt = white ? '#FFFEFA' : '#4D6E99';
  return (
    <svg height={height} viewBox="0 0 104 33" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Passa, powered by JusToken">
      <path fill={arcs} d="M22.4297 18.6816C20.3266 21.9852 16.6763 24.207 12.4971 24.3193C13.2636 23.6397 13.8756 22.7904 14.2734 21.8291C16.2651 21.3966 18.031 20.3648 19.377 18.9316C19.6978 18.9781 20.0257 19.0039 20.3594 19.0039C21.0814 19.0039 21.7768 18.8901 22.4297 18.6816ZM10.8564 21.9678C10.1339 22.7243 9.11696 23.1973 7.98828 23.1973L7.9873 23.1963C9.1158 23.1961 10.1331 22.724 10.8555 21.9678H10.8564ZM1.33105 6.62305C1.56001 7.65405 2.02274 8.59636 2.66113 9.39258C2.40572 10.271 2.26661 11.1993 2.2666 12.1602C2.26661 13.1413 2.4118 14.0886 2.67773 14.9834C2.04368 15.7752 1.58326 16.7114 1.35352 17.7354C0.490233 16.0649 1.18084e-05 14.1702 0 12.1602L0.00390625 11.8457C0.0515471 9.96805 0.525261 8.1964 1.33105 6.62305ZM22.7227 9.01855C23.6957 9.74128 24.3271 10.8979 24.3271 12.2031C24.3271 14.0846 23.0164 15.6579 21.2588 16.0654V16.0645C23.0155 15.6566 24.325 14.0839 24.3252 12.2031C24.3252 10.8985 23.6949 9.74151 22.7227 9.01855ZM12.4775 0C16.7103 0.107214 20.4032 2.37861 22.498 5.74707C21.8254 5.52438 21.1067 5.40234 20.3594 5.40234C20.051 5.40235 19.7477 5.42411 19.4502 5.46387C18.0854 3.97952 16.2736 2.91351 14.2275 2.47949C13.8183 1.5189 13.1933 0.673508 12.415 0H12.4775Z" />
      <path fill={circles} d="M10.8194 19.2301C10.8194 17.6651 9.55065 16.3964 7.98562 16.3964C6.42059 16.3964 5.15188 17.6651 5.15188 19.2301C5.15189 20.7952 6.42059 22.0639 7.98562 22.0639C9.55064 22.0639 10.8194 20.7952 10.8194 19.2301ZM23.1915 12.2012C23.1915 10.6361 21.9228 9.36743 20.3577 9.36743C18.7927 9.36743 17.524 10.6361 17.524 12.2012C17.524 13.7662 18.7927 15.0349 20.3577 15.0349C21.9228 15.0349 23.1915 13.7662 23.1915 12.2012ZM10.8016 5.14174C10.8016 3.57671 9.53293 2.308 7.96791 2.308C6.40288 2.308 5.13417 3.57671 5.13417 5.14174C5.13417 6.70676 6.40288 7.97547 7.96791 7.97547C9.53293 7.97547 10.8016 6.70676 10.8016 5.14174ZM13.0863 19.2301C13.0863 22.0472 10.8027 24.3309 7.98562 24.3309C5.16857 24.3309 2.8849 22.0472 2.8849 19.2301C2.8849 16.4131 5.16857 14.1294 7.98562 14.1294C10.8027 14.1294 13.0863 16.4131 13.0863 19.2301ZM25.4585 12.2012C25.4585 15.0182 23.1748 17.3019 20.3577 17.3019C17.5407 17.3019 15.257 15.0182 15.257 12.2012C15.257 9.38411 17.5407 7.10044 20.3577 7.10044C23.1748 7.10044 25.4585 9.38411 25.4585 12.2012ZM13.0686 5.14174C13.0686 7.95878 10.785 10.2425 7.96791 10.2425C5.15086 10.2425 2.86719 7.95878 2.86719 5.14174C2.86719 2.32469 5.15086 0.0410155 7.96791 0.0410156C10.785 0.041016 13.0686 2.32469 13.0686 5.14174Z" />
      <path fill={word} fillRule="evenodd" d="M55.0858 8.14195C56.2736 8.14195 57.25 8.42674 58.0147 8.99622C58.5934 9.40612 59.0243 9.94127 59.3082 10.6013V8.36168H61.7243V20.8091H59.3082V18.6802C59.0093 19.3086 58.5538 19.8312 57.9414 20.2476C57.1279 20.7845 56.1517 21.0531 55.0127 21.0531C53.89 21.0531 52.9056 20.7845 52.0595 20.2476C51.2296 19.7106 50.5787 18.9622 50.1068 18.0022C49.6513 17.0422 49.4236 15.9194 49.4236 14.6341C49.4236 13.3325 49.6594 12.1935 50.1312 11.2173C50.603 10.241 51.2621 9.48446 52.1082 8.94752C52.9543 8.41058 53.9468 8.14196 55.0858 8.14195ZM55.6227 10.241C54.5 10.241 53.6213 10.6314 52.9868 11.4124C52.3522 12.1771 52.0351 13.2511 52.0351 14.6341C52.0351 15.9846 52.3522 17.0423 52.9868 17.8071C53.6376 18.5555 54.5246 18.9298 55.6473 18.9298C56.7862 18.9298 57.673 18.5474 58.3075 17.7827C58.9583 17.0017 59.2838 15.9277 59.2838 14.561C59.2838 13.2268 58.9584 12.1771 58.3075 11.4124C57.6567 10.6314 56.7616 10.241 55.6227 10.241Z" />
      <path fill={word} d="M69.446 8.1176C70.8941 8.1176 72.0575 8.44307 72.9361 9.09391C73.831 9.74475 74.3354 10.656 74.4493 11.8275H72.1062C72.0086 11.2417 71.724 10.7942 71.2522 10.485C70.7966 10.1596 70.1701 9.9969 69.3729 9.99688C68.6245 9.99688 68.0468 10.1352 67.64 10.4117C67.2495 10.672 67.0542 11.0382 67.0542 11.5101C67.0542 11.9005 67.2005 12.226 67.4933 12.4864C67.8025 12.7467 68.3071 12.9663 69.0068 13.1453L71.0568 13.6578C72.2446 13.9506 73.1396 14.4308 73.7417 15.0979C74.3437 15.7487 74.6446 16.5379 74.6446 17.4653C74.6446 18.588 74.2052 19.4666 73.3266 20.1012C72.4642 20.7357 71.252 21.0531 69.69 21.0531C68.063 21.0531 66.7694 20.6951 65.8094 19.9791C64.8495 19.2632 64.3044 18.2545 64.1742 16.9528H66.5173C66.6312 17.6687 66.9565 18.2219 67.4933 18.6124C68.0465 18.9866 68.7951 19.1738 69.7387 19.1739C70.5686 19.1739 71.2033 19.0273 71.6427 18.7344C72.0819 18.4415 72.3016 18.0266 72.3016 17.4897C72.3015 17.0992 72.1714 16.7737 71.9111 16.5134C71.667 16.2368 71.1788 16.0091 70.4466 15.8301L68.4453 15.3663C67.1925 15.0572 66.257 14.6015 65.6387 13.9995C65.0367 13.3812 64.7354 12.6247 64.7354 11.7298C64.7354 10.6071 65.1504 9.72847 65.9802 9.09391C66.8263 8.44307 67.9816 8.1176 69.446 8.1176Z" />
      <path fill={word} d="M81.4586 8.1176C82.9067 8.11761 84.0701 8.44307 84.9487 9.09391C85.8436 9.74474 86.348 10.656 86.4619 11.8275H84.1188C84.0212 11.2417 83.7364 10.7942 83.2646 10.485C82.809 10.1596 82.1825 9.99688 81.3853 9.99688C80.6368 9.99689 80.0591 10.1351 79.6524 10.4117C79.2619 10.672 79.0668 11.0382 79.0668 11.5101C79.0668 11.9005 79.2131 12.226 79.506 12.4864C79.8151 12.7467 80.3196 12.9663 81.0192 13.1453L83.0695 13.6578C84.2572 13.9506 85.152 14.4308 85.754 15.0979C86.3561 15.7487 86.657 16.5379 86.657 17.4653C86.657 18.588 86.2178 19.4666 85.3392 20.1012C84.4769 20.7357 83.2647 21.0531 81.7027 21.0531C80.0756 21.0531 78.7821 20.6951 77.8221 19.9791C76.8621 19.2632 76.317 18.2545 76.1869 16.9528H78.5297C78.6436 17.6687 78.9691 18.2219 79.506 18.6124C80.0592 18.9866 80.8077 19.1739 81.7514 19.1739C82.5812 19.1739 83.2157 19.0273 83.655 18.7344C84.0943 18.4415 84.3142 18.0266 84.3142 17.4897C84.3142 17.0992 84.1841 16.7737 83.9237 16.5134C83.6797 16.2368 83.1914 16.0091 82.4593 15.8301L80.458 15.3663C79.2051 15.0572 78.2694 14.6016 77.6511 13.9995C77.0491 13.3812 76.7481 12.6246 76.7481 11.7298C76.7481 10.6071 77.163 9.72847 77.9928 9.09391C78.8389 8.44307 79.9942 8.1176 81.4586 8.1176Z" />
      <path fill={word} fillRule="evenodd" d="M94.222 8.14195C95.4098 8.14195 96.386 8.42678 97.1507 8.99622C97.7295 9.40622 98.1605 9.94158 98.4444 10.6018V8.36168H100.861V20.8091H98.4444V18.6802C98.1455 19.3086 97.69 19.8311 97.0776 20.2476C96.2641 20.7845 95.2877 21.0531 94.1487 21.0531C93.0261 21.0531 92.0418 20.7845 91.1957 20.2476C90.3659 19.7106 89.7149 18.9622 89.2431 18.0022C88.7875 17.0422 88.5598 15.9195 88.5598 14.6341C88.5598 13.3324 88.7956 12.1935 89.2674 11.2173C89.7393 10.241 90.3983 9.48446 91.2444 8.94752C92.0905 8.41057 93.0831 8.14195 94.222 8.14195ZM94.7589 10.241C93.6363 10.241 92.7576 10.6314 92.123 11.4124C91.4885 12.1771 91.1711 13.2511 91.1711 14.6341C91.1711 15.9846 91.4885 17.0423 92.123 17.8071C92.7738 18.5555 93.6606 18.9298 94.7832 18.9298C95.9222 18.9298 96.8092 18.5474 97.4437 17.7827C98.0946 17.0017 98.42 15.9277 98.4201 14.561C98.4201 13.2268 98.0946 12.1771 97.4437 11.4124C96.7929 10.6314 95.8978 10.241 94.7589 10.241Z" />
      <path fill={word} fillRule="evenodd" d="M42.3503 3.23633C43.6194 3.23634 44.7015 3.44784 45.5964 3.87087C46.4913 4.29392 47.1746 4.89612 47.6464 5.6771C48.1345 6.45809 48.3787 7.38552 48.3787 8.45936C48.3786 9.5495 48.1345 10.4933 47.6464 11.2906C47.1746 12.0716 46.4829 12.6816 45.5718 13.1209C44.6769 13.5602 43.6031 13.7798 42.3503 13.7798H37.4934V20.8091H34.9062V3.23633H42.3503ZM37.4934 11.6321H42.2283C43.3835 11.6321 44.2622 11.3556 44.8642 10.8024C45.4825 10.2492 45.7915 9.47624 45.7915 8.48371C45.7915 7.47492 45.4905 6.70192 44.8885 6.16498C44.2865 5.62808 43.3997 5.35971 42.2283 5.35969H37.4934V11.6321Z" />
      <text x="34.9" y="30.2" fontSize="5.3" fontFamily="Geist Sans, system-ui" fontWeight="500" fill={jt}>powered by</text>
      <path fill={jt} fillRule="evenodd" d="M72.4427 26.9556C71.8625 26.3754 70.9218 26.3754 70.3416 26.9556C69.7625 27.5347 69.7657 28.4808 70.347 29.0621C70.9343 29.6494 71.89 29.6525 72.4751 29.0675L75.2591 26.2834L77.0078 28.0321L75.2619 29.7781L74.1124 28.6285L74.5094 28.2315L75.2619 28.984L76.2138 28.0321L75.2591 27.0775L72.8721 29.4645C72.0656 30.2711 70.7543 30.2634 69.95 29.4591C69.1516 28.6608 69.144 27.3592 69.9446 26.5586C70.7441 25.7591 72.0403 25.7591 72.8397 26.5586L73.7219 27.4408L73.3249 27.8378L72.4427 26.9556Z" />
      <text x="78" y="30.1" fontSize="5.6" fontFamily="Geist Sans, system-ui" fontWeight="600" fill={jt}>JusToken</text>
    </svg>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'ok' | 'warn' | 'err' | 'info' | 'neutral' | 'primary'; children: React.ReactNode }) {
  return <span className={'badge ' + tone}>{children}</span>;
}

export function Tabs<T extends string>({ value, onChange, items, pills }: { value: T; onChange: (v: T) => void; items: { id: T; label: string }[]; pills?: boolean }) {
  return (
    <div className={'tabs' + (pills ? ' pills' : '')} role="tablist">
      {items.map((i) => (
        <button key={i.id} role="tab" aria-selected={i.id === value} className={i.id === value ? 'on' : ''} onClick={() => onChange(i.id)}>
          {i.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({ title, desc, children, onClose, actions, wide }: { title: string; desc?: React.ReactNode; children?: React.ReactNode; onClose: () => void; actions: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'dialog' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <div className="between">
          <h2>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Cerrar"><X size={16} /></button>
        </div>
        {desc && <div className="muted">{desc}</div>}
        {children}
        <div className="actions">{actions}</div>
      </div>
    </div>
  );
}

export function Toast({ text, sub, onClose }: { text: string; sub?: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4500);
    return () => clearTimeout(t);
  }, [text, onClose]);
  return (
    <div className="toast" role="status">
      <CheckCircle2 size={18} color="#15803d" />
      <div className="grow">
        <div style={{ fontWeight: 600 }}>{text}</div>
        {sub && <div className="muted small">{sub}</div>}
      </div>
      <button className="btn ghost sm" onClick={onClose} aria-label="Cerrar"><X size={14} /></button>
    </div>
  );
}

export function Alert({ tone = 'plain', title, children, action }: { tone?: 'plain' | 'info' | 'err' | 'warn' | 'ok'; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={'alert ' + tone} style={{ alignItems: 'flex-start' }}>
      {tone === 'ok' ? <CheckCircle2 size={16} style={{ marginTop: 2, flexShrink: 0 }} /> : <CircleAlert size={16} style={{ marginTop: 2, flexShrink: 0 }} />}
      <div>
        <div style={{ fontWeight: 600 }}>{title}</div>
        {children && <div className="muted">{children}</div>}
      </div>
      {action && <div style={{ marginLeft: 'auto' }}>{action}</div>}
    </div>
  );
}

// KPI. Si equivale a un filtro de la tabla, se puede tocar: "Ver en la tabla" lo aplica y "Quitar filtro" lo saca.
export function Stat({ label, value, detail, onFilter, active }: { label: string; value: string; detail?: string; onFilter?: () => void; active?: boolean }) {
  if (!onFilter) return (
    <div className="stat">
      <div className="muted">{label}</div>
      <div className="v mono">{value}</div>
      {detail && <div className="muted small">{detail}</div>}
    </div>
  );
  return (
    <button type="button" className={'stat filterable' + (active ? ' active' : '')} aria-pressed={!!active} onClick={onFilter}>
      <div className="muted">{label}</div>
      <div className="v mono">{value}</div>
      {detail && <div className="muted small">{detail}</div>}
      <span className="stat-link">{active ? 'Quitar filtro' : 'Ver en la tabla'}</span>
    </button>
  );
}

export function Empty({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="ic">{icon}</div>
      <h3>{title}</h3>
      <div className="muted" style={{ maxWidth: 380 }}>{text}</div>
      {action}
    </div>
  );
}

export function PageHead({ title, sub, crumbs, actions }: { title: React.ReactNode; sub?: React.ReactNode; crumbs?: { label: string; go?: () => void }[]; actions?: React.ReactNode }) {
  return (
    <div className="between" style={{ alignItems: 'flex-end', marginBottom: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        {crumbs && (
          <div className="crumbs">
            {crumbs.map((c, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span>/</span>}
                {c.go ? <button onClick={c.go}>{c.label}</button> : <span>{c.label}</span>}
              </React.Fragment>
            ))}
          </div>
        )}
        <h1>{title}</h1>
        {sub && <div className="muted">{sub}</div>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function Card({ title, sub, children, actions, pad = true, className = '' }: { title?: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode; pad?: boolean; className?: string }) {
  return (
    <section className={'card ' + className}>
      {(title || actions) && (
        <div className="between" style={{ padding: '20px 22px 0', alignItems: 'flex-start' }}>
          <div>{title && <h3>{title}</h3>}{sub && <div className="muted small" style={{ marginTop: 4 }}>{sub}</div>}</div>
          {actions}
        </div>
      )}
      <div style={{ padding: pad ? '14px 22px 20px' : title || actions ? '14px 0 0' : 0 }}>{children}</div>
    </section>
  );
}

export function KV({ k, v, strong }: { k: React.ReactNode; v: React.ReactNode; strong?: boolean }) {
  return <div className={'kv' + (strong ? ' strong' : '')}><span>{k}</span><span className="mono">{v}</span></div>;
}

export function Stepper({ steps }: { steps: { t: string; s: string; state: 'done' | 'current' | 'pending' | 'error' }[] }) {
  return (
    <div className="card stepper" style={{ ['--n' as string]: steps.length } as React.CSSProperties}>
      {steps.map((x) => (
        <div key={x.t} className={'st ' + x.state}>
          <div className="bar" />
          <div style={{ fontWeight: 600 }}>{x.t}</div>
          <div className="muted small">{x.s}</div>
        </div>
      ))}
    </div>
  );
}

export function Steps({ items }: { items: { t: string; s: string }[] }) {
  return (
    <div className="steps">
      {items.map((x, i) => (
        <div key={x.t} className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <span className="num">{i + 1}</span>
          <div><div style={{ fontWeight: 600 }}>{x.t}</div><div className="muted">{x.s}</div></div>
        </div>
      ))}
    </div>
  );
}

// Carga de archivos simulada: un clic "sube" un archivo de ejemplo
export function Upload({ label, hint, files, onAdd, sample, multiple = true }: { label: string; hint: string; files: string[]; onAdd: (f: string) => void; sample: string; multiple?: boolean }) {
  const can = multiple || files.length === 0;
  return (
    <div className="stack" style={{ gap: 8 }}>
      {can && (
        <button type="button" className="drop" onClick={() => onAdd(files.includes(sample) ? sample.replace(/(\.\w+)$/, '-' + (files.length + 1) + '$1') : sample)}>
          <UploadIcon size={18} />
          <div style={{ fontWeight: 500, marginTop: 6 }}>{label}</div>
          <div className="muted small">{hint}</div>
        </button>
      )}
      {files.map((f) => (
        <div key={f} className="file"><span className="row"><FileText size={16} />{f}</span><span className="muted small">240 KB</span></div>
      ))}
    </div>
  );
}

export function RadioCard({ on, title, text, onClick }: { on: boolean; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" className={'radio-card' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on}>
      <div style={{ fontWeight: 600 }}>{title}</div>
      <div className="muted small">{text}</div>
    </button>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="search"><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
  );
}

export function SelBar({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) {
  return <div className="selbar"><div>{children}</div><div className="row">{actions}</div></div>;
}

export function Field({ label, hint, error, children }: { label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {error ? <span className="err-text">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

// Explica por qué una fila no se puede elegir (hover y foco con teclado)
export function Tip({ text }: { text: string }) {
  // La burbuja va en position: fixed para que no la corte una tabla con scroll horizontal
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const show = () => { const r = ref.current?.getBoundingClientRect(); if (r) setPos({ x: Math.max(8, Math.min(r.left - 6, window.innerWidth - 248)), y: r.bottom + 8 }); };
  const hide = () => setPos(null);
  return (
    <span ref={ref} className="tip" tabIndex={0} aria-label={text} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      <Info size={15} />
      {pos && <span className="tip-bubble" role="tooltip" style={{ display: 'block', position: 'fixed', left: pos.x, top: pos.y }}>{text}</span>}
    </span>
  );
}

// Máscaras de input: formatean mientras se escribe
export const mask = {
  rut(v: string) {
    const c = v.replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
    if (c.length < 2) return c;
    const body = c.slice(0, -1).replace(/K/g, '');
    return body.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + c.slice(-1);
  },
  money(v: string) {
    const n = v.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12);
    return n ? '$' + n.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  },
  pct(v: string) {
    const c = v.replace(/\./g, ',').replace(/[^0-9,]/g, '');
    const [a, ...rest] = c.split(',');
    return (a.slice(0, 3) + (rest.length ? ',' + rest.join('').slice(0, 2) : ''));
  },
  date(v: string) {
    const d = v.replace(/\D/g, '').slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
  },
  int(v: string, max = 3) { return v.replace(/\D/g, '').slice(0, max); },
  account(v: string) { return v.replace(/[^0-9 -]/g, '').replace(/\s{2,}/g, ' ').slice(0, 20); },
};
export const num = (v: string) => Number(v.replace(/\D/g, '')) || 0;

// Requisitos de contraseña que se tildan mientras se escribe
export const pwRules = (pw: string) => [
  { ok: pw.length >= 10, t: 'Mínimo 10 caracteres' },
  { ok: /[A-ZÁÉÍÓÚÑ]/.test(pw), t: 'Una mayúscula' },
  { ok: /\d/.test(pw), t: 'Un número' },
];
export const pwValid = (pw: string) => pwRules(pw).every((r) => r.ok);
export function PasswordRules({ pw, tried }: { pw: string; tried?: boolean }) {
  return (
    <ul className="pw-rules" aria-live="polite">
      {pwRules(pw).map((r) => (
        <li key={r.t} className={r.ok ? 'ok' : tried ? 'bad' : ''}>
          {r.ok ? <CheckCircle2 size={14} /> : tried ? <X size={14} /> : <span className="dot" />}{r.t}
        </li>
      ))}
    </ul>
  );
}

// ---- Patrón de tablas: buscador + Estado (multiselect) + Limpiar filtros + contador ----
export type Opt = { v: string; l: string; n?: number };

export function MultiSelect({ label, options, value, onChange }: { label: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('keydown', esc); };
  }, [open]);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="msel" ref={ref}>
      <button type="button" className={'btn secondary msel-btn' + (value.length ? ' on' : '')} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}{value.length > 0 && <span className="msel-n">({value.length})</span>}<ChevronDown size={14} />
      </button>
      {open && (
        <div className="msel-pop" role="listbox" aria-multiselectable="true" aria-label={label}>
          {options.map((o) => (
            <label key={o.v} className="msel-opt" role="option" aria-selected={value.includes(o.v)}>
              <input type="checkbox" className="check" checked={value.includes(o.v)} onChange={() => toggle(o.v)} />
              <span className="grow">{o.l}</span>{o.n !== undefined && <span className="muted small">{o.n}</span>}
            </label>
          ))}
          {value.length > 0 && <div className="msel-foot"><button type="button" className="link small" onClick={() => onChange([])}>Quitar selección</button></div>}
        </div>
      )}
    </div>
  );
}

export function Toolbar({ q, setQ, placeholder, children, active, onClear, count }: { q: string; setQ: (v: string) => void; placeholder: string; children?: React.ReactNode; active: boolean; onClear: () => void; count: string }) {
  return (
    <div className="toolbar">
      <SearchBox value={q} onChange={setQ} placeholder={placeholder} />
      {children}
      {active && <button type="button" className="link small" onClick={onClear}>Limpiar filtros</button>}
      <span className="grow" />
      <span className="muted small" aria-live="polite">{count}</span>
    </div>
  );
}

export function NoResults({ onClear }: { onClear: () => void }) {
  return <Empty icon={<SearchX size={18} />} title="No hay resultados con estos filtros" text="Prueba con otras palabras o quita algún filtro." action={<button className="btn secondary sm" onClick={onClear}>Limpiar filtros</button>} />;
}

export const normText = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Filtro genérico: texto + un campo de estado (multiselect). Devuelve filas, opciones con conteo y helpers.
export function useTable<T>(rows: T[], opts: { text: (r: T) => string; status?: (r: T) => string; statusOrder?: string[]; initial?: string[]; extra?: Record<string, (r: T) => boolean>; noSort?: boolean }) {
  const [q, setQ] = useState('');
  const [st, setSt] = useState<string[]>(opts.initial ?? []);
  const [ex, setEx] = useState<string | null>(null);
  const rank = (v: string) => { const i = opts.statusOrder?.indexOf(v) ?? -1; return i < 0 ? 999 : i; };
  const byText = rows.filter((r) => !q.trim() || normText(opts.text(r)).includes(normText(q.trim())));
  let filtered = byText.filter((r) => (!st.length || !opts.status || st.includes(opts.status(r))) && (!ex || !opts.extra?.[ex] || opts.extra[ex](r)));
  // Por defecto, las filas van en el orden de urgencia de los estados (lo que hay que hacer primero, arriba)
  if (opts.status && opts.statusOrder && !opts.noSort) filtered = filtered.map((r, i) => [r, i] as const).sort((a, b) => rank(opts.status!(a[0])) - rank(opts.status!(b[0])) || a[1] - b[1]).map((x) => x[0]);
  const options: Opt[] = useMemo(() => {
    if (!opts.status) return [];
    const counts = new Map<string, number>();
    rows.forEach((r) => counts.set(opts.status!(r), (counts.get(opts.status!(r)) ?? 0) + 1));
    const keys = [...counts.keys()].sort((a, b) => (opts.statusOrder ? rank(a) - rank(b) : a.localeCompare(b)));
    return keys.map((k) => ({ v: k, l: k, n: counts.get(k) }));
  }, [rows, opts.status, opts.statusOrder]);
  const active = !!q.trim() || st.length > 0 || !!ex;
  const clear = () => { setQ(''); setSt([]); setEx(null); };
  // KPI: alterna un filtro de estado exacto. Si no hay filas con esos estados, el KPI no filtra.
  const only = (vals0: string[]): { active?: boolean; onFilter?: () => void } => {
    const vals = vals0.filter((v) => options.some((o) => o.v === v));
    if (!vals.length) return {};
    return { active: !ex && st.length === vals.length && vals.every((v) => st.includes(v)), onFilter: () => { setEx(null); setSt((cur) => (cur.length === vals.length && vals.every((v) => cur.includes(v)) ? [] : vals)); } };
  };
  // KPI que no es un estado (por ejemplo "Por cobrar este mes")
  const onlyIf = (key: string): { active?: boolean; onFilter?: () => void } => ({ active: ex === key, onFilter: () => { setSt([]); setEx((cur) => (cur === key ? null : key)); } });
  return { q, setQ, st, setSt, filtered, options, active, clear, only, onlyIf };
}

export function SortTh({ label, dir, onClick, className = '' }: { label: string; dir: 'asc' | 'desc' | null; onClick: () => void; className?: string }) {
  return (
    <th className={className} aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}>
      <button type="button" className="th-sort" onClick={onClick}>{label}{dir === 'asc' ? <ArrowUp size={12} /> : dir === 'desc' ? <ArrowDown size={12} /> : <ArrowDown size={12} className="faint" />}</button>
    </th>
  );
}

// Número con flechitas: − / + y teclas ↑ ↓. Se usa para porcentajes, plazos y días.
export function NumField({ value, onChange, step = 1, min, max, decimals = 0, suffix, label, width = 88 }: { value: number; onChange: (v: number) => void; step?: number; min: number; max: number; decimals?: number; suffix?: string; label: string; width?: number }) {
  const fmt = (n: number) => n.toFixed(decimals).replace('.', ',');
  const [txt, setTxt] = useState(fmt(value));
  const focused = useRef(false);
  // Mientras escribe no se reformatea; al salir del campo sí
  useEffect(() => { if (!focused.current) setTxt(fmt(value)); }, [value]);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const set = (n: number) => { const c = Number(clamp(n).toFixed(decimals)); onChange(c); setTxt(fmt(c)); };
  const n = Number(txt.replace(',', '.'));
  const out = txt !== '' && (isNaN(n) || n < min || n > max);
  return (
    <div className="numfield">
      <div className={'numbox' + (out ? ' bad' : '')}>
        <button type="button" className="numbtn" aria-label={'Bajar ' + label} disabled={value <= min} onClick={() => set(value - step)}><Minus size={14} /></button>
        <input className="mono" style={{ width }} inputMode={decimals ? 'decimal' : 'numeric'} aria-label={label} value={txt}
          onChange={(e) => { const t = e.target.value.replace(/[^0-9,.]/g, '').replace('.', ','); setTxt(t); const v = Number(t.replace(',', '.')); if (t !== '' && !isNaN(v) && v >= min && v <= max) onChange(v); }}
          onFocus={() => { focused.current = true; }}
          onBlur={() => { focused.current = false; set(isNaN(n) || txt === '' ? value : n); }}
          onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); set(value + step); } if (e.key === 'ArrowDown') { e.preventDefault(); set(value - step); } }} />
        <button type="button" className="numbtn" aria-label={'Subir ' + label} disabled={value >= max} onClick={() => set(value + step)}><Plus size={14} /></button>
      </div>
      {suffix && <span className="muted">{suffix}</span>}
    </div>
  );
}

export function Select({ value, onChange, options, label, width }: { value: string; onChange: (v: string) => void; options: { v: string; l: string }[]; label: string; width?: number }) {
  return (
    <div className="selwrap" style={width ? { width } : undefined}>
      <select className="input" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
      <ChevronDown size={14} className="selchev" />
    </div>
  );
}

// Confirmación para decisiones importantes: título en pregunta, qué cambia, aviso de historial y CTA con el mismo verbo.
export type Ask = { title: string; text: React.ReactNode; cta: string; danger?: boolean; impact?: React.ReactNode; onOk: () => void; audit?: boolean };
export function useConfirm(): [(a: Ask) => void, React.ReactNode] {
  const [a, setA] = useState<Ask | null>(null);
  const close = () => setA(null);
  const node = a ? (
    <Dialog title={a.title} desc={a.text} onClose={close}
      actions={<><button className="btn secondary" onClick={close}>Volver</button><button className={'btn ' + (a.danger ? 'danger' : 'primary')} onClick={() => { const f = a.onOk; close(); f(); }}>{a.cta}</button></>}>
      {a.impact && <div className="alert warn" style={{ alignItems: 'flex-start' }}><CircleAlert size={16} style={{ marginTop: 2, flexShrink: 0 }} /><div>{a.impact}</div></div>}
      {a.audit !== false && <div className="muted small">Queda en el historial con tu usuario.</div>}
    </Dialog>
  ) : null;
  return [setA, node];
}

// Solo para la demo: completa el formulario con datos de ejemplo
export function DemoFill({ onClick, label = 'Completar con datos de ejemplo (demo)' }: { onClick: () => void; label?: string }) {
  return <button type="button" className="demo-fill" onClick={onClick}><WandSparkles size={14} />{label}</button>;
}
