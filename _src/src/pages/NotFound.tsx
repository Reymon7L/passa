import { FileQuestion } from 'lucide-react';
import { useApp } from '../store';
import { Empty } from '../ui';

export default function NotFound() {
  const { go, role } = useApp();
  return (
    <div className="card" style={{ marginTop: 40 }}>
      <Empty icon={<FileQuestion size={18} />} title="No encontramos esta página" text="Puede que el enlace esté mal o que no tengas acceso a esta sección."
        action={<button className="btn primary" onClick={() => go(role === 'pagador' || role === 'banco' ? 'inicio' : 'facturas')}>Ir al inicio</button>} />
    </div>
  );
}
