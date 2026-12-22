// R-07 · Garzón: mesas, avisos, entregas y pago.
import { ESTADOS_LINEA, MEDIOS_PAGO } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, notificar, pintar } from '../core/dom.js';
import { escapar, hora, pesos } from '../core/formato.js';
import { atenderAviso, avisosPendientes, confirmarEntrega, estadoPedido, mesas, registrarPago } from '../servicios/pedidos.js';
import { campo, ejecutar, insignia, modalFormulario, vacio } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';
import { ESTADO_MESA } from './panel.js';

const AVISOS = { pedido: ['cocina', 'Pedido nuevo'], listo: ['ok', 'Plato listo'], cuenta: ['cuenta', 'Cuenta'] };
let elegida = null;
export const seleccionarMesa = (id) => { elegida = id; };

export default function garzon(el) {
  let conocidos = null;

  const refrescar = () => {
    const e = leer();
    const lista = mesas(e);
    const avisos = avisosPendientes(e, 'garzon').reverse();
    const nuevos = conocidos ? avisos.filter((a) => !conocidos.has(a.id)) : [];
    nuevos.forEach((a) => notificar(`${AVISOS[a.tipo][1]}: ${a.texto}`, 'aviso'));
    conocidos = new Set(avisos.map((a) => a.id));
    if (!lista.some((m) => m.mesa.id === elegida)) elegida = (lista.find((m) => m.cuenta) ?? lista[0])?.mesa.id ?? null;
    const m = lista.find((x) => x.mesa.id === elegida);
    const mesaDe = (a) => e.cuentas.find((c) => c.id === a.cuentaId).mesaId;
    pintar(el, `<h1 class="solo-lector">Salón</h1><div class="salon">
      <div class="salon__lado"><section aria-labelledby="g-mesas"><h2 id="g-mesas">Mesas</h2><div class="mesas">${lista.map((x) => `<button type="button" class="mesa mesa--${x.estado}" data-mesa="${x.mesa.id}" data-foco="mesa-${x.mesa.id}" aria-pressed="${x.mesa.id === elegida}">
          <span class="mesa__nombre">${escapar(x.mesa.nombre)}</span>${insignia(x.estado, ESTADO_MESA[x.estado])}<span>${x.cuenta ? pesos(x.consumo) : 'Sin consumo'}</span>${x.listas ? `<span class="mesa__listas">${icono('campana')}${x.listas} por entregar</span>` : ''}</button>`).join('')}</div></section>
        <section aria-labelledby="g-avisos"><h2 id="g-avisos">Avisos${avisos.length ? ` <span class="contador">${avisos.length}</span>` : ''}</h2>${avisos.length ? `<ul class="avisos">${avisos.map((a) => `<li class="aviso-item aviso-item--${a.tipo}">${icono(AVISOS[a.tipo][0])}
          <button type="button" class="aviso-item__texto" data-mesa="${mesaDe(a)}" data-foco="aviso-${a.id}"><strong>${AVISOS[a.tipo][1]}</strong><span>${escapar(a.texto)}</span><small>${hora(a.fecha)}</small></button>
          <button type="button" class="btn btn--suave btn--chico" data-atender="${a.id}" aria-label="Marcar como atendido: ${escapar(a.texto)}">Atendido</button></li>`).join('')}</ul>` : vacio('No hay avisos pendientes.', 'ok')}</section></div>
      <section class="tarjeta salon__detalle" aria-labelledby="g-detalle">${m ? `<header class="encabezado"><h2 id="g-detalle">${escapar(m.mesa.nombre)}</h2>${insignia(m.estado, ESTADO_MESA[m.estado])}</header>
        ${m.pedidos.length ? `${m.pedidos.map((p) => `<article class="pedido"><header><h3>Pedido N° ${p.numero} <span class="tenue">· ${hora(p.fecha)}</span></h3>${insignia(estadoPedido(p), ESTADOS_LINEA[estadoPedido(p)])}</header>
          <ul class="entregas">${p.lineas.map((l) => `<li><span class="entregas__plato">${l.cantidad} × ${escapar(l.nombre)}</span><span>${pesos(l.precio * l.cantidad)}</span>${l.estado === 'listo' ? `<button type="button" class="btn btn--listo" data-entregar="${l.id}" data-foco="entregar-${l.id}" aria-label="Confirmar entrega de ${escapar(l.nombre)}">Confirmar entrega</button>` : insignia(l.estado, ESTADOS_LINEA[l.estado])}</li>`).join('')}</ul></article>`).join('')}
          <p class="total total--grande"><span>Consumo</span><strong>${pesos(m.consumo)}</strong></p>
          <button type="button" class="btn btn--principal btn--grande" data-pagar="${m.cuenta.id}" data-foco="pagar"${m.cobrable ? '' : ' disabled aria-describedby="g-nota"'}>Registrar pago</button>
          ${m.cobrable ? '' : '<p class="tenue" id="g-nota">El pago se habilita cuando todos los platos están entregados.</p>'}` : vacio('Mesa disponible, sin pedidos.', 'salon')}` : vacio('No hay mesas habilitadas.')}</section></div>`);
  };

  const pagar = (cuentaId) => {
    const m = mesas(leer()).find((x) => x.cuenta?.id === cuentaId);
    if (!m) return;
    const f = modalFormulario({
      titulo: `Registrar pago · ${m.mesa.nombre}`, accion: 'Confirmar pago',
      contenido: `<p class="total"><span>Consumo</span><strong>${pesos(m.consumo)}</strong></p>
        <fieldset><legend>Medio de pago *</legend><div class="medios">${Object.entries(MEDIOS_PAGO).map(([v, t]) => `<label class="medio"><input type="radio" name="medio" value="${v}"><span>${t}</span></label>`).join('')}</div><p class="campo__error" data-error="medio" hidden></p></fieldset>
        ${campo({ nombre: 'propina', etiqueta: 'Propina (CLP)', tipo: 'number', opcional: true, attrs: 'min="0" step="1" placeholder="0"' })}
        <p class="total total--grande"><span>Total a cobrar</span><strong data-total aria-live="polite">${pesos(m.consumo)}</strong></p>`,
      alEnviar: (d) => registrarPago(cuentaId, d), despues: () => { refrescar(); notificar(`Pago registrado. ${m.mesa.nombre} quedó disponible.`); }
    });
    f.form.addEventListener('input', () => { $('[data-total]', f.el).textContent = pesos(m.consumo + Math.max(0, Number(f.form.elements.propina.value) || 0)); });
  };

  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (!d) return;
    if (d.mesa) elegida = d.mesa;
    else if (d.atender) ejecutar(() => atenderAviso(d.atender));
    else if (d.entregar) ejecutar(() => confirmarEntrega(d.entregar), 'Entrega confirmada.');
    else if (d.pagar) { pagar(d.pagar); return; } else return;
    refrescar();
  });
  refrescar();
  return { refrescar };
}
