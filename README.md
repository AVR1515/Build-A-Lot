# Build a Town

Juego web de estrategia y gestión inmobiliaria en tiempo real. Compra solares, construye y mejora casas, cobra rentas, repara problemas y cumple las metas de cada nivel antes de que acabe el reloj. Todo el arte, el sonido y los niveles son **originales** (dibujados y sintetizados por código); el juego toma como base las mecánicas del género de gestión/construcción.

- 35 niveles en 7 barrios (campaña), Modo Casual, Desafío infinito, Modo Creativo y editor de niveles
- 11 tipos de construcción: cabaña, rancho, colonial, tudor, mansión, castillo, taller, aserradero, banco, parque y fuente
- Reparaciones, inspecciones, auge inmobiliario, logros y guardado automático
- Solo en español, sin modo online; funciona en escritorio, móvil y tablet (táctil)
- Instalable como app y jugable sin conexión (PWA)

## Desarrollo

```bash
npm install
npm run dev        # servidor local
npm run build      # compila a dist/
npm run preview    # sirve dist/ en localhost:4173
```

### Pruebas
Requieren Playwright con Chromium instalado y el juego servido con `npm run preview`.
```bash
npm run test:smoke   # recorre menús y niveles en iPad / móvil / escritorio
npm run test:bot     # un bot juega los 35 niveles para comprobar que son ganables (PERIODO=6 simula a una persona lenta)
NODE_PATH=$(npm root -g) node tests/audio.cjs   # analiza música y efectos sin altavoces
```

## Publicar en GitHub Pages
1. Sube el repositorio a GitHub con el código en la rama `main`.
2. En **Settings → Pages**, elige **Source: GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que compila y publica `dist/`.

El proyecto usa rutas relativas (`base: './'`), así que funciona en `https://usuario.github.io/repositorio/`.

## Estructura
- `src/art.ts` — arte procedural: casas, edificios, terreno, personajes
- `src/levels.ts` — barrios y generación de los 35 niveles
- `src/audio.ts` — efectos y música sintetizados con Web Audio
- `src/main.ts` — reglas, interfaz, menús, progreso y logros
- `public/` — manifest, icono y service worker

## Novedades inspiradas en la serie Build-a-lot
- Ofertas de compra −20 % (probabilidad según el mercado), casas en ruinas a mitad de precio, cartas del correo con cheques, récords por nivel, cinta dorada por terminar rápido, colección de regalos de los alcaldes y coches en las calles.
- Nuevos edificios: Tienda (ganancias compartidas, pide empleados), Inmobiliaria (tasar y presentar casas), Policía, Hospital y Centro de negocios; emergencias (incendios, ruidos, urgencias), trabajadores enfermos, lluvia y nieve, lotes de bosque (talar/reforestar), atractivo del barrio desde el nivel 7 y Campaña Experta, oferta doble (Inmobiliaria) y eventos de hambruna y sequía.
- Mantenimiento de parques (Centro de jardinería), Taller de reciclaje, Fábrica con zonas industriales, Monumento y Central solar con energía (desde el nivel 27).
