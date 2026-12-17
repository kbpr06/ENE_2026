// Datos demostrativos de Bike Orange y Verde Ruta (marca ficticia).
// Los lugares son reales, pero trazados, distancias, duraciones y condiciones físicas son REFERENCIALES
// y no han sido verificados en terreno. Los textos turísticos son descripciones generales.

const L = (es, en = '', pt = '') => ({ es, en, pt });

export const OPERATORS = [
  {
    id: 'op_bikeorange', name: 'Bike Orange', slogan: L('Descubre. Pedalea. Evoluciona.', 'Discover. Ride. Evolve.', 'Descubra. Pedale. Evolua.'),
    description: L('Turismo urbano y cultural en bicicleta por Santiago.', 'Urban and cultural bike tourism in Santiago.', 'Turismo urbano e cultural de bicicleta em Santiago.'),
    primaryColor: '#DE2E03', hero: 'city', focus: 'urban',
    contact: { email: 'hola@bikeorange.demo', phone: '+56 2 0000 0000', web: 'bikeorange.demo' },
    settings: { approachRadius: 150, arrivalRadius: 30, simSpeedKmh: 12 }
  },
  {
    id: 'op_verderuta', name: 'Verde Ruta', slogan: L('Respira la ciudad sobre dos ruedas.', 'Breathe the city on two wheels.', 'Respire a cidade sobre duas rodas.'),
    description: L('Marca ficticia de demostración: naturaleza y turismo recreativo.', 'Fictional demo brand: nature and leisure tourism.', 'Marca fictícia de demonstração: natureza e turismo recreativo.'),
    primaryColor: '#1F7A4D', hero: 'park', focus: 'nature',
    contact: { email: 'contacto@verderuta.demo', phone: '+56 2 0000 0001', web: 'verderuta.demo' },
    settings: { approachRadius: 150, arrivalRadius: 30, simSpeedKmh: 12 }
  }
];

const A11Y_URBAN = {
  terrain: L('Calles urbanas planas y ciclovías del centro histórico.', 'Flat urban streets and downtown bike lanes.', 'Ruas urbanas planas e ciclovias do centro histórico.'),
  slope: 'low', surface: L('Asfalto y adoquín en algunos tramos.', 'Asphalt, with cobblestones in some sections.', 'Asfalto e paralelepípedo em alguns trechos.'),
  obstacles: L('Alto tránsito peatonal en Paseo Ahumada y Plaza de Armas: desmontar y caminar con la bicicleta.', 'Heavy pedestrian traffic around Plaza de Armas: dismount and walk.', 'Grande fluxo de pedestres na Plaza de Armas: desça e caminhe com a bicicleta.'),
  services: L('Baños públicos, agua y cafeterías en el recorrido.', 'Public restrooms, water and cafés along the way.', 'Banheiros públicos, água e cafés no percurso.'),
  verified: false
};

