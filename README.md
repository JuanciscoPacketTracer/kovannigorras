# Kovanni Gorras — Sitio web y personalizador 3D

Sitio estático (HTML, CSS y JavaScript, sin compilación) para **Kovanni Gorras**, la marca de
gorras personalizables de Guamúchil, Sinaloa. Incluye una página informativa del negocio y un
estudio de personalización 3D que funciona en el navegador.

## Estructura

```
kovannigorras/
├── index.html                  Página principal: marca, proceso, modelos, precios, FAQ, contacto
├── personalizador.html         Estudio 3D (aplicación de una sola pantalla)
├── api/
│   ├── disenos.php             API opcional para guardar diseños en el servidor (sin login)
│   └── data/                   Diseños guardados (protegido con .htaccess)
├── assets/
│   ├── css/
│   │   ├── fonts.css           Tipografías locales (Inter, Oswald, Bebas Neue, Playfair, Great Vibes)
│   │   ├── style.css           Sistema de diseño del sitio informativo
│   │   └── studio.css          Estilos del personalizador
│   ├── fonts/                  Archivos .woff2
│   ├── img/                    Logotipo, imágenes de producto, emblemas y portada social
│   ├── js/
│   │   ├── kovanni-data.js     Catálogo, paleta, precios y datos de contacto  ← editar aquí
│   │   ├── cap-model.js        Motor 3D (Three.js) y bordado dibujado en canvas
│   │   ├── customizer.js       Lógica de la interfaz del personalizador
│   │   └── site.js             Interacciones del sitio (menú, revelados, formulario)
│   └── vendor/
│       ├── three.min.js        Three.js r128 (local, sin CDN)
│       └── OrbitControls.js
└── README.md
```

## Qué se puede personalizar

El personalizador permite combinar:

| Paso | Opciones |
|------|----------|
| Silueta | Snapback, Dad Hat, Trucker, Runner, Vintage, Fitted, Camper, Short Brim, Bucket y Corduroy (10 modelos) |
| Tejido | Gabardina, sarga, lona, pana, mezclilla, malla técnica, mezcla de lana y ripstop (8) |
| Color | 6 zonas (corona, frente, visera, bajo visera, botón/ojales, broche) × 54 tonos + color libre |
| Diseño | Bordado 3D, bordado plano, parche PVC, estampado DTF o sin aplicación; 9 emblemas (incluye sello UAdeO, logo ISOF y sus monogramas), logo propio, texto, tipografía, hilo, tamaño y posición |
| Extras | Parche lateral y nombre trasero (en la gorra); bolsa de tela y caja de regalo en 3D, con los colores, el emblema y el texto de la gorra; talla y cantidad |

El precio se recalcula en tiempo real, con descuentos por volumen (10 %, 18 % y 25 %).
Cada diseño se puede guardar en una lista (con su logo), compartir por enlace y enviar por WhatsApp.

**Modo sorpresa:** el botón del reloj en el escenario genera un diseño aleatorio nuevo cada cierto tiempo (configurable: 15 s, 30 s, 1, 2 o 5 minutos)
(silueta, tejido, técnica, colores, emblema y extras). Se detiene solo en cuanto tocas cualquier
opción, para no borrar lo que estabas armando.

## Cambiar datos del negocio

Casi todo el contenido editable vive en `assets/js/kovanni-data.js`:

- `brand`: WhatsApp, correo, Instagram, horario y ciudad.
- `silhouettes`: modelos, descripciones y precios base.
- `fabrics`, `techniques`, `emblems`, `extras`, `sizes`: opciones y precios adicionales.
- `palette`: familias de color y tonos.
- `combos`: combinaciones rápidas.
- `tiers`: descuentos por cantidad.

Los textos largos del sitio están en `index.html`.

> **Importante:** el número de WhatsApp y el correo son marcadores de posición. Al editar
> `brand` en `kovanni-data.js` se actualizan también los enlaces y el número visible de la
> página de inicio; aun así, revisa que no quede ningún dato de ejemplo antes de publicar.

En `docs/` hay tres capturas de referencia del sitio (inicio, personalizador y móvil).

## Parámetros de URL

El personalizador acepta:

