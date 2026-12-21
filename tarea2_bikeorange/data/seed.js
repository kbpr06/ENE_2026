// Datos demostrativos de Bike Orange (informe técnico, «Catálogo demostrativo»).
// Los lugares son reales, pero los trazados, distancias y duraciones son REFERENCIALES:
// no constituyen rutas verificadas para circular. Los textos turísticos son descripciones generales.

const point = (id, name, description, lat, lng) => ({ id, name, description, lat, lng });
const challenge = (id, pointId, question, options, answer, feedback) => ({ id, pointId, question, options, answer, feedback });

export const EXPERIENCES = [
  {
    id: 'exp_historico',
    name: 'Santiago histórico',
    category: 'historia',
    type: 'emblematicos',
    durationMin: 90,
    cover: 'historia',
    description: 'Recorre las calles que dieron origen a Santiago y descubre la historia de su centro cívico, sus plazas y sus mercados. Una ruta tranquila por el casco histórico, ideal para una primera aventura.',
    route: [[-33.44289, -70.65393], [-33.4413, -70.6537], [-33.4400, -70.6531], [-33.4385, -70.6520], [-33.43778, -70.65046], [-33.4365, -70.6507], [-33.4352, -70.6509], [-33.43338, -70.65100], [-33.4336, -70.6490], [-33.4341, -70.6468], [-33.4345, -70.6450], [-33.43444, -70.64347], [-33.4355, -70.6425], [-33.4365, -70.6412], [-33.4372, -70.6403], [-33.43783, -70.63972], [-33.4386, -70.6402], [-33.4393, -70.6415], [-33.4400, -70.6428], [-33.44040, -70.64376]],
    points: [
      point('pt_moneda', 'Palacio de La Moneda', 'Sede de la Presidencia de la República. Su fachada neoclásica, diseñada por Joaquín Toesca, es uno de los íconos del centro cívico.', -33.44289, -70.65393),
      point('pt_plaza_armas', 'Plaza de Armas', 'Punto de origen de la ciudad fundada en 1541. La rodean la Catedral Metropolitana, el Correo Central y el Museo Histórico Nacional.', -33.43778, -70.65046),
      point('pt_mercado', 'Mercado Central', 'Mercado inaugurado en el siglo XIX, reconocido por su estructura metálica y su oferta de pescados y mariscos.', -33.43338, -70.65100),
      point('pt_santa_lucia', 'Cerro Santa Lucía', 'Antiguo cerro Huelén, donde se instaló Pedro de Valdivia. Hoy es un parque con terrazas, fuentes y miradores.', -33.44040, -70.64376)
    ],
    challenges: [
      challenge('ch_armas', 'pt_plaza_armas', '¿Quién fundó Santiago en 1541?', ['Diego de Almagro', 'Pedro de Valdivia', 'Bernardo O\'Higgins'], 1, 'Pedro de Valdivia fundó Santiago del Nuevo Extremo el 12 de febrero de 1541.'),
      challenge('ch_lucia', 'pt_santa_lucia', '¿Con qué nombre se conocía antiguamente el cerro Santa Lucía?', ['Manquehue', 'Chena', 'Huelén'], 2, 'Los pueblos originarios lo llamaban Huelén.')
    ]
  },
  {
    id: 'exp_parques',
    name: 'Santiago entre parques',
    category: 'naturaleza',
    type: 'emblematicos',
    durationMin: 60,
    cover: 'parques',
    description: 'Una ruta verde junto al río Mapocho: fuentes, jardines y esculturas al aire libre. Recorre los parques que conectan el centro con Providencia por ciclovías y avenidas arboladas.',
    route: [[-33.4367, -70.6379], [-33.4357, -70.6355], [-33.4340, -70.6325], [-33.4322, -70.6298], [-33.4305, -70.6270], [-33.4280, -70.6230], [-33.4255, -70.6185], [-33.4230, -70.6140], [-33.4210, -70.6105], [-33.4195, -70.6075]],
    points: [
      point('pt_fuente', 'Fuente Alemana', 'Fuente monumental del Parque Forestal, donada por la colectividad alemana con motivo del Centenario de la Independencia.', -33.4367, -70.6379),
      point('pt_balmaceda', 'Parque Balmaceda', 'Parque lineal de jardines y fuentes que acompaña a la avenida Providencia junto al río.', -33.4305, -70.6270),
      point('pt_esculturas', 'Parque de las Esculturas', 'Museo al aire libre con obras de escultores chilenos instaladas entre jardines, a orillas del Mapocho.', -33.4195, -70.6075)
    ],
    challenges: [
      challenge('ch_fuente', 'pt_fuente', '¿Con motivo de qué celebración se donó la Fuente Alemana?', ['El Bicentenario', 'El Centenario de la Independencia', 'Una visita oficial'], 1, 'Fue un obsequio por el Centenario de la Independencia de Chile, en 1910.'),
      challenge('ch_esculturas', 'pt_esculturas', '¿Junto a qué río se ubica el Parque de las Esculturas?', ['Río Maipo', 'Río Mapocho', 'Río Biobío'], 1, 'El parque se extiende a orillas del río Mapocho, en Providencia.')
    ]
  },
  {
    id: 'exp_yungay',
    name: 'Los secretos de Yungay',
    category: 'cultura',
    type: 'rincones',
    durationMin: 75,
    cover: 'cultura',
    description: 'Pasajes, fachadas de colores y plazas de barrio. Yungay conserva la vida de la ciudad de comienzos del siglo XX y una intensa actividad cultural. Una ruta para salir de la rutina.',
    route: [[-33.44055, -70.66255], [-33.4401, -70.6648], [-33.43915, -70.66717], [-33.4385, -70.6700], [-33.4376, -70.6720], [-33.4385, -70.6727], [-33.4395, -70.6745], [-33.4397, -70.6775], [-33.43955, -70.67960]],
    points: [
      point('pt_plaza_brasil', 'Plaza Brasil', 'Corazón del barrio Brasil, con juegos escultóricos y vida de barrio.', -33.44055, -70.66255),
      point('pt_lavaud', 'Boulevard Lavaud', 'Antigua peluquería francesa convertida en restaurante y anticuario, llena de objetos de época.', -33.43915, -70.66717),
      point('pt_plaza_yungay', 'Plaza Yungay', 'Plaza tradicional del barrio, presidida por el Monumento al Roto Chileno.', -33.4376, -70.6720),
      point('pt_memoria', 'Museo de la Memoria y los Derechos Humanos', 'Espacio dedicado a la memoria y la reflexión sobre los derechos humanos, frente a la Quinta Normal.', -33.43955, -70.67960)
    ],
    challenges: [
      challenge('ch_roto', 'pt_plaza_yungay', '¿Qué monumento preside la Plaza Yungay?', ['Monumento al Roto Chileno', 'Fuente Alemana', 'Monumento a Colón'], 0, 'El Monumento al Roto Chileno recuerda la batalla de Yungay de 1839.'),
      challenge('ch_memoria', 'pt_memoria', '¿En qué año abrió sus puertas el Museo de la Memoria?', ['1990', '2010', '2020'], 1, 'El museo fue inaugurado en enero de 2010.')
    ]
  }
];

/**
 * Cuentas demostrativas. Contraseñas EXCLUSIVAMENTE ficticias: se guardan como resumen SHA-256 con sal.
 * El historial inicial de la cuenta de explorador se genera con las mismas reglas de recompensas.
 */
export const DEMO_ACCOUNTS = {
  explorer: { email: 'explorador@demo.cl', password: 'BikeDemo2026', name: 'Camila Rojas', explorerType: 'local' },
  admin: { email: 'admin@bikeorange.demo', password: 'AdminDemo2026', name: 'Administración Bike Orange' }
};

/** Recorrido completado previamente por la cuenta demostrativa: [experiencia, días atrás, desafíos correctos]. */
export const DEMO_HISTORY = [['exp_historico', 5, ['ch_armas', 'ch_lucia']]];