export const EXPERIENCES = [
  /* ---------------- Experiencias completas ---------------- */
  {
    id: 'exp_historico', operatorId: 'op_bikeorange', status: 'published', mode: 'full', cover: 'historia',
    name: L('Santiago histórico', 'Historic Santiago', 'Santiago histórico'),
    summary: L('Recorre las calles que dieron origen a Santiago.', 'Ride the streets where Santiago was born.', 'Percorra as ruas onde Santiago nasceu.'),
    description: L('Recorre las calles que dieron origen a Santiago y descubre historias ocultas entre sus edificios, plazas y barrios patrimoniales. Una ruta tranquila por el centro histórico, ideal para una primera aventura.',
      'Ride through the streets where Santiago began and uncover stories hidden among its buildings, squares and heritage neighbourhoods. A relaxed downtown route, ideal for a first adventure.',
      'Percorra as ruas onde Santiago começou e descubra histórias escondidas entre prédios, praças e bairros históricos.'),
    categories: ['historia', 'arquitectura', 'cultura'], difficulty: 'easy', durationMin: 90, audience: 'tourist', discovery: 'iconic',
    referenceDistanceKm: 8.4,
    route: [[-33.44289, -70.65393], [-33.4413, -70.6537], [-33.4400, -70.6531], [-33.4385, -70.6520], [-33.43778, -70.65046], [-33.4365, -70.6507], [-33.4352, -70.6509], [-33.43338, -70.65100], [-33.4336, -70.6490], [-33.4341, -70.6468], [-33.4345, -70.6450], [-33.43444, -70.64347], [-33.4355, -70.6425], [-33.4365, -70.6412], [-33.4372, -70.6403], [-33.43783, -70.63972], [-33.4386, -70.6402], [-33.4393, -70.6415], [-33.4400, -70.6428], [-33.44040, -70.64376]],
    accessibility: A11Y_URBAN,
    safety: L('Usa casco, respeta la señalización y detente antes de interactuar con la aplicación.', 'Wear a helmet, follow traffic signs and stop before using the app.', 'Use capacete, respeite a sinalização e pare antes de usar o aplicativo.')
  },
  {
    id: 'exp_yungay', operatorId: 'op_bikeorange', status: 'published', mode: 'full', cover: 'cultura',
    name: L('Los secretos de Yungay', 'Secrets of Yungay', 'Os segredos de Yungay'),
    summary: L('Rincones poco conocidos de un barrio patrimonial.', 'Little-known corners of a heritage district.', 'Recantos pouco conhecidos de um bairro histórico.'),
    description: L('Pasajes, fachadas de colores y plazas de barrio. Yungay conserva la vida de la ciudad de comienzos del siglo XX y una intensa actividad cultural. Una ruta para quienes viven en Santiago y quieren salir de la rutina.',
      'Passages, colourful facades and neighbourhood squares. Yungay preserves early twentieth-century city life and a lively cultural scene.', ''),
    categories: ['cultura', 'historia', 'descubrimiento'], difficulty: 'easy', durationMin: 75, audience: 'local', discovery: 'hidden',
    referenceDistanceKm: 6.2,
    route: [[-33.44055, -70.66255], [-33.4401, -70.6648], [-33.43915, -70.66717], [-33.4385, -70.6700], [-33.4376, -70.6720], [-33.4385, -70.6727], [-33.4395, -70.6745], [-33.4397, -70.6775], [-33.43955, -70.67960], [-33.4405, -70.6805], [-33.44133, -70.68170]],
    accessibility: {
      terrain: L('Calles de barrio planas con tránsito moderado.', 'Flat neighbourhood streets with moderate traffic.', ''),
      slope: 'low', surface: L('Asfalto con veredas angostas.', 'Asphalt with narrow sidewalks.', ''),
      obstacles: L('Sin ciclovía en la mayor parte del trayecto. Condiciones no verificadas en terreno.', 'No bike lane on most of the route. Conditions not verified on site.', ''),
      services: L('Cafeterías y comercio de barrio.', 'Cafés and local shops.', ''), verified: false
    },
    safety: L('Circula por la calzada con precaución y respeta a peatones en los pasajes.', 'Ride carefully and give way to pedestrians in passages.', '')
  },
  {
    id: 'exp_cerros', operatorId: 'op_bikeorange', status: 'published', mode: 'full', cover: 'naturaleza',
    name: L('Entre cerros y naturaleza', 'Hills and nature', 'Entre morros e natureza'),
    summary: L('Sube al cerro San Cristóbal y mira la ciudad desde lo alto.', 'Climb San Cristóbal Hill and see the city from above.', 'Suba o morro San Cristóbal e veja a cidade do alto.'),
    description: L('Una ruta con pendientes por el Parque Metropolitano: miradores, jardines y senderos con vista a la cordillera. Requiere una condición física moderada.',
      'A hilly route through the Metropolitan Park: viewpoints, gardens and trails facing the Andes. Requires moderate fitness.', ''),
    categories: ['naturaleza'], difficulty: 'moderate', durationMin: 120, audience: 'both', discovery: 'mixed',
    referenceDistanceKm: 12,
    route: [[-33.4300, -70.6345], [-33.4290, -70.6356], [-33.4282, -70.6360], [-33.4268, -70.6352], [-33.4258, -70.6340], [-33.4253, -70.6330], [-33.4255, -70.6300], [-33.4250, -70.6270], [-33.4247, -70.6255], [-33.4235, -70.6225], [-33.4222, -70.6200], [-33.4212, -70.6185]],
    accessibility: {
      terrain: L('Camino pavimentado de montaña con curvas.', 'Paved mountain road with bends.', ''),
      slope: 'high', surface: L('Asfalto; algunos senderos de tierra opcionales.', 'Asphalt; some optional dirt trails.', ''),
      obstacles: L('Pendientes pronunciadas y tránsito de vehículos del parque. Condiciones no verificadas.', 'Steep slopes and park traffic. Conditions not verified.', ''),
      services: L('Baños, bebederos y cafetería en la cumbre.', 'Restrooms, fountains and café at the summit.', ''), verified: false
    },
    safety: L('Hidrátate, usa protector solar y desciende a velocidad moderada.', 'Stay hydrated, use sunscreen and descend at a moderate speed.', '')
  },
  {
    id: 'exp_vr_mapocho', operatorId: 'op_verderuta', status: 'published', mode: 'full', cover: 'parques',
    name: L('Ribera verde del Mapocho', 'Green banks of the Mapocho', 'Margem verde do Mapocho'),
    summary: L('Parques encadenados junto al río, de poniente a oriente.', 'A chain of riverside parks, from west to east.', 'Parques encadeados junto ao rio.'),
    description: L('Pedalea por la ribera del río Mapocho uniendo parques urbanos, espacios culturales y esculturas al aire libre. Ruta de demostración del operador ficticio Verde Ruta.',
      'Ride along the Mapocho river linking urban parks, cultural spaces and open-air sculptures. Demo route by the fictional operator Verde Ruta.', ''),
    categories: ['naturaleza', 'cultura'], difficulty: 'easy', durationMin: 100, audience: 'both', discovery: 'mixed',
    referenceDistanceKm: 7,
    route: [[-33.4300, -70.6640], [-33.4308, -70.6590], [-33.4317, -70.6527], [-33.4335, -70.6480], [-33.4352, -70.6430], [-33.4367, -70.6379], [-33.4345, -70.6330], [-33.4325, -70.6290], [-33.4305, -70.6270], [-33.4270, -70.6200], [-33.4235, -70.6140], [-33.4195, -70.6075]],
    accessibility: {
      terrain: L('Ciclovía del parque y parques ribereños.', 'Park bike lane and riverside parks.', ''),
      slope: 'low', surface: L('Asfalto y maicillo.', 'Asphalt and fine gravel.', ''),
      obstacles: L('Cruces de avenidas con semáforo. Condiciones no verificadas.', 'Avenue crossings with traffic lights. Conditions not verified.', ''),
      services: L('Bebederos y zonas de descanso.', 'Fountains and rest areas.', ''), verified: false
    },
    safety: L('Comparte la ciclovía con respeto y reduce la velocidad en zonas de juegos.', 'Share the bike lane respectfully and slow down near playgrounds.', '')
  },

  /* ---------------- Vistas previas (catálogo, filtros y recomendaciones) ---------------- */
  preview('exp_italia', 'op_bikeorange', 'gastronomia', L('Sabores de Barrio Italia', 'Flavours of Barrio Italia', 'Sabores do Barrio Italia'),
    L('Cafés, talleres y cocina de barrio.', 'Cafés, workshops and neighbourhood food.', 'Cafés, oficinas e cozinha de bairro.'), ['gastronomia', 'cultura'], 'easy', 90, 5.5, 'both', 'mixed',
    [[-33.4475, -70.6232], [-33.4452, -70.6224], [-33.4430, -70.6215]], [['Avenida Italia', -33.4475, -70.6232], ['Calle Girardi', -33.4430, -70.6215]]),
  preview('exp_arte', 'op_bikeorange', 'arte', L('Arte urbano de Santiago', 'Santiago street art', 'Arte urbana de Santiago'),
    L('Murales y museos a cielo abierto.', 'Murals and open-air museums.', 'Murais e museus a céu aberto.'), ['arte', 'cultura'], 'easy', 80, 7, 'local', 'hidden',
    [[-33.4320, -70.6340], [-33.4600, -70.6450], [-33.4925, -70.6530]], [['Barrio Bellavista', -33.4320, -70.6340], ['Museo a Cielo Abierto, San Miguel', -33.4925, -70.6530]]),
  preview('exp_arquitectura', 'op_bikeorange', 'arquitectura', L('Arquitectura y patrimonio', 'Architecture and heritage', 'Arquitetura e patrimônio'),
    L('Palacios, bibliotecas y fachadas del siglo XIX.', 'Palaces, libraries and 19th-century facades.', 'Palácios, bibliotecas e fachadas do século XIX.'), ['arquitectura', 'historia'], 'moderate', 110, 10, 'tourist', 'iconic',
    [[-33.4417, -70.6455], [-33.4460, -70.6500], [-33.4505, -70.6555]], [['Biblioteca Nacional', -33.4417, -70.6455], ['Palacio Cousiño', -33.4505, -70.6555]]),
  preview('exp_parques', 'op_bikeorange', 'parques', L('Santiago entre parques', 'Santiago between parks', 'Santiago entre parques'),
    L('Una vuelta verde por parques tradicionales.', 'A green loop through classic parks.', 'Um passeio verde por parques tradicionais.'), ['naturaleza'], 'easy', 90, 9, 'both', 'iconic',
    [[-33.4500, -70.6500], [-33.4570, -70.6560], [-33.4645, -70.6610]], [['Parque Almagro', -33.4500, -70.6500], ['Parque O\'Higgins', -33.4645, -70.6610]]),
  preview('exp_rincones', 'op_bikeorange', 'descubrimiento', L('Rincones desconocidos', 'Hidden corners', 'Recantos desconhecidos'),
    L('Barrios con historia lejos de las rutas habituales.', 'Historic quarters off the beaten track.', 'Bairros históricos fora das rotas habituais.'), ['descubrimiento', 'historia', 'arquitectura'], 'moderate', 120, 11, 'local', 'hidden',
    [[-33.4440, -70.6640], [-33.4445, -70.6580], [-33.4445, -70.6510]], [['Barrio Concha y Toro', -33.4440, -70.6640], ['Barrio París-Londres', -33.4445, -70.6510]]),
  preview('exp_vr_mahuida', 'op_verderuta', 'naturaleza', L('Precordillera en Mahuida', 'Foothills at Mahuida', 'Pré-cordilheira em Mahuida'),
    L('Senderos de precordillera al oriente de la ciudad.', 'Foothill trails east of the city.', 'Trilhas de pré-cordilheira a leste da cidade.'), ['naturaleza', 'descubrimiento'], 'hard', 150, 14, 'local', 'hidden',
    [[-33.4370, -70.5320], [-33.4480, -70.5330], [-33.4600, -70.5330]], [['Parque Aguas de Ramón', -33.4370, -70.5320], ['Parque Mahuida', -33.4600, -70.5330]]),

  /* ---------------- Estados administrativos de ejemplo ---------------- */
  {
    id: 'exp_nocturno', operatorId: 'op_bikeorange', status: 'unpublished', mode: 'preview', cover: 'arquitectura',
    name: L('Santiago nocturno', 'Santiago by night', ''), summary: L('Fachadas iluminadas del centro.', 'Lit facades downtown.', ''),
    description: L('Experiencia temporalmente despublicada mientras se revisan condiciones de seguridad nocturna.', 'Temporarily unpublished while night safety is reviewed.', ''),
    categories: ['arquitectura', 'historia'], difficulty: 'easy', durationMin: 70, audience: 'both', discovery: 'mixed', referenceDistanceKm: 6,
    route: [[-33.4378, -70.6505], [-33.4404, -70.6436]], accessibility: { ...A11Y_URBAN }, safety: L('Usa luces delantera y trasera.', 'Use front and rear lights.', '')
  },
  {
    id: 'exp_gastro_draft', operatorId: 'op_bikeorange', status: 'draft', mode: 'full', cover: 'gastronomia',
    name: L('Ruta gastronómica', '', ''), summary: L('Mercados y picadas tradicionales.', '', ''),
    description: L('Borrador en preparación.', '', ''), categories: ['gastronomia'], difficulty: 'easy', durationMin: 0, audience: 'both', discovery: 'mixed', referenceDistanceKm: 0,
    route: [], accessibility: { terrain: L(''), slope: 'unknown', surface: L(''), obstacles: L(''), services: L(''), verified: false }, safety: L('')
  }
];

