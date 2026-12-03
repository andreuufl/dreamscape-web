/* Dreamscape Events — fechas con eventos ya cerrados.
   Se actualiza sola cada día desde la hoja de bolos (tarea automática). No hace falta tocarla a mano.
   - ocupadas: días con un bolo aceptado. Formato 'AAAA-MM-DD' o rango 'AAAA-MM-DD/AAAA-MM-DD'.
   - aviso: mensaje opcional encima del formulario ('' para no mostrar nada).
   La web no dice que una fecha esté libre: solo avisa de que ese día ya hay otro evento. */
window.DS_DISPO = {
  aviso: '',
  ocupadas: [
    '2026-12-04'
  ]
};
