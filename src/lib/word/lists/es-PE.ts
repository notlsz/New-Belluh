// The words nobody can say, in Peru (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import es from './es-LA.ts';

export default on(es, {
  dated: {
    '07-28': ['feriado', 'Disfrútalo y ya.', '«¿Por qué no hay nadie en la oficina?»', '«¿Qué hacemos hoy?»'],
    '12-28': es.dated['12-28'],
  },
  words: [
    ['ahorita', 'Puede ser hoy. Puede ser nunca.', '«¿Lavas los platos?»', '«¿Cuándo llegas?»'],
    ['normal', 'Eso no existe.', '«¿No te molesta?»', '«¿Podemos ir otro día?»'],
    ['al toque', 'Y sigues en la cama.', '«¿Vienes?»', '«¿Sacas la basura?»'],
    ['chamba', 'La cena se pone interesante.', '«¿Qué hiciste hoy?»', '«¿A qué hora sales mañana?»'],
    ['causa', 'Es un amigo, o es una entrada. Hoy, ninguno de los dos.', '«¿Quién te escribió?»', '«¿Qué pedimos para empezar?»'],
    ['ceviche', 'Señala el plato.', '«¿Qué almorzamos el domingo?»', '«¿Qué es lo mejor del Perú?»'],
    ['chifa', 'Elige el arroz, sin más.', '«¿Qué pedimos hoy?»', '«¿Dónde hay wantán frito?»'],
    ['qué palta', 'Respira.', 'Cuenta algo vergonzoso.', '«Canta delante de todos.»'],
    ['combi', 'Busca otro pretexto.', '«¿Por qué tardaste?»', '«¿Cómo vienes?»'],
    ['bacán', '¿Del uno al diez?', '«¿Cómo estuvo?»', '«Mira lo que compré.»'],
    ['de todas maneras', 'Entonces, ¿a qué hora?', '«¿Vienes el sábado?»', '«¿Me ayudas a pintar?»'],
  ],
  without: ['trabajo'],
  as: [['Abre la nevera', 'Abre la refri'], ['mi camiseta', 'mi polo'], ['Ponle una manta', 'Ponle una frazada']],
});
