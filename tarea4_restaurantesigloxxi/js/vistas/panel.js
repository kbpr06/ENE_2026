// R-02 · Panel administrativo.
import { leer } from '../core/almacen.js';
import { pintar } from '../core/dom.js';
import { cantidad, escapar, fechaLarga, hoyISO, pesos } from '../core/formato.js';
import { sugerencias } from '../servicios/inventario.js';
import { mesas, pedidosActivos } from '../servicios/pedidos.js';
import { resumen } from '../servicios/finanzas.js';
import { indicador, insignia, vacio } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';
import { seleccionarMesa } from './garzon.js';

export const ESTADO_MESA = { disponible: 'Disponible', ocupada: 'Ocupada', cuenta: 'Pide la cuenta' };

export default function panel(el, { ir }) {
  const refrescar = () => {
    const e = leer();
    const lista = mesas(e);
    const ocupadas = lista.filter((m) => m.cuenta).length;
    const alertas = sugerencias(e);
    const hoy = resumen(e, hoyISO());
    pintar(el, `
      <header class="encabezado"><h1>Panel administrativo</h1><p class="tenue">${fechaLarga(hoyISO())}</p></header>
      <section class="indicadores" aria-label="Resumen del día">
        ${indicador('salon', 'Mesas ocupadas', `${ocupadas} de ${lista.length}`)}
        ${indicador('cocina', 'Pedidos activos', pedidosActivos(e).length, 'Sin entregar por completo')}
        ${indicador('finanzas', 'Ventas del día', pesos(hoy.ingresos), 'Sin propinas')}
        ${indicador('alerta', 'Alertas de stock', alertas.length, 'En el mínimo o por debajo', alertas.length ? 'indicador--alerta' : '')}
      </section>
      <div class="columnas columnas--panel">
        <section class="tarjeta" aria-labelledby="p-mesas"><h2 id="p-mesas">Mesas</h2>
          <div class="mesas">${lista.map((m) => `<article class="mesa mesa--${m.estado}"><header><h3>${escapar(m.mesa.nombre)}</h3>${insignia(m.estado, ESTADO_MESA[m.estado])}</header>
            <p>Pedidos: <strong>${m.pedidos.length}</strong></p><p>Consumo: <strong>${pesos(m.consumo)}</strong></p>
            <button type="button" class="btn btn--suave btn--chico" data-ver="${m.mesa.id}" data-foco="ver-${m.mesa.id}">Ver en salón</button></article>`).join('')}</div></section>
        <section class="tarjeta" aria-labelledby="p-stock"><h2 id="p-stock">Alertas de stock</h2>
          ${alertas.length ? `<ul class="alertas">${alertas.map((a) => `<li>${icono('alerta')}<div><strong>${escapar(a.insumo.nombre)}</strong>
            <p class="tenue">Utilizable ${cantidad(a.utilizable, a.insumo.unidad)} · Mínimo ${cantidad(a.insumo.minimo, a.insumo.unidad)}</p></div></li>`).join('')}</ul>` : vacio('Todos los insumos están sobre su mínimo.', 'ok')}
          <a class="btn btn--principal" href="#/compras">Ir a compras</a></section>
      </div>`);
  };
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ver]');
    if (b) { seleccionarMesa(b.dataset.ver); ir('garzon'); }
  });
  refrescar();
  return { refrescar };
}
