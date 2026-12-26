// The words nobody can say, in Chile (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import es from './es-LA.ts';

export default on(es, {
  dated: {
    '09-18': ['empanada', 'Muerde. Con cuidado.', '«¿De pino o de queso?»', '«¿Qué hay en la fonda?»'],
    '12-28': es.dated['12-28'],
  },
  words: [
    ['al tiro', 'Y sigues en el sillón.', '«¿Vienes?»', '«¿Sacas la basura?»'],
    ['cachái', 'Cierra los ojos y explícalo.', '«No entendí nada.»', '«¿Cómo se juega?»'],
    ['pega', 'La noche se pone interesante.', '«¿Qué hiciste hoy?»', '«¿A qué hora sales mañana?»'],
    ['ya po', 'Con más palabras.', '«¿Nos vamos?»', '«¿Vienes el sábado?»'],
    ['bacán', '¿Del uno al diez?', '«¿Cómo estuvo?»', '«Mira lo que compré.»'],
    ['fome', 'Di qué harías tú.', '«¿Qué te pareció la peli?»', '«Se canceló el plan.»'],
    ['once', 'Pon la mesa en silencio.', '«¿Qué hacemos a las siete?»', '«¿Para qué compraste pan?»'],
    ['taco', 'Busca otro pretexto.', '«¿Por qué tardaste?»', '«¿Cómo estuvo el camino?»'],
    ['palta', 'Señálala. Está cara, pero señálala.', '«¿Qué le falta al pan?»', '«¿Qué lleva el completo?»'],
    ['luca', 'Paguen con otra palabra.', '«¿Cuánto salió?»', '«¿Cuánto es la entrada?»'],
    ['carrete', 'Baila, y no lo anuncies.', '«¿Qué hacemos el viernes?»', '«¿Por qué tan tarde ayer?»'],
    ['harto', 'Cuéntalos.', '«¿Te gustó?»', '«¿Había mucha gente?»'],
    ['pololear', 'Hazlo, sin decirlo.', '«¿Y ustedes dos qué son?»', '«¿Qué hacían en la plaza?»'],
  ],
  without: ['tráfico', 'trabajo'],
  as: [['Abre la nevera', 'Abre el refri'], ['mi camiseta', 'mi polera'], ['Ponle una manta', 'Ponle una frazada']],
});