function preview(id, operatorId, cover, name, summary, categories, difficulty, durationMin, km, audience, discovery, route, pts) {
  return {
    id, operatorId, status: 'published', mode: 'preview', cover, name, summary,
    description: L(`${summary.es} Experiencia en vista previa: el recorrido interactivo, las narraciones y los desafíos se encuentran en preparación.`,
      summary.en ? `${summary.en} Preview experience: the interactive ride, narrations and challenges are being prepared.` : '', ''),
    categories, difficulty, durationMin, audience, discovery, referenceDistanceKm: km, route,
    accessibility: { terrain: L('Información en preparación.', 'Information being prepared.', ''), slope: 'unknown', surface: L(''), obstacles: L(''), services: L(''), verified: false },
    safety: L('Usa casco y respeta la señalización.', 'Wear a helmet and follow traffic signs.', ''),
    _previewPoints: pts
  };
}

/* ---------------- Puntos turísticos ---------------- */
const P = (experienceId, order, id, name, description, lat, lng, extra = {}) =>
  ({ id, experienceId, order, name, description, lat, lng, special: false, tags: [], ...extra });

export const POINTS = [
  P('exp_historico', 1, 'pt_moneda', L('Palacio de La Moneda'), L('Sede de la Presidencia de la República. Su fachada neoclásica, diseñada por Joaquín Toesca, es uno de los íconos del centro cívico.', 'Seat of the Presidency of Chile. Its neoclassical facade, designed by Joaquín Toesca, is an icon of the civic centre.', 'Sede da Presidência do Chile, com fachada neoclássica de Joaquín Toesca.'), -33.44289, -70.65393, { tags: ['historia', 'arquitectura'] }),
  P('exp_historico', 2, 'pt_plaza_armas', L('Plaza de Armas'), L('Punto de origen de la ciudad fundada en 1541. La rodean la Catedral Metropolitana, el Correo Central y el Museo Histórico Nacional.', 'Where the city was founded in 1541, surrounded by the Cathedral, the Central Post Office and the National History Museum.', 'Onde a cidade foi fundada em 1541, cercada pela Catedral e pelo Museu Histórico Nacional.'), -33.43778, -70.65046, { tags: ['historia'] }),
  P('exp_historico', 3, 'pt_mercado', L('Mercado Central'), L('Mercado inaugurado en el siglo XIX, reconocido por su estructura metálica y su oferta de pescados y mariscos.', 'Nineteenth-century market known for its iron structure and seafood.', 'Mercado do século XIX conhecido pela estrutura metálica e frutos do mar.'), -33.43338, -70.65100, { tags: ['gastronomia', 'arquitectura'] }),
  P('exp_historico', 4, 'pt_bellas_artes', L('Museo Nacional de Bellas Artes'), L('Uno de los espacios culturales más representativos de Santiago, ubicado en el Parque Forestal.', 'One of Santiago\'s most representative cultural venues, located in Parque Forestal.', 'Um dos espaços culturais mais representativos de Santiago, no Parque Forestal.'), -33.43444, -70.64347, { tags: ['arte', 'arquitectura'] }),
  P('exp_historico', 5, 'pt_lastarria', L('Barrio Lastarria'), L('Barrio de calles adoquinadas, librerías, cafés y salas de teatro. Un punto especial para descubrir a pie.', 'Cobbled streets, bookshops, cafés and theatres. A special spot to explore on foot.', 'Ruas de paralelepípedo, livrarias, cafés e teatros.'), -33.43783, -70.63972, { special: true, tags: ['cultura'] }),
  P('exp_historico', 6, 'pt_santa_lucia', L('Cerro Santa Lucía'), L('Antiguo cerro Huelén, donde se instaló Pedro de Valdivia. Hoy es un parque con terrazas, fuentes y miradores.', 'The former Huelén hill, where Pedro de Valdivia settled. Today a park with terraces and viewpoints.', 'Antigo morro Huelén, hoje um parque com terraços e mirantes.'), -33.44040, -70.64376, { tags: ['historia', 'naturaleza'] }),

  P('exp_yungay', 1, 'pt_plaza_brasil', L('Plaza Brasil'), L('Corazón del barrio Brasil, con juegos escultóricos y vida de barrio.', 'Heart of Barrio Brasil, with sculptural playgrounds and local life.', ''), -33.44055, -70.66255, { tags: ['cultura'] }),
  P('exp_yungay', 2, 'pt_lavaud', L('Boulevard Lavaud'), L('Antigua peluquería francesa convertida en restaurante y anticuario. Un punto especial lleno de objetos de época.', 'A former French barbershop turned restaurant and antique shop.', ''), -33.43915, -70.66717, { special: true, tags: ['gastronomia', 'historia'] }),
  P('exp_yungay', 3, 'pt_plaza_yungay', L('Plaza Yungay'), L('Plaza tradicional del barrio, presidida por el Monumento al Roto Chileno.', 'Traditional square presided over by the Monument to the Roto Chileno.', ''), -33.4376, -70.6720, { tags: ['historia'] }),
  P('exp_yungay', 4, 'pt_adriana', L('Pasaje Adriana Cousiño'), L('Pasaje residencial de fachadas continuas, ejemplo de la vivienda de comienzos del siglo XX.', 'Residential passage with continuous facades from the early twentieth century.', ''), -33.4395, -70.6745, { tags: ['arquitectura'] }),
  P('exp_yungay', 5, 'pt_memoria', L('Museo de la Memoria y los Derechos Humanos'), L('Espacio dedicado a la memoria y la reflexión sobre los derechos humanos.', 'A space for memory and reflection on human rights.', ''), -33.43955, -70.67960, { tags: ['historia', 'cultura'] }),
  P('exp_yungay', 6, 'pt_quinta', L('Parque Quinta Normal'), L('Gran parque histórico que reúne museos, lagunas y arboledas.', 'Large historic park with museums, ponds and groves.', ''), -33.44133, -70.68170, { tags: ['naturaleza'] }),

  P('exp_cerros', 1, 'pt_pionono', L('Acceso Pío Nono'), L('Entrada al Parque Metropolitano desde el barrio Bellavista, junto a la estación del funicular.', 'Entrance to the Metropolitan Park from Bellavista, next to the funicular station.', ''), -33.4300, -70.6345, { tags: ['naturaleza'] }),
  P('exp_cerros', 2, 'pt_cumbre', L('Cumbre del cerro San Cristóbal'), L('Santuario y mirador con vista panorámica de Santiago y la cordillera de los Andes.', 'Sanctuary and viewpoint overlooking Santiago and the Andes.', ''), -33.4253, -70.6330, { tags: ['naturaleza', 'historia'] }),
  P('exp_cerros', 3, 'pt_tupahue', L('Mirador Tupahue'), L('Sector de bosques y miradores menos concurrido. Un punto especial para hacer una pausa.', 'A quieter forest and viewpoint area. A special spot to pause.', ''), -33.4247, -70.6255, { special: true, tags: ['naturaleza'] }),
  P('exp_cerros', 4, 'pt_japones', L('Jardín Japonés'), L('Jardín de inspiración japonesa con estanques, puentes y cerezos.', 'Japanese-style garden with ponds, bridges and cherry trees.', ''), -33.4212, -70.6185, { tags: ['naturaleza', 'cultura'] }),

  P('exp_vr_mapocho', 1, 'pt_reyes', L('Parque de los Reyes'), L('Parque ribereño con áreas deportivas y ciclovía junto al Mapocho.', 'Riverside park with sports areas and a bike lane.', ''), -33.4300, -70.6640, { tags: ['naturaleza'] }),
  P('exp_vr_mapocho', 2, 'pt_estacion', L('Centro Cultural Estación Mapocho'), L('Antigua estación ferroviaria convertida en centro cultural.', 'Former railway station turned cultural centre.', ''), -33.4317, -70.6527, { tags: ['cultura', 'arquitectura'] }),
  P('exp_vr_mapocho', 3, 'pt_fuente', L('Fuente Alemana'), L('Fuente monumental del Parque Forestal, donada por la colectividad alemana con motivo del Centenario.', 'Monumental fountain in Parque Forestal, donated by the German community for the Centenary.', ''), -33.4367, -70.6379, { tags: ['historia', 'arte'] }),
  P('exp_vr_mapocho', 4, 'pt_balmaceda', L('Parque Balmaceda'), L('Parque lineal de jardines y fuentes a lo largo de avenida Providencia.', 'Linear park with gardens and fountains along Providencia avenue.', ''), -33.4305, -70.6270, { tags: ['naturaleza'] }),
  P('exp_vr_mapocho', 5, 'pt_esculturas', L('Parque de las Esculturas'), L('Museo al aire libre con obras de escultores chilenos junto al río. Punto especial.', 'Open-air museum with works by Chilean sculptors by the river. Special spot.', ''), -33.4195, -70.6075, { special: true, tags: ['arte', 'naturaleza'] })
];

