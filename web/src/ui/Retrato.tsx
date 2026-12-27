import { Pieza } from './Pieza';

const PIEZAS = ['p', 'b', 'n', 'r', 'b', 'r', 'k', 'q'];

/** Cada jefe es una pieza; en el modo infinito, el rival es siempre un rey. */
export function Retrato({ jefe }: { jefe: number | null }) {
  return (
    <span className="retrato">
      <Pieza tipo={jefe === null ? 'k' : (PIEZAS[jefe - 1] ?? 'k')} clase="negra" />
    </span>
  );
}
