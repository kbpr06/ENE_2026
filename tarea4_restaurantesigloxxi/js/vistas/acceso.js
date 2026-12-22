// R-01 · Acceso: ingreso del personal y selección demostrativa de mesa.
import { PERFILES, PORTAL_URL } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, leerFormulario, mostrarErrores } from '../core/dom.js';
import { escapar } from '../core/formato.js';
import { ErrorDatos } from '../core/errores.js';
import { ingresar, ingresarMesa, actor } from '../servicios/acceso.js';
import { CLAVE_DEMO, CUENTAS_DEMO } from '../datos/iniciales.js';
import { icono, isotipo } from '../componentes/iconos.js';
import { activarVerClave, campo, ejecutar, vacio } from '../componentes/ui.js';
import { INICIO } from '../rutas.js';

export default function acceso(el, { ir }) {
  const mesas = leer().mesas.filter((m) => m.activo);
  el.innerHTML = `
    <div class="acceso__barra"><a class="btn btn--suave" href="${PORTAL_URL}">${icono('volver')}Volver al portal ENE</a>
      <button type="button" class="btn btn--suave" data-accion="ayuda">${icono('ayuda')}Ayuda</button></div>
    <header class="acceso__marca">${isotipo(84)}<div><h1>Restaurante Siglo XXI</h1><p>Gestión de sala, cocina y administración</p></div></header>
    <div class="acceso__paneles">
      <section class="tarjeta" aria-labelledby="t-personal"><h2 id="t-personal">Ingreso del personal</h2>
        <form novalidate><div class="alerta-form" role="alert" tabindex="-1" hidden></div>
          ${campo({ nombre: 'usuario', etiqueta: 'Usuario', attrs: 'autocapitalize="none" spellcheck="false"' })}
          ${campo({ nombre: 'clave', etiqueta: 'Contraseña', tipo: 'password' })}
          <button type="submit" class="btn btn--principal btn--grande">Ingresar</button></form>
        <details class="demo"><summary>Accesos de prueba</summary>
          <p class="tenue">Contraseña para todas las cuentas iniciales: <code>${CLAVE_DEMO}</code></p>
          <ul>${CUENTAS_DEMO.map(([, u, p]) => `<li><button type="button" class="btn btn--suave btn--chico" data-demo="${u}">${PERFILES[p]} · ${u}</button></li>`).join('')}</ul></details>
      </section>
      <section class="tarjeta" aria-labelledby="t-mesa"><h2 id="t-mesa">Soy cliente: elegir mesa</h2>
        <p class="tenue">Simula la tablet asignada a cada mesa.</p>
        ${mesas.length ? `<div class="acceso__mesas">${mesas.map((m) => `<button type="button" class="boton-mesa" data-mesa="${m.id}">${icono('salon')}<span>${escapar(m.nombre)}</span></button>`).join('')}</div>` : vacio('No hay mesas habilitadas.')}
      </section>
    </div>
    <p class="acceso__pie tenue">Prototipo académico con datos ficticios guardados en este navegador. El acceso es demostrativo.</p>`;

  const form = $('form', el);
  activarVerClave(form);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = $('[type=submit]', form);
    if (boton.disabled) return;
    boton.disabled = true;
    const { usuario, clave } = leerFormulario(form);
    try {
      await ingresar(usuario, clave);
      ir(INICIO[actor().perfil]);
    } catch (err) {
      if (err instanceof ErrorDatos) throw err;
      mostrarErrores(form, err.campos ?? {}, err.campos ? '' : err.message);
    } finally { boton.disabled = false; }
  });
  el.addEventListener('click', (ev) => {
    const demo = ev.target.closest('[data-demo]');
    const mesa = ev.target.closest('[data-mesa]');
    if (demo) {
      form.elements.usuario.value = demo.dataset.demo;
      form.elements.clave.value = CLAVE_DEMO;
      mostrarErrores(form);
      $('[type=submit]', form).focus();
    } else if (mesa && ejecutar(() => ingresarMesa(mesa.dataset.mesa))) ir('mesa');
  });
}
