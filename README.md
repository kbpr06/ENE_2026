# ENE 2026 · Taller de Diseño de Sistemas (ISI601)

Portal de prototipos de la Evaluación Nacional de Especialidad. Ingeniería en Informática.

| Caso | Estado | Ruta |
| --- | --- | --- |
| Tarea 1 · Minimarket La Esquina | Sin prototipo en el repositorio | `tarea1_minimarket/` |
| Tarea 2 · Bike Orange | Prototipo funcional según informe técnico | `tarea2_bikeorange/` |
| Tarea 3 · Holding Triple A | Prototipo funcional según informe técnico | `tarea3_holdingtriplea/` |
| Tarea 4 · Restaurante Siglo XXI | Prototipo funcional según informe técnico | `tarea4_restaurantesigloxxi/` |

## Ejecución local

El proyecto es estático: HTML5, CSS3 y módulos ES, sin compilación ni dependencias instaladas. Los módulos ES requieren un servidor HTTP; no funcionan abriendo el archivo directamente con `file://`.

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Luego abre `http://127.0.0.1:8080/` para el portal, `http://127.0.0.1:8080/tarea2_bikeorange/` para Bike Orange, `http://127.0.0.1:8080/tarea3_holdingtriplea/` para Holding Triple A o `http://127.0.0.1:8080/tarea4_restaurantesigloxxi/` para Restaurante Siglo XXI.

Bibliotecas cargadas desde CDN con versión fija (requieren conexión):

- Leaflet 1.9.4 con teselas de OpenStreetMap.
- Lucide 0.469.0 (Bike Orange y Holding Triple A).
- Google Fonts: Manrope, Inter e Instrument Serif.

Restaurante Siglo XXI no carga recursos externos: usa Inter si está instalada en el equipo y Arial como alternativa.

Si la cartografía no carga, el recorrido sigue funcionando con el listado de puntos y los controles de simulación.

Despliegue: la carpeta raíz puede publicarse tal cual en un hosting estático como Cloudflare Pages, sin comando de build. No se ha realizado ningún despliegue.

## Pruebas automatizadas

Las 25 pruebas cubren la lógica de negocio con Node.js 18 o superior, siguiendo los casos PF‑01 a PF‑08 del informe técnico:

- Catálogo de tres experiencias completas y filtros combinables.
- Visitas por proximidad, pausa, distancia sin duplicar y un solo recorrido activo.
- Recompensas sin duplicados dentro de una ejecución, bono de finalización, ocho niveles y cuatro logros.
- Persistencia de registrados, resultados temporales y perfil opcional del invitado.
- Registro, inicio de sesión y separación del perfil administrativo.
- Gestión y requisitos de publicación de experiencias.
- Identidad comercial con validación de contraste y preferencias de accesibilidad.

```powershell
node --test "tarea2_bikeorange/tests/*.test.mjs"
```

Holding Triple A cuenta con 21 pruebas de lógica (casos PF‑01 a PF‑10 del informe técnico y alcance por perfil y empresa):

```powershell
node --test "tarea3_holdingtriplea/tests/*.test.mjs"
```

Restaurante Siglo XXI cuenta con 16 pruebas de lógica, según los escenarios de validación de su informe técnico:

```powershell
node --test "tarea4_restaurantesigloxxi/tests/*.test.mjs"
```

## Credenciales demostrativas

Son credenciales ficticias, válidas solo para evaluar el prototipo.

| Perfil | Correo | Contraseña |
| --- | --- | --- |
| Explorador | `explorador@demo.cl` | `BikeDemo2026` |
| Administrador | `admin@bikeorange.demo` | `AdminDemo2026` |

La administración está en `#/admin` y en el enlace «Administración» del pie de página.

Holding Triple A (también visibles en el panel «Accesos de demostración» del inicio de sesión):

| Usuario | Contraseña | Perfil | Estado |
| --- | --- | --- | --- |
| `admin` | `Admin.Demo26` | Administrador · Holding | Activo |
| `austral` | `Austral.Demo26` | Encargado · Austral Corp | Activo |
| `american` | `American.Demo26` | Encargado · American Tur | Activo |
| `astral` | `Astral.Demo26` | Encargado · Astral Trip | Activo |
| `demo_inactivo` | `Inactivo.Demo26` | Encargado · Austral Corp | Inactivo |

