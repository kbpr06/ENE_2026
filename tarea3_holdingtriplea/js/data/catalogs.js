// Catálogos y datos ficticios de demostración.

// RN-01: las tres empresas del holding.
export const COMPANIES = Object.freeze([
  { id_empresa: 1, nombre: 'Austral Corp' },
  { id_empresa: 2, nombre: 'American Tur' },
  { id_empresa: 3, nombre: 'Astral Trip' }
]);

export const ESTADOS_CIVILES = Object.freeze(['Soltero/a', 'Casado/a', 'Conviviente civil', 'Divorciado/a', 'Viudo/a']);

export const COMUNAS = Object.freeze([
  'Estación Central', 'Independencia', 'La Florida', 'Las Condes', 'Macul', 'Maipú', 'Ñuñoa',
  'Peñalolén', 'Providencia', 'Puente Alto', 'Quilicura', 'Recoleta', 'San Miguel', 'Santiago'
]);

export const PERFILES = Object.freeze({
  administrador: 'Administrador',
  encargado: 'Encargado de empresa'
});

// Cuentas demostrativas del informe técnico. Claves ficticias, exclusivas de esta demostración.
export const DEMO_ACCOUNTS = Object.freeze([
  { nombre: 'Administración Holding', username: 'admin', clave: 'Admin.Demo26', perfil: 'administrador', id_empresa: null, activo: true },
  { nombre: 'Encargado Austral Corp', username: 'austral', clave: 'Austral.Demo26', perfil: 'encargado', id_empresa: 1, activo: true },
  { nombre: 'Encargado American Tur', username: 'american', clave: 'American.Demo26', perfil: 'encargado', id_empresa: 2, activo: true },
  { nombre: 'Encargado Astral Trip', username: 'astral', clave: 'Astral.Demo26', perfil: 'encargado', id_empresa: 3, activo: true },
  { nombre: 'Cuenta inactiva de prueba', username: 'demo_inactivo', clave: 'Inactivo.Demo26', perfil: 'encargado', id_empresa: 1, activo: false }
]);

// Nombres y apellidos combinados al azar para generar fichas ficticias.
export const NOMBRES = Object.freeze([
  'Alejandra', 'Andrés', 'Antonia', 'Benjamín', 'Camila', 'Carlos', 'Catalina', 'Claudio', 'Constanza', 'Cristóbal',
  'Daniela', 'Diego', 'Elena', 'Emilio', 'Fernanda', 'Felipe', 'Francisca', 'Gabriel', 'Gabriela', 'Ignacio',
  'Isidora', 'Javiera', 'Joaquín', 'Josefa', 'Juan Pablo', 'Laura', 'Lucas', 'Macarena', 'Martín', 'Matías',
  'Natalia', 'Nicolás', 'Paula', 'Pedro', 'Rocío', 'Rodrigo', 'Sofía', 'Tomás', 'Valentina', 'Vicente'
]);

export const APELLIDOS = Object.freeze([
  'Araya', 'Bravo', 'Cáceres', 'Campos', 'Castillo', 'Contreras', 'Cortés', 'Díaz', 'Espinoza', 'Flores',
  'Fuentes', 'Gómez', 'González', 'Guzmán', 'Herrera', 'Jara', 'López', 'Martínez', 'Morales', 'Muñoz',
  'Navarro', 'Núñez', 'Olivares', 'Pérez', 'Pizarro', 'Reyes', 'Riquelme', 'Rojas', 'Salazar', 'Sepúlveda',
  'Silva', 'Soto', 'Tapia', 'Torres', 'Valdés', 'Vargas', 'Vega', 'Vergara', 'Yáñez', 'Zúñiga'
]);
