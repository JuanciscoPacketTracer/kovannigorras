# Kovanni Gorras — Sitio web y personalizador 3D

Sitio estático (HTML, CSS y JavaScript, sin compilación) para **Kovanni Gorras**, la marca de
gorras personalizables de Guamúchil, Sinaloa. Incluye una página informativa del negocio y un
estudio de personalización 3D que funciona en el navegador.

## Estructura

```
kovannigorras/
├── index.html                  Página principal: marca, proceso, modelos, precios, FAQ, contacto
├── personalizador.html         Estudio 3D (aplicación de una sola pantalla)
├── assets/
│   ├── css/
│   │   ├── fonts.css           Tipografías locales (Inter, Oswald, Bebas Neue, Playfair, Great Vibes)
│   │   ├── style.css           Sistema de diseño del sitio informativo
│   │   └── studio.css          Estilos del personalizador
│   ├── fonts/                  Archivos .woff2
│   ├── img/                    Logotipo, imágenes de producto y portada social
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
| Silueta | Snapback, Dad Hat, Trucker, Runner 5 paneles y Vintage (5 modelos) |
| Tejido | Gabardina, sarga, lona, pana, mezclilla y malla técnica |
| Color | 6 zonas (corona, frente, visera, bajo visera, botón/ojales, broche) × 54 tonos + color libre |
| Diseño | Bordado 3D, bordado plano, parche PVC, estampado DTF o sin aplicación; 5 emblemas, logo propio, texto, tipografía, hilo, tamaño y posición |
| Extras | Parche lateral, nombre trasero, bolsa, caja regalo, talla y cantidad |

El precio se recalcula en tiempo real, con descuentos por volumen (10 %, 18 % y 25 %).
Cada diseño se puede guardar en el navegador, compartir por enlace y enviar por WhatsApp.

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
| `diseno` | `?diseno=shot-olive` | Carga un diseño de demostración |
| `tab` | `?tab=color` | Abre una pestaña concreta |
| `resumen` | `?resumen=1` | Muestra el resumen de cotización |
| `captura` | `?captura=shot-navy&vista=angle&fondo=limpio` | Modo fotografía: oculta la interfaz y deja solo la gorra sobre fondo transparente |

El modo `captura` se usó para generar las imágenes del catálogo con Chrome en modo headless
(`--default-background-color=00000000`).

## Notas técnicas

- Three.js r128 está incluido en `assets/vendor`, así que el visor funciona sin internet.
- La gorra es un modelo paramétrico: se construye con geometría de Three.js y el bordado se
  dibuja en un canvas 2D que se proyecta sobre la corona.
- El sitio no usa frameworks ni proceso de compilación.
- El formulario de contacto no guarda datos: redacta un mensaje y abre WhatsApp.

## Créditos

Proyecto académico de **E-Marketing** — Universidad Autónoma de Occidente, Unidad Regional
Guamúchil. Septiembre–octubre de 2026.

Omar Alexander Campos Gámez · Juan Francisco Hernández Camacho · Sebastian Sánchez Obeso
