import { useState } from 'react';
import { LifeBuoy, Search, ChevronDown } from 'lucide-react';
import { useApp } from '../store';
import { PageHead, Card, Empty, SearchBox } from '../ui';

type Faq = { q: string; a: string };

const FAQ: Record<'proveedor' | 'pagador' | 'banco', Faq[]> = {
  proveedor: [
    { q: '¿Cuánto tarda la decisión de una anticipación?', a: 'Se decide en 24 horas hábiles. Si no se decide a tiempo, la solicitud expira y la factura vuelve a estar disponible.' },
    { q: '¿Cómo se calcula lo que recibo?', a: 'Antes de solicitar ves la tasa de interés mensual y el monto que vas a recibir. Cuando se aprueba la solicitud, la tasa queda fija.' },
    { q: '¿Puedo anticipar solo una parte de una factura?', a: 'Sí, cualquier monto hasta lo disponible. El resto lo cobras al vencimiento o lo transfieres.' },
    { q: '¿Qué es la cesión?', a: 'Es el traspaso del derecho a cobrar la factura. Se hace en el SII, fuera de Passa, solo la primera vez que se anticipa o transfiere la factura y siempre por la factura completa. Después el banco verifica que se hizo.' },
    { q: 'Me transfirieron una parte de una factura. ¿Qué puedo hacer?', a: 'Puedes esperar el vencimiento, anticiparla o volver a transferirla. Al anticiparla se usa la comisión del proveedor original de la factura.' },
    { q: '¿Cómo le transfiero a otro proveedor?', a: 'Lo identificas por su razón social y su RUT. Si no está en Passa, le llega un correo para registrarse y la transferencia se ejecuta sola cuando el banco aprueba su registro. Transferir no tiene comisión.' },
  ],
  pagador: [
    { q: '¿A quién le pago cada factura?', a: 'Las facturas cedidas se las pagas completas al banco, aunque tengan varios dueños. Las demás, directo al proveedor. En el detalle de cada factura dice a quién.' },
    { q: '¿Quién carga las facturas?', a: 'El banco, con las facturas que ya aceptaste. Tus proveedores las ven apenas el banco las carga.' },
    { q: '¿Registro mis pagos en Passa?', a: 'No. Sigues la operación: los pagos los registra solo el banco.' },
    { q: '¿Cuándo puede operar un proveedor que invité?', a: 'Cuando se registra y el banco aprueba el registro. Si todavía no se registró, puedes reenviarle la invitación.' },
  ],
  banco: [
    { q: '¿Cargar una factura usa el límite del gran pagador?', a: 'No. El límite lo ocupa cada anticipación aprobada, por el valor nominal, y lo devuelve el rechazo o el pago de la factura.' },
    { q: '¿Qué pasa si no decido una anticipación a tiempo?', a: 'Expira a las 24 horas hábiles y las facturas vuelven a estar disponibles. El plazo se cambia en Condiciones › Reglas de operación.' },
    { q: '¿Qué pasa si una cesión se rechaza?', a: 'Se rechaza la anticipación entera, o se cancela la transferencia, y se libera el límite. Le avisamos al proveedor por correo.' },
    { q: '¿Cómo reparto un pago?', a: 'Confirma el pago al vencimiento, descarga el archivo para el reparto, paga a cada dueño fuera de Passa y confirma el reparto. La factura queda liquidada.' },
    { q: '¿Cómo sumo a alguien del banco?', a: 'Pídeselo a JusToken e indica qué permisos tiene que tener. JusToken crea el usuario y le llega un correo para ingresar.' },
  ],
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function Ayuda() {
  const { role } = useApp();
  const key = role === 'banco' ? 'banco' : role === 'pagador' ? 'pagador' : 'proveedor';
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const faqs = FAQ[key].filter((f) => !q.trim() || norm(f.q + ' ' + f.a).includes(norm(q.trim())));

  return (
    <div className="help">
      <PageHead title="Ayuda" sub="Respuestas a las dudas más comunes." />
      <section className="mb-6">
        <div className="between mb-4" style={{ alignItems: 'center' }}>
          <h3 className="help-h" style={{ margin: 0 }}>Preguntas frecuentes</h3>
          <SearchBox value={q} onChange={(v) => { setQ(v); setOpen(null); }} placeholder="Busca una pregunta" />
        </div>
        <div className="card faq">
          {faqs.length ? faqs.map((f, i) => (
            <div key={f.q} className={'faq-item' + (open === i ? ' open' : '')}>
              <button className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>{f.q}</span><ChevronDown size={16} />
              </button>
              {open === i && <div className="faq-a">{f.a}</div>}
            </div>
          )) : <Empty icon={<Search size={18} />} title={`No encontramos respuestas para "${q.trim()}"`} text="Prueba con otras palabras." />}
        </div>
      </section>

      <Card title="¿No encontraste lo que buscabas?">
        <div className="row" style={{ gap: 8 }}><LifeBuoy size={16} /> Contacta al administrador de tu empresa o usa los canales que ya conoces.</div>
      </Card>

    </div>
  );
}
