import '@fontsource-variable/bricolage-grotesque';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { almacenLocal } from './infraestructura/almacen-local';
import { crearMotor } from './infraestructura/motor-stockfish';
import { hoyLocal } from './infraestructura/reloj';
import { App } from './ui/App';
import './ui/estilos.css';
import { idiomaInicial } from './ui/textos';

const idioma = idiomaInicial(navigator.language);
document.documentElement.lang = idioma;
const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta #raiz en index.html');
createRoot(raiz).render(
  <StrictMode>
    <App almacen={almacenLocal} motor={crearMotor()} hoy={hoyLocal} idioma={idioma} />
  </StrictMode>,
);
