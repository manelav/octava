import { desdeNotacion, type Linea } from '../dominio/apertura';

export interface Apertura {
  readonly id: string;
  readonly lineas: readonly Linea[];
}

const linea = (id: string, color: 'w' | 'b', jugadas: string, ideas: string): Linea => ({ id, color, jugadas: desdeNotacion(jugadas), ideas: ideas.split(' ') });

/** Las claves de las ideas están en `textos.ts`. Las jugadas propias se comprobaron con Stockfish a profundidad 17. */
export const APERTURAS: readonly Apertura[] = [
  {
    id: 'italiana',
    lineas: [
      linea('italiana-tranquila', 'w', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1', 'centro-e4 ataca-e5 alfil-f7 prepara-d4 protege-e4 enroque torre-e1'),
      linea('italiana-caballos', 'w', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3', 'centro-e4 ataca-e5 alfil-f7 defiende-e4 enroque torre-e1 prepara-d4'),
      linea('italiana-cebo', 'w', 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O d6 d3 Nf6 c3', 'centro-e4 ataca-e5 alfil-f7 no-piques enroque protege-e4 mina-d4'),
    ],
  },
  {
    id: 'contra-e4',
    lineas: [
      linea('e4-pastor', 'b', 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Ne2 Bg7 d3 d6', 'centro-e5 defiende-e5 cierra-f7 tapa-f7 alfil-g7 peon-d6'),
      linea('e4-italiana', 'b', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', 'centro-e5 defiende-e5 alfil-f2 ataca-e4 peon-d6 enroque'),
      linea('e4-espanola', 'b', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6', 'centro-e5 defiende-e5 pregunta ataca-e4 alfil-e7 echa-alfil peon-d6'),
    ],
  },
  {
    id: 'contra-d4',
    lineas: [
      linea('d4-gambito', 'b', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6', 'centro-d5 sosten-d5 refuerza-d5 desclava enroque pregunta-h6 salida-c8'),
      linea('d4-londres', 'b', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6', 'centro-d5 controla-e4 golpe-c5 presiona-d4 peon-e6 cambia-alfil'),
      linea('d4-tranquila', 'b', 'd4 d5 Nf3 Nf6 e3 e6 Bd3 c5 O-O Nc6 c3 Bd6', 'centro-d5 controla-e4 peon-e6 golpe-c5 presiona-d4 alfil-d6'),
    ],
  },
];

export const LINEAS: readonly Linea[] = APERTURAS.flatMap((a) => a.lineas);