| Parámetro | Ejemplo | Efecto |
|-----------|---------|--------|
| `silueta` | `?silueta=trucker` | Abre con ese modelo |
| `combo` | `?combo=navy` | Aplica una combinación de color |
| `tecnica` | `?tecnica=pvc` | Fija la técnica de aplicación |
| `emblema` | `?emblema=corona` | Fija el emblema frontal |
| `texto` | `?texto=SINALOA` | Escribe el texto bordado |
| `hilo` | `?hilo=%23C9A227` | Color del hilo (hex codificado) |
| `diseno` | `?diseno=shot-olive` | Carga un diseño de demostración |
| `tab` | `?tab=color` | Abre una pestaña concreta |
| `resumen` | `?resumen=1` | Muestra el resumen de cotización |
| `sorpresa` | `?sorpresa=1` o `?sorpresa=30` | Arranca el modo sorpresa; con número fija el intervalo en segundos (15–300) |
| `giro` | `?giro=40` | Enciende el giro automático a esa velocidad en grados por segundo (5–90) |
| `ajustes` | `?ajustes=1` | Abre el panel de ajustes de vista previa |
| `bolsa` | `?bolsa=1` | Enciende la bolsa de tela desde el enlace |
| `caja` | `?caja=1` | Enciende la caja de regalo desde el enlace |
| `captura` | `?captura=shot-navy&vista=angle&fondo=limpio` | Modo fotografía: oculta la interfaz y deja solo la gorra sobre fondo transparente |
| `captura=propio` | `?captura=propio&emblema=firma&tecnica=pvc` | Modo fotografía conservando el diseño indicado por los demás parámetros |

El modo `captura` se usó para generar las imágenes del catálogo con Chrome en modo headless
(`--default-background-color=00000000`).

## Velocidad de giro y modo sorpresa

El botón de engranaje del escenario abre el panel **Vista previa**, donde se ajusta:

- **Giro automático** (interruptor) y su **velocidad**, de 5 a 90 grados por segundo. El giro usa
  delta de tiempo, así que se ve igual de fluido a 60 o a 144 Hz.
- **Diseño sorpresa** (interruptor) y **cada cuánto** cambia: 15 s, 30 s, 1, 2 o 5 minutos. Si se
  cambia el intervalo con el modo activo, el temporizador se reinicia sin cortar el diseño actual.
- El cambio de diseño sorpresa **conserva el giro de la gorra y la cámara** donde el usuario los
  dejó: solo cambian colores, silueta y emblema.

Ambos valores se guardan en el navegador (`kovanni.prefs.v1`) y no forman parte del diseño: no se
incluyen en el enlace compartido ni en los diseños guardados, así que cada visitante puede ajustar
su propia experiencia.

## Extras en 3D (bolsa y caja)

Al activar **Bolsa de tela Kovanni** o **Caja regalo** en la pestaña *Extras*, la escena cambia:

- Aparece una **malla 3D** del empaque junto a la gorra: una bolsa de tela con cordón y cuello
  fruncido, o una caja rígida con tapa, cintas y lazo.
- Los objetos son **más grandes que la gorra** (en ellos se guarda) y se colocan a los costados,
  detrás del plano de la gorra para no taparla.
- La **cámara se aleja sola** con una transición suave para encuadrar el conjunto, y vuelve a la
  distancia normal cuando se apagan ambos extras. La transición respeta el giro manual: se calcula
  sobre la dirección actual de la cámara y se cancela mientras el usuario arrastra.
- Bolsa y caja **copian en vivo** el color base, el color de frente, los detalles y el hilo, además
  del emblema (vectorial o logo propio) y el texto bordado. Cambiar cualquier opción los actualiza
  al instante; apagar un extra elimina solo esa malla y reajusta el encuadre.
- El precio sigue sumando los mismos conceptos de la tabla de extras ($25 bolsa, $35 caja).

## Notas técnicas

- Three.js r128 está incluido en `assets/vendor`, así que el visor funciona sin internet.
- La gorra es un modelo paramétrico: se construye con geometría de Three.js y el bordado se
  dibuja en un canvas 2D que se proyecta sobre la corona.
- El sitio no usa frameworks ni proceso de compilación.
- El formulario de contacto no guarda datos: redacta un mensaje y abre WhatsApp.



## Guardar diseños: local, servidor y sin login

Los diseños se pueden guardar de dos formas, y la web elige sola la mejor disponible:

1. **En el navegador (siempre).** La lista «Mis diseños» vive en `localStorage` e incluye el
   logotipo subido, así que al recargar el diseño vuelve completo. Es la opción que funciona
   sin servidor y también en local.
2. **En el servidor (si hay PHP).** Si `api/disenos.php` responde, cada diseño se copia también
   al servidor y se recupera al abrir la lista, incluso si se borran los datos del navegador.

### ¿Hace falta base de datos?

No para este volumen. La API guarda **un archivo JSON por diseño** dentro de `api/data/` y un
índice por colección. Es suficiente para cientos de diseños, no requiere instalar nada y se
respalda copiando la carpeta. Cuando el proyecto crezca (miles de diseños, búsquedas, cuentas)
se cambia la capa de almacenamiento por SQLite o MySQL sin tocar la interfaz.

### Cómo funciona sin login

- Al entrar, el navegador genera un **token aleatorio** (`kovanni.token` en `localStorage`).
- Ese token hace de llave de la colección: `list` y `delete` solo responden con él.
- El `id` de cada diseño es aleatorio y sirve para verlo/compartirlo, nadie más lo puede listar.
- No se guardan datos personales ni contraseñas. Si el usuario borra el token, pierde la lista
  del servidor (pero conserva los enlaces de los diseños que haya compartido).

