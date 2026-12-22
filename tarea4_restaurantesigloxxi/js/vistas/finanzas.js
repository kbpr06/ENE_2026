// R-09 · Finanzas: ingresos, egresos, resultado interno y propinas.
import { leer } from '../core/almacen.js';
import { $, pintar } from '../core/dom.js';
import { escapar, fecha, fechaLarga, hoyISO, mesLargo, pesos } from '../core/formato.js';
import { registrarEgreso, resumen } from '../servicios/finanzas.js';
import { importe, pagarCompra, pendientesPago } from '../servicios/compras.js';
import { campo, indicador, insignia, modalFormulario, pestanas, tabla } from '../componentes/ui.js';

export default function finanzas(el) {
  let modo = 'dia';
  let dia = hoyISO();
  let mes = dia.slice(0, 7);

  el.innerHTML = `<header class="encabezado"><h1>Finanzas</h1><div class="fila-acciones"><button type="button" class="btn btn--principal" data-compra data-foco="compra">Registrar compra pagada</button>
      <button type="button" class="btn btn--borde" data-otro data-foco="otro">Registrar otro egreso</button></div></header>
    <div class="filtros"><div data-modo></div><label><span class="solo-lector">Período</span><input data-periodo></label><p class="periodo" data-titulo aria-live="polite"></p></div>
    <section class="indicadores" data-totales aria-label="Totales del período"></section>
    <section class="tarjeta tarjeta--tabla"><div class="tarjeta__cabecera"><h2>Movimientos del período</h2></div><div data-lista></div></section>`;

  const refrescar = () => {
    const periodo = modo === 'dia' ? dia : mes;
    const r = resumen(leer(), periodo);
    const input = $('[data-periodo]', el);
    input.type = modo === 'dia' ? 'date' : 'month';
    if (input.value !== periodo) input.value = periodo;
    pintar($('[data-modo]', el), pestanas([['dia', 'Diario'], ['mes', 'Mensual']], modo, 'Tipo de período'));
    $('[data-titulo]', el).textContent = modo === 'dia' ? fechaLarga(dia) : mesLargo(mes);
    pintar($('[data-totales]', el), indicador('mas', 'Ingresos', pesos(r.ingresos), 'Consumos pagados') + indicador('menos', 'Egresos', pesos(r.egresos), 'Compras pagadas y otros gastos')
      + indicador('finanzas', 'Resultado interno', pesos(r.resultado), 'Ingresos menos egresos', r.resultado < 0 ? 'indicador--alerta' : 'indicador--destacado') + indicador('propina', 'Propinas', pesos(r.propinas), 'No forman parte del resultado'));
    pintar($('[data-lista]', el), tabla('Movimientos del período', [['Fecha'], ['Tipo'], ['Concepto'], ['Medio'], ['Monto', 'num'], ['Propina', 'num'], ['Responsable']],
      r.movimientos.map((m) => [`<span class="fijo">${fecha(m.fecha)}</span>`, insignia(m.tipo, m.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'), escapar(m.concepto), m.medio ?? '—', `<strong>${pesos(m.tipo === 'ingreso' ? m.monto : -m.monto)}</strong>`, m.propina === null ? '—' : pesos(m.propina), escapar(m.responsable)]),
      'No hay movimientos en este período.'));
  };

  const fechaPago = campo({ nombre: 'fecha', etiqueta: 'Fecha de pago', valor: hoyISO(), tipo: 'date', attrs: `max="${hoyISO()}"` });

  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (!d) return;
    if (d.pestana) { modo = d.pestana; refrescar(); }
    else if ('compra' in d) {
      const lista = pendientesPago(leer());
      modalFormulario({
        titulo: 'Registrar compra pagada', accion: 'Registrar pago', exito: 'Pago registrado y egreso generado.', alEnviar: (x) => pagarCompra(x.compraId, x.fecha), despues: refrescar,
        contenido: `${campo({ nombre: 'compraId', etiqueta: 'Compra confirmada', lista: lista.map((c) => [c.id, `${c.id} · ${c.destinatario.nombre} · ${pesos(importe(c))}`]), vacia: lista.length ? 'Seleccione' : 'No hay compras por pagar', ayuda: 'El importe corresponde a las cantidades adquiridas por su costo unitario.' })}${fechaPago}`
      });
    } else if ('otro' in d) {
      modalFormulario({
        titulo: 'Registrar otro egreso', accion: 'Registrar egreso', exito: 'Egreso registrado.', alEnviar: (x) => registrarEgreso(x), despues: refrescar,
        contenido: `${campo({ nombre: 'concepto', etiqueta: 'Concepto', attrs: 'maxlength="60"' })}<div class="rejilla">${campo({ nombre: 'monto', etiqueta: 'Monto (CLP)', tipo: 'number', attrs: 'min="1" step="1"' })}${fechaPago}</div>`
      });
    }
  });
  el.addEventListener('change', (ev) => {
    if (!('periodo' in ev.target.dataset)) return;
    const v = ev.target.value;
    if (modo === 'dia' && /^\d{4}-\d{2}-\d{2}$/.test(v)) dia = v;
    else if (modo === 'mes' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)) mes = v;
    refrescar();
  });
  refrescar();
  return { refrescar };
}
