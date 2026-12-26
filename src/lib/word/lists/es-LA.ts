// The words nobody can say, in Spanish anywhere between Mexico and Spain (docs/dont-say-it.md, "At home"): Mexico's list without what only Mexico says
import { on } from '../on.ts';
import mx from './es-MX.ts';

export default on(mx, {
  dated: { '12-28': mx.dated['12-28'] },
  words: [
    ['plata', 'Hablen de otra cosa.', '«¿Reservamos y ya?»', '«¿Qué harías con un millón?»'],
    ['después', 'O sea, nunca.', '«¿Sacas la basura?»', '«¿Cuándo lo hablamos?»'],
    ['qué', 'Sí oíste.', 'Murmura algo.', 'Grita desde otro cuarto.'],
    ['apúrate', 'De que se llega, se llega.', 'Ponte los zapatos muy despacio.', '«Solo me cambio.»'],
    ['trabajo', 'La cena se pone interesante.', '«¿Qué hiciste hoy?»', '«¿A qué hora sales mañana?»'],
  ],
  without: ['ahorita', 'neta', 'güey', 'mande', 'chamba', 'córrele', 'padre', 'órale', 'no manches', 'lana', 'tacos', 'ándale', 'al rato', 'equis', 'antojo'],
  as: [['Abre el refri', 'Abre la nevera'], ['¿Qué se te antoja?', '¿De qué tienes ganas?'], ['¿Qué hacemos el fin?', '¿Qué hacemos el fin de semana?'], ['lo platicamos', 'lo hablamos'], ['¿Cuándo les marcas?', '¿Cuándo los llamas?'], ['Márcale primero', 'Llámala primero'],
    ['no me has marcado', 'no me has llamado'], ['Échale una cobija', 'Ponle una manta'], ['mi playera', 'mi camiseta'], ['Con este clima se antoja un caldo', 'Con este frío, una sopa']],
});
