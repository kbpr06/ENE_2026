// R-06 · Cocina: tablero FIFO por estación.
import { ESTACIONES, ESTADOS_LINEA } from '../config.js';
import { leer } from '../core/almacen.js';
import { pintar } from '../core/dom.js';
import { cantidad, escapar, hora } from '../core/formato.js';
import { cola, iniciarPreparacion, marcarListo } from '../servicios/pedidos.js';
import { textoFaltantes } from '../servicios/inventario.js';
import { ejecutar, insignia, vacio } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';

export default function cocina(el) {
  const refrescar = () => {
    const e = leer();
    const ahora = new Date();
    const mesa = (id) => escapar(e.mesas.find((m) => m.id === id).nombre);
    const tarjeta = ({ linea: l, pedido, minutos, faltan, iniciable }, i) => {
      const enCurso = l.estado === 'preparacion';
      return `<li class="orden orden--${l.estado}"><span class="orden__turno" aria-label="Turno ${i + 1}">${i + 1}°</span><div class="orden__cuerpo">
        <header><h3>Pedido N° ${pedido.numero} · ${mesa(pedido.mesaId)}</h3>${insignia(l.estado, ESTADOS_LINEA[l.estado])}</header>
        <p class="orden__plato"><strong>${l.cantidad} ×</strong> ${escapar(l.nombre)}</p>
        <p class="tenue orden__datos">Llegó ${hora(pedido.fecha)}${enCurso ? ` · Inició ${hora(l.inicio)}` : ''} · ${minutos ? `Lista en ${minutos} min` : 'Tiempo estimado cumplido'}</p>
        ${faltan.length ? `<p class="aviso aviso--alerta">${icono('alerta')}Falta ${escapar(textoFaltantes(faltan))}</p>` : ''}
        <div class="orden__pie"><details id="receta-${l.id}"><summary>Ver receta</summary><ul>${l.receta.map((r) => { const s = e.insumos.find((x) => x.id === r.insumoId); return `<li>${escapar(s.nombre)}: ${cantidad(r.cantidad * l.cantidad, s.unidad)}</li>`; }).join('')}</ul></details>
        ${enCurso ? `<button type="button" class="btn btn--listo" data-listo="${l.id}" data-foco="orden-${l.id}">${icono('ok')}Marcar listo</button>`
    : iniciable ? `<button type="button" class="btn btn--principal" data-iniciar="${l.id}" data-foco="orden-${l.id}">Iniciar preparación</button>`
      : faltan.length ? `<button type="button" class="btn btn--suave" data-iniciar="${l.id}" data-foco="orden-${l.id}">Reintentar y avisar</button>` : ''}</div></div></li>`;
    };
    pintar(el, `<h1 class="solo-lector">Tablero de cocina</h1><div class="estaciones">${Object.entries(ESTACIONES).map(([clave, nombre]) => {
      const fila = cola(e, clave, ahora);
      const listos = e.pedidos.flatMap((p) => p.lineas.filter((l) => l.estacion === clave && l.estado === 'listo').map((l) => `${l.cantidad} × ${escapar(l.nombre)} (${mesa(p.mesaId)})`));
      return `<section class="estacion estacion--${clave}" aria-labelledby="e-${clave}"><header class="estacion__cabecera"><h2 id="e-${clave}">${icono(clave)}Estación ${nombre.toLowerCase()}</h2>
        <p>${fila.length} en cola${fila.length ? ` · ${fila.at(-1).minutos} min` : ''}</p></header>
        ${fila.length ? `<ol class="ordenes">${fila.map(tarjeta).join('')}</ol>` : vacio('No hay solicitudes pendientes.', 'ok')}
        ${listos.length ? `<p class="estacion__listos">${icono('campana')}<span><strong>Listos por entregar:</strong> ${listos.join(', ')}</span></p>` : ''}</section>`;
    }).join('')}</div>`);
  };
  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (d?.iniciar) ejecutar(() => iniciarPreparacion(d.iniciar), 'Preparación iniciada. Insumos descontados.');
    else if (d?.listo) ejecutar(() => marcarListo(d.listo), 'Plato listo. Se avisó al garzón.');
    else return;
    refrescar();
  });
  refrescar();
  return { refrescar };
}