Restaurante Siglo XXI (también visibles en «Accesos de prueba»). Todas las cuentas usan la contraseña `demo123`; el cliente elige una mesa y no necesita cuenta.

| Usuario | Perfil |
| --- | --- |
| `admin` | Administrador |
| `garzon` | Garzón |
| `cocina` | Cocina |
| `bodega` | Bodega |
| `finanzas` | Finanzas |

## Bike Orange: alcance

Pantallas del informe técnico:

| Código | Pantalla | Ruta |
| --- | --- | --- |
| BO‑01 | Inicio | `#/` |
| BO‑02 | Catálogo con búsqueda y filtros | `#/explorar` |
| BO‑03 | Detalle de experiencia | `#/experiencia/:id` |
| BO‑04 | Recorrido activo | `#/recorrido` |
| BO‑05 | Resumen del recorrido | `#/resumen` |
| BO‑06 | Perfil, avatar y logros | `#/perfil` |
| BO‑07 | Administración: experiencias e identidad comercial | `#/admin/...` |

- **Experiencias:** Santiago histórico, Santiago entre parques y Los secretos de Yungay, con 11 lugares y 6 desafíos de selección simple.
- **Recompensas:** 10 pts por punto visitado, 20 pts por desafío correcto y 50 pts por completar el recorrido. No se duplican dentro de una ejecución y pueden obtenerse nuevamente en recorridos posteriores.
- **Avatar y logros:** ocho niveles (0 a 1.900 pts) y cuatro logros: Primer pedaleo, Explorador, Curioso y Leyenda urbana.
- **Perfil:** el inicio ofrece «Soy turista» (filtro Emblemáticos), «Soy ciudadano» (filtro Rincones por descubrir) y «Explorar todas las experiencias» (sin filtros). La elección es opcional, no restringe el catálogo y sirve como valor inicial del registro.
- **Acceso:** registro, inicio de sesión o modo invitado, que no exige elegir perfil y se activa al iniciar un recorrido sin cuenta. Los resultados del invitado se mantienen solo durante la sesión.

## Bike Orange: decisiones técnicas

- **Persistencia:** `localStorage` con siete claves: `bo_users`, `bo_session`, `bo_experiences` (con puntos y desafíos), `bo_history`, `bo_rewards`, `bo_settings` y `bo_brand`.
  - Si el almacenamiento no está disponible, se usa memoria y se informa.
  - Los datos de versiones anteriores se regeneran automáticamente.
- **Autenticación y separación de perfiles:** son demostrativas, no seguridad productiva.
  - Las contraseñas se guardan como hash SHA‑256 con sal en el navegador.
  - Una implementación real requiere autenticación en servidor.
- **Simulación:**
  - La posición se controla manualmente sobre el mapa, con botones o con el teclado; no se usa la API de geolocalización.
  - Un punto se registra como visitado al llegar a menos de 30 m.
  - La distancia corresponde al avance máximo sobre el trazado, por lo que no se duplica al retroceder.
  - Las distancias se calculan sobre trazados referenciales no verificados en terreno.
- **Recorrido activo:** se mantiene en memoria. Al salir de la pantalla queda en pausa y puede reanudarse; al recargar la página se descarta (no hay recuperación de recorridos).
- **Identidad comercial:** nombre, uno de cuatro logotipos vectoriales y color principal con validación de contraste AA (4,5:1). Puede restablecerse a los valores predeterminados.

## Holding Triple A: alcance

| Código | Pantalla | Ruta |
| --- | --- | --- |
| HT‑01 | Inicio de sesión | `#/login` |
| HT‑02 | Panel general | `#/panel` |
| HT‑03 | Trabajadores, asistencia e historial | `#/trabajadores` |
| HT‑04 | Reportes y exportación CSV | `#/reportes` |
| HT‑05 | Usuarios | `#/usuarios` |

