// Error de validación con mensajes por campo, para mostrarlos en línea en los formularios.
export class ValidationError extends Error {
  constructor(fields, message = 'Revise los campos marcados.') {
    super(message);
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

// Error de regla de negocio con un único mensaje comprensible.
export class RuleError extends Error {
  constructor(message) { super(message); this.name = 'RuleError'; }
}
