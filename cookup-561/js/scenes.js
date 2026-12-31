import './props.js';
import './cositas.js';
import { tunel } from './scenes/tunel.js';
import { parking } from './scenes/parking.js';
import { vaso } from './scenes/vaso.js';
import { edificios } from './scenes/edificios.js';
import { barcelona } from './scenes/barcelona.js';
import { teclado } from './scenes/teclado.js';
import { gigante } from './scenes/gigante.js';
import { coche } from './scenes/coche.js';
import { armario } from './scenes/armario.js';
import { reloj } from './scenes/reloj.js';
import { bolsos } from './scenes/bolsos.js';
import { gato } from './scenes/gato.js';
import { autopista } from './scenes/calle.js';
import { probador, callejon, teles, cama, hotel } from './scenes/sitios.js';
import { amiga, doble, pastel, estudio, espejos } from './scenes/ellas.js';
import { bolsillo, cromo, hundido } from './scenes/cosas.js';

// by the name they have in shots.js
export const scenes = {
  edificios, coche, tunel, teclado, espejos, amiga, armario, vaso, gigante, bolsillo, barcelona, doble, pastel, reloj,
  bolsos, probador, estudio, parking, callejon, teles, cama, hotel, cromo, autopista, hundido,
};

// the old picture is still there, open the page with #foto to go back to it
if (location.hash !== '#foto') scenes.gato = gato;