### Endpoints

| Acción | Método | Uso |
|--------|--------|-----|
| `ping` | GET | Comprobar que la API responde |
| `save` | POST `{token, name, cfg, logo, thumb}` | Guardar un diseño |
| `list` | GET `?token=...` | Listar los diseños de esa colección |
| `get` | GET `?id=...` | Descargar un diseño completo (también para enlaces compartidos) |
| `delete` | POST `{token, id}` | Borrar un diseño |

Ejemplo de prueba:

```bash
curl "https://tudominio.mx/api/disenos.php?action=ping"
curl -X POST "https://tudominio.mx/api/disenos.php?action=save" \
     -H "Content-Type: application/json" \
     -d '{"token":"t1234567890","name":"Prueba","cfg":{"silhouette":"snapback"}}'
```

### Publicarlo en tu servidor

1. Copia la carpeta completa al directorio público (en AppServ: `C:\AppServ\www\kovannigorras`).
2. Requisitos: Apache o Nginx. PHP 7.4+ **solo** para la API; sin PHP el personalizador sigue
   funcionando y guarda en el navegador.
3. Permisos de escritura para el usuario de Apache en `api/data/`.
4. Abre `https://tudominio/kovannigorras/`.

### Publicado en GitHub Pages

El sitio está en línea en:

**https://juanciscopackettracer.github.io/kovannigorras/**

El flujo [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) se dispara con cada
`push` a `main` (o desde *Actions → Publicar en GitHub Pages → Run workflow*):

1. copia `index.html`, `personalizador.html` y `assets/` a una carpeta `_site`;
2. añade `.nojekyll` para que Pages no procese el sitio con Jekyll;
3. sube el artefacto y lo publica con `actions/deploy-pages`.

Detalles importantes de esta versión publicada:

- **No se publica `api/`**: GitHub Pages solo sirve archivos estáticos y no ejecuta PHP. El
  personalizador detecta el hosting estático y trabaja en modo local (los diseños se guardan en
  el navegador, con su logo). Para tener guardado en servidor hay que publicar la carpeta
  completa en un hosting con PHP, como se explica arriba.
- Rutas **relativas**, así que funciona igual en la raíz del dominio o en un subdirectorio
  (`/kovannigorras/`).
- Para usar un dominio propio: *Settings → Pages → Custom domain* (y el registro CNAME que
  indique GitHub).

### Código QR

Tres versiones del mismo enlace, listas para imprimir o compartir:

| Archivo | Uso |
|---------|-----|
| `assets/img/qr-kovannigorras.svg` | Vectorial, ideal para impresión grande (lonas, carteles) |
| `assets/img/qr-kovannigorras.png` | 1176 px, máximo contraste, para pantalla o volantes |
| `assets/img/qr-kovannigorras-marca.png` | Igual pero con el emblema Kovanni al centro |

Los tres codifican **https://juanciscopackettracer.github.io/kovannigorras/** con corrección de
errores alta (nivel H, 30 %), así que siguen funcionando con el logo al centro o con la
impresión algo gastada. Se generaron con la librería `qrcode` de Python y se verificaron
leyéndolos con un decodificador real (jsQR): los tres devuelven la URL exacta.

Para regenerarlos si cambia el dominio, con Python:

```bash
pip install qrcode pillow
python - <<'PY'
import qrcode
from qrcode.constants import ERROR_CORRECT_H
url = "https://juanciscopackettracer.github.io/kovannigorras/"
qrcode.make(url, error_correction=ERROR_CORRECT_H, box_size=24, border=4).save("qr.png")
PY
```

### Dominio gratuito

- **Subdominio gratuito:** DuckDNS (`tumarca.duckdns.org`), FreeDNS o No-IP apuntan a la IP
  pública de tu servidor. Gratis, pero la URL no es tan corta.
- **Sin abrir puertos (recomendado si tu ISP usa CGNAT):** Cloudflare Tunnel publica el Apache
  local en un hostname HTTPS propio, con el plan gratuito de Cloudflare. No hace falta IP fija
  ni abrir el 80.
- **Dominio propio:** un `.com` cuesta ~200–400 MXN al año; los dominios «gratis» tipo Freenom
  ya no son una opción fiable. Para un proyecto escolar, subdominio gratuito + Cloudflare es lo
  más rápido y estable.

> La API es intencionalmente simple. Para producción conviene añadir HTTPS, límite de tamaño,
> copias de seguridad de `api/data/` y, si crece, pasar a una base de datos.

## Créditos

Proyecto académico de **E-Marketing** — Universidad Autónoma de Occidente, Unidad Regional
Guamúchil. Septiembre–octubre de 2026.

Omar Alexander Campos Gámez · Juan Francisco Hernández Camacho · Sebastian Sánchez Obeso
