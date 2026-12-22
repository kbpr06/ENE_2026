/** Error de validación con mensajes por campo, para mostrarlos en línea en los formularios. */
export class ErrorValidacion extends Error {
  constructor(campos, mensaje = 'Revise los campos marcados.') {
    super(mensaje);
    this.name = 'ErrorValidacion';
    this.campos = campos;
  }
}

/** Error de regla de negocio con un único mensaje comprensible. */
export class ErrorRegla extends Error {
  constructor(mensaje) { super(mensaje); this.name = 'ErrorRegla'; }
}

/** Datos locales dañados o imposibles de guardar. */
export class ErrorDatos extends Error {
  constructor(mensaje, causa) { super(mensaje); this.name = 'ErrorDatos'; this.cause = causa; }
}
