# ENE 2026 · Taller de Diseño de Sistemas (ISI601)

Portal de prototipos de la Evaluación Nacional de Especialidad. Ingeniería en Informática.

| Caso | Estado | Ruta |
| --- | --- | --- |
| Tarea 1 · Minimarket La Esquina | Sin prototipo en el repositorio | `tarea1_minimarket/` |
| Tarea 2 · Bike Orange | Prototipo funcional según informe técnico | `tarea2_bikeorange/` |
| Tarea 3 · Holding Triple A | Pendiente de desarrollo | `tarea3_holdingtriplea/` |
| Tarea 4 · Restaurante Siglo XXI | Pendiente de desarrollo | `tarea4_restaurantesigloxxi/` |

## Ejecución local

El proyecto es estático: HTML5, CSS3 y módulos ES, sin compilación ni dependencias instaladas. Los módulos ES requieren un servidor HTTP; no funcionan abriendo el archivo directamente con `file://`.

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Luego abre `http://127.0.0.1:8080/` para el portal o `http://127.0.0.1:8080/tarea2_bikeorange/` para Bike Orange.

Bibliotecas cargadas desde CDN con versión fija (requieren conexión):

- Leaflet 1.9.4 con teselas de OpenStreetMap.
- Lucide 0.469.0.
- Google Fonts: Manrope, Inter e Instrument Serif.

Si la cartografía no carga, el recorrido sigue funcionando con el listado de puntos y los controles de simulación.

Despliegue: la carpeta raíz puede publicarse tal cual en un hosting estático como Cloudflare Pages, sin comando de build. No se ha realizado ningún despliegue.

## Pruebas automatizadas

Las 24 pruebas cubren la lógica de negocio con Node.js 18 o superior, siguiendo los casos PF‑01 a PF‑08 del informe técnico:

- Catálogo de tres experiencias completas y filtros combinables.
- Visitas por proximidad, pausa, distancia sin duplicar y un solo recorrido activo.
- Recompensas sin duplicados dentro de una ejecución, bono de finalización, ocho niveles y cuatro logros.
- Persistencia de registrados y resultados temporales del invitado.
- Registro, inicio de sesión y separación del perfil administrativo.
- Gestión y requisitos de publicación de experiencias.
- Identidad comercial con validación de contraste y preferencias de accesibilidad.

```powershell
node --test "tarea2_bikeorange/tests/*.test.mjs"
```

## Credenciales demostrativas

Son credenciales ficticias, válidas solo para evaluar el prototipo.

| Perfil | Correo | Contraseña |
| --- | --- | --- |
| Explorador | `explorador@demo.cl` | `BikeDemo2026` |
| Administrador | `admin@bikeorange.demo` | `AdminDemo2026` |

La administración está en `#/admin` y en el enlace «Administración» del pie de página.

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
- **Acceso:** registro, inicio de sesión o modo invitado (turista o ciudadano local). Los resultados del invitado se mantienen solo durante la sesión.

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

## Estructura

```
index.html                    Portal ENE 2026
assets/                       Estilos e ilustraciones del portal
tarea1_minimarket/            Tarea 1
tarea2_bikeorange/            Tarea 2: prototipo Bike Orange (css, js, data, assets, tests)
tarea3_holdingtriplea/        Tarea 3 (reservado)
tarea4_restaurantesigloxxi/   Tarea 4 (reservado)
```

Los enunciados, informes, fichas técnicas y diagramas de trabajo no se versionan (ver `.gitignore`).