// Puntos referenciales de las vistas previas.
EXPERIENCES.filter((e) => e._previewPoints).forEach((e) => {
  e._previewPoints.forEach(([name, lat, lng], i) => POINTS.push(P(e.id, i + 1, `pt_${e.id.slice(4)}_${i + 1}`, L(name), L('Punto referencial de la vista previa.', 'Reference point of the preview.', ''), lat, lng)));
  delete e._previewPoints;
});
POINTS.push(P('exp_nocturno', 1, 'pt_noct_1', L('Plaza de Armas'), L('Punto referencial.'), -33.4378, -70.6505));
POINTS.push(P('exp_nocturno', 2, 'pt_noct_2', L('Cerro Santa Lucía'), L('Punto referencial.'), -33.4404, -70.6436));

/* ---------------- Narraciones ---------------- */
const N = (experienceId, id, type, pointId, text, trigger) => ({ id, experienceId, type, pointId, text, trigger });
const ZONE = (lat, lng, radius = 80) => ({ kind: 'zone', lat, lng, radius });

export const NARRATIONS = [
  N('exp_historico', 'nar_hist_welcome', 'welcome', null, L('Bienvenido a Santiago histórico. Durante el recorrido visitaremos seis lugares del centro de la ciudad. Recuerda detenerte antes de interactuar con la aplicación.', 'Welcome to Historic Santiago. We will visit six downtown places. Remember to stop before using the app.', 'Bem-vindo a Santiago histórico. Lembre-se de parar antes de usar o aplicativo.'), { kind: 'start' }),
  N('exp_historico', 'nar_hist_seg1', 'segment', null, L('Avanzas por el barrio cívico. Muchos de estos edificios fueron construidos durante la primera mitad del siglo veinte.', 'You are riding through the civic district. Many of these buildings date from the first half of the twentieth century.', ''), ZONE(-33.4400, -70.6531, 70)),
  N('exp_historico', 'nar_hist_seg2', 'segment', null, L('A tu derecha corre el río Mapocho. El Parque Forestal se construyó sobre terrenos ganados al río a fines del siglo diecinueve.', 'The Mapocho river runs to your right. Parque Forestal was built on land reclaimed from the river in the late nineteenth century.', ''), ZONE(-33.4341, -70.6468, 70)),
  N('exp_historico', 'nar_hist_final', 'final', null, L('Has completado Santiago histórico. Gracias por pedalear con Bike Orange.', 'You have completed Historic Santiago. Thanks for riding with Bike Orange.', 'Você completou Santiago histórico. Obrigado por pedalar com a Bike Orange.'), { kind: 'end' }),
  ...pointNarrations('exp_historico', 'hist', [
    ['pt_moneda', 'Te acercas al Palacio de La Moneda.', 'You are approaching La Moneda Palace.', 'Llegaste al Palacio de La Moneda, sede de la Presidencia. Observa su fachada neoclásica y la Plaza de la Constitución.', 'You have arrived at La Moneda Palace, seat of the Presidency. Notice its neoclassical facade.'],
    ['pt_plaza_armas', 'En pocos metros llegarás a la Plaza de Armas.', 'The Plaza de Armas is just ahead.', 'Estás en la Plaza de Armas, el lugar donde Pedro de Valdivia fundó Santiago en 1541.', 'You are at the Plaza de Armas, where Pedro de Valdivia founded Santiago in 1541.'],
    ['pt_mercado', 'Se aproxima el Mercado Central.', 'The Central Market is coming up.', 'Llegaste al Mercado Central. Levanta la vista para apreciar su estructura metálica.', 'You have reached the Central Market. Look up to admire its iron structure.'],
    ['pt_bellas_artes', 'Te acercas al Museo Nacional de Bellas Artes.', 'You are approaching the National Fine Arts Museum.', 'Este es el Museo Nacional de Bellas Artes, rodeado por los árboles del Parque Forestal.', 'This is the National Fine Arts Museum, surrounded by the trees of Parque Forestal.'],
    ['pt_lastarria', 'Estás cerca del barrio Lastarria.', 'You are close to Barrio Lastarria.', 'Descubriste el barrio Lastarria, un punto especial. Te recomendamos recorrerlo caminando junto a tu bicicleta.', 'You discovered Barrio Lastarria, a special spot. We recommend walking your bike here.'],
    ['pt_santa_lucia', 'El cerro Santa Lucía está a la vista.', 'Santa Lucía Hill is in sight.', 'Llegaste al cerro Santa Lucía, el antiguo cerro Huelén. Desde sus terrazas se observa el centro de la ciudad.', 'You have reached Santa Lucía Hill, the ancient Huelén. Its terraces overlook downtown.']
  ]),

  N('exp_yungay', 'nar_yun_welcome', 'welcome', null, L('Bienvenido a Los secretos de Yungay. Hoy recorrerás un barrio patrimonial lleno de historias de vecinos.', 'Welcome to Secrets of Yungay, a heritage neighbourhood full of local stories.', ''), { kind: 'start' }),
  N('exp_yungay', 'nar_yun_seg1', 'segment', null, L('Observa las fachadas continuas: en estas calles vivieron artesanos, comerciantes y artistas.', 'Notice the continuous facades: craftsmen, merchants and artists lived on these streets.', ''), ZONE(-33.4385, -70.6700, 70)),
  N('exp_yungay', 'nar_yun_final', 'final', null, L('Terminaste Los secretos de Yungay. Vuelve cuando quieras a descubrir nuevos rincones.', 'You finished Secrets of Yungay.', ''), { kind: 'end' }),
  ...pointNarrations('exp_yungay', 'yun', [
    ['pt_plaza_brasil', 'Te acercas a Plaza Brasil.', '', 'Llegaste a Plaza Brasil, punto de encuentro del barrio.', ''],
    ['pt_lavaud', 'Muy cerca está el Boulevard Lavaud.', '', 'Descubriste el Boulevard Lavaud, un punto especial lleno de objetos de época.', ''],
    ['pt_plaza_yungay', 'Se acerca la Plaza Yungay.', '', 'Estás en la Plaza Yungay, frente al Monumento al Roto Chileno.', ''],
    ['pt_adriana', 'Te aproximas al pasaje Adriana Cousiño.', '', 'Este es el pasaje Adriana Cousiño. Recórrelo con calma y respeta a los vecinos.', ''],
    ['pt_memoria', 'Se aproxima el Museo de la Memoria.', '', 'Llegaste al Museo de la Memoria y los Derechos Humanos, un espacio de reflexión.', ''],
    ['pt_quinta', 'El Parque Quinta Normal está cerca.', '', 'Llegaste al Parque Quinta Normal, final del recorrido por el barrio.', '']
  ]),

  N('exp_cerros', 'nar_cer_welcome', 'welcome', null, L('Bienvenido a Entre cerros y naturaleza. La ruta tiene pendientes: avanza a tu ritmo y descansa cuando lo necesites.', 'Welcome to Hills and nature. The route has slopes: ride at your own pace.', ''), { kind: 'start' }),
  N('exp_cerros', 'nar_cer_seg1', 'segment', null, L('Estás subiendo por el camino del parque. Mantén tu derecha y atención a los vehículos.', 'You are climbing the park road. Keep right and watch for vehicles.', ''), ZONE(-33.4268, -70.6352, 70)),
  N('exp_cerros', 'nar_cer_final', 'final', null, L('Completaste Entre cerros y naturaleza. Desciende con precaución.', 'You completed Hills and nature. Descend carefully.', ''), { kind: 'end' }),
  ...pointNarrations('exp_cerros', 'cer', [
    ['pt_pionono', 'Te acercas al acceso Pío Nono.', '', 'Estás en el acceso Pío Nono. Desde aquí parte el funicular hacia la cumbre.', ''],
    ['pt_cumbre', 'La cumbre está cerca.', '', 'Llegaste a la cumbre del cerro San Cristóbal. Disfruta la vista de la cordillera.', ''],
    ['pt_tupahue', 'Se aproxima el mirador Tupahue.', '', 'Descubriste el mirador Tupahue, un punto especial para descansar entre los árboles.', ''],
    ['pt_japones', 'El Jardín Japonés está cerca.', '', 'Llegaste al Jardín Japonés. En primavera florecen sus cerezos.', '']
  ]),

  N('exp_vr_mapocho', 'nar_vr_welcome', 'welcome', null, L('Bienvenido a Ribera verde del Mapocho, una experiencia de Verde Ruta.', 'Welcome to Green banks of the Mapocho, a Verde Ruta experience.', ''), { kind: 'start' }),
  N('exp_vr_mapocho', 'nar_vr_final', 'final', null, L('Completaste la ribera verde. Gracias por pedalear con Verde Ruta.', 'You completed the green banks. Thanks for riding with Verde Ruta.', ''), { kind: 'end' }),
  ...pointNarrations('exp_vr_mapocho', 'vr', [
    ['pt_reyes', 'Te acercas al Parque de los Reyes.', '', 'Estás en el Parque de los Reyes, inicio de la ribera verde.', ''],
    ['pt_estacion', 'Se aproxima la Estación Mapocho.', '', 'Llegaste al Centro Cultural Estación Mapocho, antigua estación de trenes.', ''],
    ['pt_fuente', 'La Fuente Alemana está cerca.', '', 'Estás frente a la Fuente Alemana, en el Parque Forestal.', ''],
    ['pt_balmaceda', 'Te acercas al Parque Balmaceda.', '', 'Llegaste al Parque Balmaceda, con jardines a lo largo de la avenida.', ''],
    ['pt_esculturas', 'El Parque de las Esculturas está cerca.', '', 'Descubriste el Parque de las Esculturas, un museo al aire libre.', '']
  ])
];

