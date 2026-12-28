# Build a Town

Juego web de estrategia y gestión inmobiliaria en tiempo real, **en español**, sin modo online. Compra solares, construye y mejora casas, cobra rentas, repara problemas y cumple las metas de cada nivel antes de que acabe el reloj.

Está inspirado en las **mecánicas** de la saga *Build-a-lot*. Todo el arte, la música, los efectos, los nombres y los niveles son **originales** (dibujados y sintetizados por código). No usa recursos del juego de Hipsoft.

**Jugar:** https://avr1515.github.io/Build-A-Lot/ (funciona en escritorio, móvil y tablet; instalable como app y sin conexión).

## Contenido
- **Campaña:** 35 niveles en 8 barrios. **Campaña Experta:** los mismos niveles con más metas y menos tiempo.
- **Modos:** Casual (sin tiempo), Desafío infinito, Creativo y editor de niveles con códigos para compartir. Logros, récords por nivel y cintas doradas.
- **Edificios:** 6 clases de casa (Rancho → Castillo, hasta 4★ con permiso), Taller, Aserradero, Banco, Correos, Biblioteca, Museo, Pista de hielo, Tienda de surf, Cine, Puerto, Parque, Fuente, Tienda, Inmobiliaria, Policía, Hospital, Bomberos, Centro de negocios, Centro de jardinería, Taller de reciclaje, Fábrica, Monumento, Central solar y Megatienda.
- Detalles completos en [docs/FUNCIONES.md](docs/FUNCIONES.md).

## Documentación
| Archivo | Qué contiene |
|---|---|
| [docs/FUNCIONES.md](docs/FUNCIONES.md) | Todas las mecánicas implementadas, nivel por nivel de desbloqueo |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Código, archivos, guardado, PWA y pruebas |
| [docs/REVISION.md](docs/REVISION.md) | Lista de cosas que probar a mano antes de anunciar el juego |
| [docs/FUTURO.md](docs/FUTURO.md) | Ideas y mejoras posibles |
| [ROADMAP.md](ROADMAP.md) | Historial de investigación y decisiones del proyecto |

## Desarrollo
```bash
npm install
npm run dev        # servidor local
npm run build      # comprueba tipos y compila a dist/
npm run preview    # sirve dist/ en localhost:4173
```

### Pruebas
Requieren Playwright con Chromium y el juego servido con `npm run preview`.
```bash
npm run test:smoke     # menús y niveles en iPad, móvil, iPad vertical y escritorio
npm run test:audit     # auditoría de pantallas y reglas
npm run test:features  # pruebas de cada mecánica
npm run test:bot       # un bot juega los 35 niveles (PERIODO=6 simula a una persona lenta)
npm run test:audio     # analiza música y efectos sin altavoces
```

## Publicar (GitHub Pages)
En **Settings → Pages**, *Source: GitHub Actions*. Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que compila y publica `dist/`. Usa rutas relativas (`base: './'`).
Al cambiar el juego, sube la versión de caché en `public/sw.js` (`pueblo-vNN`) para que los dispositivos descarguen lo nuevo.
