# ENE 2026 · Taller de Diseño de Sistemas (ISI601)

Portal de prototipos de la Evaluación Nacional de Especialidad. Ingeniería en Informática.

| Caso | Estado | Ruta |
| --- | --- | --- |
| Tarea 1 · Minimarket La Esquina | Sin prototipo en el repositorio | `tarea1_minimarket/` |
| Tarea 2 · Bike Orange | Prototipo funcional (etapas 1, 2 y 3) | `tarea2_bikeorange/` |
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
- Chart.js 4.4.1.
- Google Fonts: Manrope, Inter e Instrument Serif.

Si la cartografía no carga, el recorrido sigue funcionando con el listado de paradas y los controles de simulación.

Despliegue: la carpeta raíz puede publicarse tal cual en un hosting estático como Cloudflare Pages, sin comando de build. No se ha realizado ningún despliegue.

## Pruebas automatizadas

Las pruebas cubren la lógica de negocio con Node.js 18 o superior:

- Ponderación de recomendaciones.
- Simulación del recorrido.
- Recompensas y retención de 24 horas del invitado.
- Autenticación demostrativa.
- Valoraciones.
- Validación de publicación.
- Contraste de la identidad comercial.

```powershell
node --test "tarea2_bikeorange/tests/*.test.mjs"
```

## Credenciales demostrativas

Son credenciales ficticias, válidas solo para evaluar el prototipo.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Explorador | `explorador@demo.cl` | `BikeDemo2026` |
| Operador Bike Orange | `admin@bikeorange.demo` | `OperadorDemo2026` |
| Operador Verde Ruta | `admin@verderuta.demo` | `OperadorDemo2026` |

El acceso de operadores está en `#/admin` y en el enlace «Acceso para operadores» del pie de página.

## Bike Orange: decisiones técnicas

- **Persistencia:** `localStorage`, con colecciones `bo_*` según el documento técnico. Si el almacenamiento no está disponible, se usa memoria y se informa.
  - En Configuración del operador, «Restablecer datos demostrativos» recupera el estado inicial.
- **Autenticación y separación de operadores:** son demostrativas, no seguridad productiva.
  - Las contraseñas se guardan como hash SHA‑256 con sal en el navegador.
  - El aislamiento entre operadores es lógico.
  - Una implementación real requiere autenticación en servidor y políticas de acceso por fila.
- **Simulación:**
  - La posición, la velocidad y el desplazamiento son simulados.
  - No se usa la API de geolocalización.
  - Las distancias se calculan sobre trazados referenciales no verificados en terreno.
- **Audioguía:** usa la Web Speech API del navegador. El motor de voz está encapsulado y puede reemplazarse por audios pregrabados.
- **Fuera de alcance de esta versión:** la expiración por inactividad de 2 horas (RN‑10), indicada como mejora futura.
- **Operadores ficticios:** Bike Orange y Verde Ruta comparten el mismo código.
  - Tres experiencias completas de Bike Orange y una de Verde Ruta.
  - Las demás experiencias se muestran como vista previa.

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