function pointNarrations(experienceId, code, rows) {
  return rows.flatMap(([pointId, apEs, apEn, arEs, arEn]) => [
    N(experienceId, `nar_${code}_ap_${pointId}`, 'approach', pointId, L(apEs, apEn, ''), { kind: 'approach' }),
    N(experienceId, `nar_${code}_ar_${pointId}`, 'arrival', pointId, L(arEs, arEn, ''), { kind: 'arrival' })
  ]);
}

/* ---------------- Desafíos ---------------- */
const C = (experienceId, pointId, id, question, options, correctIndex) => ({ id, experienceId, pointId, question, options, correctIndex, points: 20 });

export const CHALLENGES = [
  C('exp_historico', 'pt_moneda', 'ch_moneda', L('¿Qué función cumple hoy el Palacio de La Moneda?', 'What is La Moneda Palace used for today?', 'Qual é a função atual do Palácio de La Moneda?'),
    [L('Sede de la Presidencia de la República', 'Seat of the Presidency', 'Sede da Presidência'), L('Museo de historia natural', 'Natural history museum', 'Museu de história natural'), L('Estación de trenes', 'Train station', 'Estação de trem')], 0),
  C('exp_historico', 'pt_plaza_armas', 'ch_armas', L('¿Quién fundó Santiago en 1541?', 'Who founded Santiago in 1541?', 'Quem fundou Santiago em 1541?'),
    [L('Diego de Almagro'), L('Pedro de Valdivia'), L('Bernardo O\'Higgins')], 1),
  C('exp_historico', 'pt_mercado', 'ch_mercado', L('¿En qué siglo se inauguró el Mercado Central?', 'In which century did the Central Market open?', 'Em que século foi inaugurado o Mercado Central?'),
    [L('Siglo XVIII', '18th century', 'Século XVIII'), L('Siglo XIX', '19th century', 'Século XIX'), L('Siglo XX', '20th century', 'Século XX')], 1),
  C('exp_historico', 'pt_bellas_artes', 'ch_bellas', L('¿En qué parque se encuentra este museo?', 'Which park is this museum in?', 'Em que parque fica este museu?'),
    [L('Parque Forestal'), L('Parque Bicentenario'), L('Parque Araucano')], 0),
  C('exp_historico', 'pt_santa_lucia', 'ch_lucia', L('¿Con qué nombre se conocía antiguamente el cerro Santa Lucía?', 'What was the former name of Santa Lucía Hill?', 'Qual era o antigo nome do morro Santa Lucía?'),
    [L('Manquehue'), L('Chena'), L('Huelén')], 2),

  C('exp_yungay', 'pt_plaza_yungay', 'ch_roto', L('¿Qué monumento preside la Plaza Yungay?', 'Which monument presides over Plaza Yungay?', ''),
    [L('Monumento al Roto Chileno', 'Monument to the Roto Chileno'), L('Fuente Alemana', 'German Fountain'), L('Monumento a Colón', 'Columbus Monument')], 0),
  C('exp_yungay', 'pt_memoria', 'ch_memoria', L('¿En qué año abrió sus puertas el Museo de la Memoria?', 'In which year did the Museum of Memory open?', ''),
    [L('1990'), L('2010'), L('2020')], 1),
  C('exp_yungay', 'pt_quinta', 'ch_quinta', L('¿Qué museo se encuentra dentro del Parque Quinta Normal?', 'Which museum is inside Quinta Normal Park?', ''),
    [L('Museo Nacional de Historia Natural', 'National Natural History Museum'), L('Museo Precolombino', 'Pre-Columbian Museum'), L('Museo de Bellas Artes', 'Fine Arts Museum')], 0),

  C('exp_cerros', 'pt_pionono', 'ch_funicular', L('¿Qué medio de transporte histórico sube desde Pío Nono a la cumbre?', 'Which historic transport climbs from Pío Nono to the summit?', ''),
    [L('Tranvía', 'Tram'), L('Funicular'), L('Tren de cremallera', 'Rack railway')], 1),
  C('exp_cerros', 'pt_cumbre', 'ch_altura', L('¿Qué altura aproximada tiene la cumbre sobre el nivel del mar?', 'What is the approximate altitude of the summit?', ''),
    [L('Cerca de 300 m', 'About 300 m'), L('Cerca de 880 m', 'About 880 m'), L('Cerca de 2.000 m', 'About 2,000 m')], 1),
  C('exp_cerros', 'pt_japones', 'ch_cerezo', L('¿Qué árbol emblemático de Japón florece en este jardín?', 'Which emblematic Japanese tree blooms in this garden?', ''),
    [L('Araucaria'), L('Cerezo', 'Cherry tree'), L('Palma chilena', 'Chilean palm')], 1),

  C('exp_vr_mapocho', 'pt_estacion', 'ch_estacion', L('¿Qué función cumplía originalmente la Estación Mapocho?', 'What was Mapocho Station originally?', ''),
    [L('Estación de trenes', 'Train station'), L('Mercado', 'Market'), L('Cárcel', 'Prison')], 0),
  C('exp_vr_mapocho', 'pt_fuente', 'ch_fuente', L('¿Con motivo de qué celebración se donó la Fuente Alemana?', 'For which celebration was the German Fountain donated?', ''),
    [L('El Bicentenario', 'The Bicentenary'), L('El Centenario de la Independencia', 'The Centenary of Independence'), L('Una visita oficial', 'An official visit')], 1)
];

