// The words nobody can say, in Colombia (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import es from './es-LA.ts';

export default on(es, {
  dated: {
    '12-07': ['vela', 'Enciéndela y ya.', '«¿Por qué brilla toda la calle?»', '«¿Qué pusiste en la ventana?»'],
    '12-28': es.dated['12-28'],
    '2027-09-18': ['te quiero', 'Demuéstralo.', 'Dale un dulce sin decir nada.', '«Yo también a ti.»'],
  },
  words: [
    ['ahorita', 'Puede ser hoy. Puede ser nunca.', '«¿Lavas la loza?»', '«¿Cuándo llegas?»'],
    ['qué pena', 'No hiciste nada malo.', 'Párate justo donde quiere pasar.', '«¿No se te olvida algo?»'],
    ['listo', 'Con una frase completa.', '«¿A las siete?»', '«¿Pedimos pizza?»'],
    ['parce', 'Tiene nombre.', '«¿A que no sabes qué me pasó?»', 'Cuenta un chisme.'],
    ['tinto', 'Señala la taza.', '«¿Qué necesitas ahora mismo?»', '«¿Qué tomamos?»'],
    ['chévere', '¿Qué tanto?', '«¿Qué tal el sitio?»', '«¿Te gusta mi camisa?»'],
    ['trancón', 'Busca otro pretexto.', '«¿Por qué tardaste?»', '«¿Cómo estuvo el camino?»'],
    ['hágale', 'Con más palabras.', '«¿Vamos el sábado?»', '«¿Pago yo?»'],
    ['un momentico', 'Nunca ha sido solo uno.', '«¿Ya estás?»', '«¿Nos vamos?»'],
    ['empanada', 'Señálala.', '«¿Qué huele tan rico?»', '«¿Qué comemos a media tarde?»'],
    ['bacano', '¿Del uno al diez?', '«¿Cómo estuvo el concierto?»', '«Mira lo que compré.»'],
    ['pilas', 'Avísale con la mirada.', '«¿Cruzamos?»', 'Deja el vaso justo en el borde.'],
    ['guayabo', 'Toma agua y sonríe.', '«¿Cómo amaneciste?»', '«¿Cómo estuvo la fiesta?»'],
  ],
  without: ['tráfico'],
});
