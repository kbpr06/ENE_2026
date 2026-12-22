// Ayuda contextual por pantalla, preguntas frecuentes y soporte demostrativo (RF-10).
export const AYUDA = {
  acceso: ['Acceso', ['El personal ingresa con su usuario y contraseña.', 'Para probar la carta, elija una mesa: simula la tablet asignada a ella.', 'Abra otra pestaña para usar varios perfiles al mismo tiempo.']],
  panel: ['Panel administrativo', ['Revise la ocupación, los pedidos activos, las ventas del día y las alertas de stock.', 'Desde cada mesa puede ir a su detalle en Salón.', 'Las alertas de stock llevan a Compras, donde se prepara la reposición.']],
  recursos: ['Recursos', ['Elija una pestaña: Mesas, Carta, Insumos o Proveedores.', 'Use «Crear» para agregar y «Editar» para modificar un registro.', '«Desactivar» retira un registro del uso diario y conserva su historial.']],
  compras: ['Compras', ['Use «Incluir» en una sugerencia o cree una solicitud nueva. Puede modificar las cantidades propuestas.', 'Imprima el documento o guárdelo como PDF desde el cuadro de impresión.', 'Confirme lo realmente adquirido y su costo. Si no se compró nada, cancele la solicitud.', 'Bodega recepciona solo las cantidades confirmadas.']],
  mesa: ['Su mesa', ['Agregue platos con los botones + y −, y luego toque «Confirmar pedido».', 'Revise el estado y el tiempo estimado de cada pedido en esta misma pantalla.', 'Puede hacer más pedidos antes de solicitar la cuenta.', 'Toque «Pedir cuenta» cuando termine. El garzón se acercará a cobrar.']],
  cocina: ['Cocina', ['Cada estación atiende las solicitudes por orden de llegada, una a la vez.', '«Iniciar preparación» descuenta los insumos de la receta.', 'Si falta un insumo, se avisa a bodega y se habilita la siguiente solicitud disponible.', '«Marcar listo» avisa al garzón.']],
  garzon: ['Salón', ['Seleccione una mesa para ver sus pedidos.', 'Confirme la entrega de cada plato listo.', 'Con todo entregado, use «Registrar pago». La propina es opcional y se registra por separado.']],
  bodega: ['Bodega', ['Inventario muestra el stock utilizable; los lotes vencidos no se consideran.', 'En «Ver lotes» puede ajustar un lote o dar de baja uno vencido.', 'En Recepciones registre las cantidades recibidas y su vencimiento.', 'Los cambios de recetas se aplican a los pedidos nuevos.']],
  finanzas: ['Finanzas', ['Elija un día o un mes para revisar sus totales.', '«Registrar compra pagada» genera el egreso una sola vez.', 'Las propinas se informan aparte y no forman parte del resultado.']],
  usuarios: ['Usuarios', ['Cree cuentas y asigne un perfil: este define las funciones disponibles.', 'Para restablecer una contraseña, edite la cuenta e ingrese una nueva.', 'Desactivar bloquea el acceso y conserva el historial. Siempre debe quedar un administrador activo.']]
};

export const PREGUNTAS = [
  ['¿Dónde se guardan los datos?', 'Solo en este navegador. No se envían a ningún servidor ni se comparten con otros dispositivos.'],
  ['¿Cómo se ven los cambios de otro perfil?', 'Abra otra pestaña de este mismo navegador e ingrese con otro perfil. Las vistas se actualizan solas.'],
  ['Olvidé mi contraseña, ¿qué hago?', 'Solicite a un administrador que la restablezca desde Usuarios.'],
  ['¿Los pagos son reales?', 'No. Son registros simulados y no generan documentos tributarios.']
];

export const SOPORTE = { correo: 'soporte@sigloxxi.example', horario: 'Lunes a domingo, de 10:00 a 22:00 (canal de demostración, no recibe mensajes).' };