/* ---------------- Cuentas demostrativas ---------------- */
// Contraseñas EXCLUSIVAMENTE demostrativas. Se guardan como resumen SHA-256 con sal, nunca en texto plano.
export const DEMO_ACCOUNTS = {
  explorer: { email: 'explorador@demo.cl', password: 'BikeDemo2026', name: 'Camila Rojas', profile: 'local' },
  operators: [
    { email: 'admin@bikeorange.demo', password: 'OperadorDemo2026', name: 'Operador Bike Orange', operatorId: 'op_bikeorange' },
    { email: 'admin@verderuta.demo', password: 'OperadorDemo2026', name: 'Operador Verde Ruta', operatorId: 'op_verderuta' }
  ]
};

/** Exploradores ficticios que generan la actividad inicial de los indicadores administrativos. */
export const DEMO_EXPLORERS = [
  ['Andrés M.', 'tourist'], ['Valentina S.', 'local'], ['Tomás R.', 'tourist'], ['Isidora P.', 'local'], ['Lucas F.', 'tourist'],
  ['Martina C.', 'local'], ['Joaquín A.', 'local'], ['Sofía V.', 'tourist'], ['Benjamín L.', 'local'], ['Emilia G.', 'tourist']
];

/**
 * Plan de actividad demostrativa: [exploradorIdx, experiencia, diasAtras, puntosVisitados (n o 'all'), desafiosCorrectos, valoracion, comentario]
 * Los indicadores se calculan a partir de los registros resultantes, no de cifras fijas.
 */