- **Datos iniciales:** 300 trabajadores ficticios activos (100 por empresa) con RUN válidos, y asistencia de los 30 días anteriores en días hábiles. El día de la primera carga queda con 138 en jornada, 114 jornadas finalizadas y 48 sin registro (84 % con entrada).
- **Asistencia:** registro manual de una entrada y una salida por día, con fecha automática; la salida debe ser posterior a la entrada. Cada registro conserva la empresa del trabajador al momento de la entrada.
- **Reportes:** REP‑01 a REP‑05 (estado civil, comuna, total por empresa, asistencia por trabajador y por empresa). El CSV usa UTF‑8, separador punto y coma, protección ante fórmulas e incluye todas las filas filtradas.
- **Alcance por perfil:** el administrador consulta las tres empresas y dispone del selector. Cada encargado ve y gestiona solo su empresa en panel, trabajadores, asistencia, reportes, CSV y usuarios; al crear fichas o cuentas, la empresa se asigna automáticamente. La restricción se valida en los servicios (`js/services/scope.js`), no solo en la interfaz.
- **Traslados:** cada asistencia permanece en su empresa histórica. Si un trabajador se traslada después de registrar su entrada del día, la salida la gestiona el administrador.
- **Persistencia:** `localStorage` con las claves `ht_companies`, `ht_workers`, `ht_attendance`, `ht_users`, `ht_session`, `ht_settings` y `ht_seed_version`. Se inicializa una sola vez; ante datos dañados informa el error sin reiniciar.
- **Acceso:** demostrativo, con contraseñas en hash SHA‑256 con sal en el navegador. No constituye seguridad real.
- **Fecha de los datos:** la distribución del día actual corresponde a la fecha de la primera carga. En días posteriores, los trabajadores aparecen «sin registro» hasta que se registre su asistencia.

Los wireframes de baja fidelidad (`.drawio` y PNG) están en `tarea3_holdingtriplea/wireframes/` y, como el resto de la documentación de trabajo, no se versionan.

## Restaurante Siglo XXI: alcance

| Código | Pantalla | Ruta |
| --- | --- | --- |
| R‑01 | Acceso | `#/acceso` |
| R‑02 | Panel administrativo | `#/panel` |
| R‑03 | Recursos: mesas, carta, insumos y proveedores | `#/recursos` |
| R‑04 | Compras y solicitud imprimible | `#/compras` |
| R‑05 | Carta y pedidos del cliente | `#/mesa` |
| R‑06 | Cocina | `#/cocina` |
| R‑07 | Salón (garzón) | `#/garzon` |
| R‑08 | Bodega | `#/bodega` |
| R‑09 | Finanzas | `#/finanzas` |
| R‑10 | Usuarios | `#/usuarios` |

- **Datos iniciales:** 4 mesas, 8 platos con receta, 20 insumos con un lote cada uno, 4 proveedores ficticios y 5 cuentas. No hay pedidos, pagos ni compras al iniciar.
- **Persistencia:** una clave de `localStorage`, `sigloXXI_v1`. Cada operación valida y guarda el estado completo, o no guarda nada. Ante datos dañados informa el error sin reiniciar.
- **Sesión:** se guarda por pestaña (`sessionStorage`), por lo que se pueden demostrar varios perfiles en paralelo. Las vistas se actualizan al detectar cambios de otra pestaña.
- **Cocina:** FIFO por estación, con una línea en preparación a la vez. Si a la más antigua le faltan insumos, conserva su lugar, se avisa a bodega y se habilita la siguiente que pueda prepararse.
- **Inventario:** descuento por FEFO al iniciar la preparación. Los ajustes de lote requieren indicar al administrador que autoriza.
- **Finanzas:** los ingresos se derivan de los pagos y cada compra genera un único egreso al pagarse. Las propinas se informan aparte.
- **Acceso:** demostrativo, con contraseñas en hash SHA‑256 con sal y permisos validados en cada acción. No constituye seguridad real.
- **Imágenes de la carta:** ilustraciones vectoriales propias.

Los wireframes (`.drawio` y PNG) están en `tarea4_restaurantesigloxxi/wireframes/` y no se versionan.

## Estructura

```
index.html                    Portal ENE 2026
assets/                       Estilos e ilustraciones del portal
tarea1_minimarket/            Tarea 1
tarea2_bikeorange/            Tarea 2: prototipo Bike Orange (css, js, data, assets, tests)
tarea3_holdingtriplea/        Tarea 3: prototipo Holding Triple A (css, js, assets, tests)
tarea4_restaurantesigloxxi/   Tarea 4: prototipo Restaurante Siglo XXI (css, js, assets, tests)
```

Los enunciados, informes, fichas técnicas y diagramas de trabajo no se versionan (ver `.gitignore`).
