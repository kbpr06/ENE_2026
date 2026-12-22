// R-05 · Cliente: carta digital, carrito, seguimiento de pedidos y solicitud de cuenta.
import { CATEGORIAS, CLAVE_CARRITO, ESTADOS_LINEA } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, anunciar, notificar, pintar } from '../core/dom.js';
import { escapar, hora, normalizar, pesos } from '../core/formato.js';
import { admiteOtra, confirmarPedido, consumo, cuentaAbierta, estadoPedido, estimaciones, pedidosDe, pedirCuenta, tiempoPedido, totalPedido } from '../servicios/pedidos.js';
import { confirmar, insignia, vacio } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';

const PLURAL = { Entrada: 'Entradas', Fondo: 'Fondos', Postre: 'Postres', Bebida: 'Bebidas' };

export default function mesa(el, { quien }) {
  let carrito = {};
  try { carrito = JSON.parse(sessionStorage.getItem(CLAVE_CARRITO)) ?? {}; } catch { /* carrito vacío */ }
  let categoria = '';
  let texto = '';
  let cuentaId = cuentaAbierta(leer(), quien.mesaId)?.id ?? null;
  const guardar = () => sessionStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));

  el.innerHTML = `<div class="carta"><h1 class="solo-lector">Carta de ${escapar(quien.nombre)}</h1>
      <div class="filtros"><label class="buscador">${icono('buscar')}<span class="solo-lector">Buscar plato</span><input type="search" placeholder="Buscar plato"></label><div data-categorias></div></div>
      <div data-platos></div></div>
    <aside class="comanda" aria-label="Pedido y cuenta"><section class="tarjeta" id="mi-pedido" data-carrito></section><section class="tarjeta" data-cuenta></section></aside>
    <div data-atajo></div>`;

  const refrescar = () => {
    const e = leer();
    const ahora = new Date();
    const cuenta = cuentaAbierta(e, quien.mesaId);
    if (cuentaId && !cuenta) { // La cuenta se pagó: la tablet queda lista para una nueva atención.
      carrito = {}; guardar();
      notificar('Cuenta pagada. ¡Gracias por su visita!');
    }
    cuentaId = cuenta?.id ?? null;
    const bloqueada = cuenta?.estado === 'solicitada';
    const plato = (id) => e.platos.find((p) => p.id === id);
    for (const id of Object.keys(carrito)) if (!plato(id)?.activo) { delete carrito[id]; guardar(); }

    pintar($('[data-categorias]', el), `<div class="fichas" role="group" aria-label="Categorías">${['', ...CATEGORIAS].map((c) => `<button type="button" class="ficha" data-categoria="${c}" data-foco="cat-${c}" aria-pressed="${c === categoria}">${PLURAL[c] ?? 'Todos'}</button>`).join('')}</div>`);

    const visibles = e.platos.filter((p) => p.activo && (!categoria || p.categoria === categoria) && normalizar(`${p.nombre} ${p.descripcion}`).includes(normalizar(texto)))
      .sort((a, b) => CATEGORIAS.indexOf(a.categoria) - CATEGORIAS.indexOf(b.categoria));
    pintar($('[data-platos]', el), visibles.length ? `<ul class="platos">${visibles.map((p) => {
      const n = carrito[p.id] ?? 0;
      const mas = !bloqueada && admiteOtra(e, carrito, p.id);
      const agotado = !admiteOtra(e, {}, p.id);
      return `<li class="plato${agotado ? ' plato--agotado' : ''}"><img src="assets/platos/${p.imagen}.svg" alt="Ilustración de ${escapar(p.nombre)}" width="320" height="200">
        <div class="plato__cuerpo"><p class="plato__categoria">${p.categoria}</p><h2>${escapar(p.nombre)}</h2><p class="tenue">${escapar(p.descripcion)}</p>
        <p class="plato__tiempo">${icono('reloj')}${p.minutos} min</p>
        <div class="plato__pie"><strong>${pesos(p.precio)}</strong>${agotado ? '<span class="agotado">Agotado</span>' : `<div class="cantidad"><button type="button" data-menos="${p.id}" data-foco="menos-${p.id}" aria-label="Quitar ${escapar(p.nombre)}"${n ? '' : ' disabled'}>${icono('menos')}</button>
          <output aria-label="Cantidad de ${escapar(p.nombre)}">${n}</output><button type="button" data-mas="${p.id}" data-foco="mas-${p.id}" aria-label="Agregar ${escapar(p.nombre)}"${mas ? '' : ' disabled'}>${icono('mas')}</button></div>`}</div></div></li>`;
    }).join('')}</ul>` : vacio('No encontramos platos con esa búsqueda.', 'buscar'));

    const items = Object.entries(carrito).map(([id, n]) => ({ p: plato(id), n }));
    const total = items.reduce((t, { p, n }) => t + p.precio * n, 0);
    const unidades = items.reduce((t, { n }) => t + n, 0);
    pintar($('[data-carrito]', el), `<h2>Mi pedido</h2>${bloqueada ? `<p class="aviso">${icono('cuenta')}La cuenta fue solicitada. Ya no es posible agregar pedidos.</p>` : items.length ? `
      <ul class="renglones">${items.map(({ p, n }) => `<li><span>${n} × ${escapar(p.nombre)}</span><strong>${pesos(p.precio * n)}</strong><button type="button" class="btn-icono" data-eliminar="${p.id}" aria-label="Eliminar ${escapar(p.nombre)} del pedido">${icono('cerrar')}</button></li>`).join('')}</ul>
      <p class="total"><span>Total</span><strong>${pesos(total)}</strong></p><button type="button" class="btn btn--principal btn--grande" data-confirmar data-foco="confirmar">Confirmar pedido</button>` : vacio('Agregue platos desde la carta.', 'salon')}`);

    const pedidos = cuenta ? pedidosDe(e, cuenta.id) : [];
    const estimados = estimaciones(e, ahora);
    pintar($('[data-cuenta]', el), `<h2>Pedidos de la mesa</h2>${pedidos.length ? `${pedidos.map((p) => {
      const estado = estadoPedido(p);
      const min = tiempoPedido(p, estimados);
      return `<article class="pedido"><header><h3>Pedido N° ${p.numero}</h3>${insignia(estado, ESTADOS_LINEA[estado])}</header>
        <ul class="renglones renglones--estado">${p.lineas.map((l) => `<li><span>${l.cantidad} × ${escapar(l.nombre)}</span><span class="tenue">${ESTADOS_LINEA[l.estado]}</span></li>`).join('')}</ul>
        <p class="pedido__pie">${['pendiente', 'preparacion'].includes(estado) ? `<span class="pedido__tiempo">${icono('reloj')}${min ? `Listo en unos ${min} min` : 'Estará listo en un momento'}</span>` : `<span class="tenue">${hora(p.fecha)}</span>`}<span>${pesos(totalPedido(p))}</span></p></article>`;
    }).join('')}<p class="total"><span>Cuenta</span><strong>${pesos(consumo(e, cuenta.id))}</strong></p>
      ${bloqueada ? `<p class="aviso aviso--ok">${icono('ok')}Cuenta solicitada. El garzón se acercará a su mesa.</p>` : `<button type="button" class="btn btn--borde btn--grande" data-pedir-cuenta data-foco="pedir-cuenta">${icono('cuenta')}Pedir cuenta</button>`}` : vacio('Aún no hay pedidos.', 'cocina')}`);
    pintar($('[data-atajo]', el), unidades ? `<button type="button" class="atajo" data-atajo-pedido>Ver mi pedido (${unidades}) · ${pesos(total)}</button>` : '');
  };

  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('categoria' in d) categoria = d.categoria;
    else if (d.mas) { carrito[d.mas] = (carrito[d.mas] ?? 0) + 1; anunciar(`Cantidad: ${carrito[d.mas]}`); }
    else if (d.menos) { carrito[d.menos] -= 1; if (!carrito[d.menos]) delete carrito[d.menos]; }
    else if (d.eliminar) delete carrito[d.eliminar];
    else if ('atajoPedido' in d) { $('#mi-pedido').scrollIntoView({ block: 'start' }); return; }
    else if ('confirmar' in d) {
      const total = $('[data-carrito] .total strong', el).textContent;
      confirmar({
        titulo: 'Confirmar pedido', mensaje: `Enviaremos su pedido a la cocina por un total de <strong>${total}</strong>.`, accion: 'Enviar a cocina',
        alConfirmar: () => { const p = confirmarPedido(carrito); carrito = {}; guardar(); return p; },
        despues: (p) => { refrescar(); notificar(`Pedido N° ${p.numero} enviado a la cocina.`); }
      });
      return;
    } else if ('pedirCuenta' in d) {
      confirmar({ titulo: 'Pedir la cuenta', mensaje: 'Después de solicitarla no podrá agregar más pedidos a esta cuenta.', accion: 'Pedir cuenta', exito: 'Avisamos al garzón.', alConfirmar: () => pedirCuenta(), despues: refrescar });
      return;
    } else return;
    guardar();
    refrescar();
  });
  el.addEventListener('input', (ev) => { if (ev.target.type === 'search') { texto = ev.target.value; refrescar(); } });
  refrescar();
  return { refrescar };
}