export const DEMO_ACTIVITY = [
  [0, 'exp_historico', 1, 'all', 4, 5, 'Excelente forma de conocer el centro.'],
  [1, 'exp_yungay', 2, 'all', 3, 5, 'No conocía el pasaje Adriana Cousiño.'],
  [2, 'exp_historico', 2, 'all', 3, 4, 'Muy entretenido, aunque había mucha gente en la plaza.'],
  [3, 'exp_cerros', 3, 'all', 2, 4, 'La subida es exigente pero vale la pena.'],
  [4, 'exp_historico', 3, 3, 1, 3, 'Tuve que terminar antes, volveré.'],
  [5, 'exp_yungay', 4, 'all', 2, 5, ''],
  [6, 'exp_cerros', 5, 2, 1, null, ''],
  [7, 'exp_historico', 6, 'all', 5, 5, 'Las narraciones son muy claras.'],
  [8, 'exp_yungay', 8, 4, 2, 4, ''],
  [9, 'exp_cerros', 9, 'all', 3, 5, 'Gran vista desde la cumbre.'],
  [1, 'exp_historico', 11, 'all', 2, 4, ''],
  [3, 'exp_yungay', 13, 'all', 3, 4, 'Ideal para un domingo.'],
  [5, 'exp_vr_mapocho', 2, 'all', 2, 5, 'Muy agradable junto al río.'],
  [7, 'exp_vr_mapocho', 5, 3, 1, 4, ''],
  [9, 'exp_vr_mapocho', 7, 'all', 2, 5, '']
];
