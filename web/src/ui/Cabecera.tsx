import type { ReactNode } from 'react';
import type { Textos } from './textos';

export function Cabecera({ t, alVolver, children }: { t: Textos; alVolver: () => void; children?: ReactNode }) {
  return (
    <header>
      <button type="button" className="volver" aria-label={t.volver} onClick={alVolver}>
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <path d="M12.5 4l-6 6 6 6" />
        </svg>
      </button>
      {children}
    </header>
  );
}
