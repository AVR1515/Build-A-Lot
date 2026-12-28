# ROADMAP — Build a Town

> **Estado: v1.0 cerrada.** Resumen actual en [README.md](README.md) y [docs/](docs/). Este archivo es el historial de decisiones; el nombre «Plotwise» era un título de trabajo.

Juego web de estrategia/gestión de bienes raíces en tiempo real, inspirado en las **mecánicas** del género popularizado por Build-a-lot. Es un juego **original**: nombre, arte, personajes, niveles, textos y música propios. Las mecánicas (comprar solares, construir, mejorar, vender/alquilar, gestionar recursos y metas por nivel) no están protegidas; el arte, nombres y audio sí, por eso se crean desde cero.

Stack propuesto: HTML5 Canvas (o PixiJS) + JavaScript/TypeScript + Vite. Sin backend al inicio (guardado en localStorage/IndexedDB). Audio con Web Audio. Desplegable como sitio estático.

---

## Estado actual (actualizado)

| Fase | Estado | Notas |
|---|---|---|
| 1 Diseño y fundamentos | ✅ | Vite + TypeScript + Canvas, GitHub Pages por Actions |
| 2 Motor y datos | ✅ | Bucle, lotes, niveles generados por datos |
| 3 Economía y recursos | ✅ | Dinero, materiales, trabajadores, impuestos, rentas por monedas |
| 4 Casas y construcción | ✅ | 6 tipos de casa, 4 mejoras (la 4.ª con permiso), vender, obras con andamios |
| 5 Edificios funcionales | ✅ | Taller, aserradero, banco |
| 6 Trabajadores e IA | 🟡 | Obreros que caminan del camino a la obra, trabajan y regresan; sin pathfinding general |
| 7 Niveles y progresión | ✅ | 35 niveles, 7 barrios, estrellas por tiempo, Modo Casual, tutorial |
| 8 Eventos y sistemas | ✅ | Reparaciones, inspecciones, auge inmobiliario, 12 logros |
| 9 Interfaz | ✅ | Menús, pestañas, pausa, atajos de teclado, táctil, metas plegables en móvil |
| 10 Arte | 🟡 | Procedural y en mejora continua; ciclo día/noche, temas por barrio, partículas |
| 11 Audio | 🟡 | Música y efectos sintetizados; análisis automático (sin silencios ni saturación); **falta escucharlos** |
| 12 Guardado | ✅ | Autoguardado, progreso, exportar/importar |
| 13 Calidad y balance | 🟡 | Humo en 4 formatos, audio, rendimiento (~59 fps peor caso), bot rápido y bot "humano" ganan 35/35; falta playtest humano e iPad real |
| 14 Lanzamiento v1.0 | ✅ | Publicado en `main` con GitHub Pages (Actions) |
| 15 Expansión | ✅ | Desafío infinito, Modo Creativo, editor de niveles con códigos, parque y fuente (más barrios: futuro) |

> **Nota:** las listas con casillas de las Fases 1–15 más abajo son el plan *original* y no se actualizaron una a una; el estado real está en la tabla de arriba y en las secciones de hallazgos y auditoría del final.

## 0. Resumen de investigación

**Fuentes consultadas:** solo resultados de búsqueda (Wikipedia, GiantBomb, Gamezebo, Casual Game Guides, wiki de fandom). Las páginas completas no se pudieron abrir (la red de esta sesión las bloquea), así que lo de abajo sale de extractos y es **parcial**. Los números exactos hay que verificarlos o rebalancearlos jugando.

**Mecánicas confirmadas por las fuentes:**
- Se compran solares vacíos, se construyen casas, se mejoran (hasta 4 mejoras; la cuarta requiere permiso) y se **venden** (flip) o se **alquilan** (renta).
- Recursos: **dinero, materiales y trabajadores**. Impuestos a la propiedad y reparaciones consumen dinero/materiales.
- Edificios funcionales: **Taller** (acelera construcción, mejora y reparación; permite inspecciones; ~900 materiales y 3 trabajadores), **Aserradero** (materiales ~50% más baratos; permite comprar permisos de mejora). Otros (banco, etc.) con metas del tipo "tener 1 banco", "banco que dona a caridad".
- Casas con calificación de estrellas; vender a 2★ suele ser más rentable que a 3★. La renta es proporcional a lo invertido.
- Modo **Carrera** (35 niveles en 8 barrios de 3–5 niveles cada uno) y modo **Casual** (cada pueblo por separado).
- Cada nivel tiene **objetivos** (ej.: ingreso por renta de $X, poseer N edificios de cierto tipo) y un tiempo/estrellas de eficiencia.

**Por confirmar/diseñar nosotros:** tabla exacta de edificios, costos, tiempos, lista de metas por nivel, bonos, logros. Se definirán como datos propios en JSON (ver Fase 2).

---

## Fase 1 — Diseño y fundamentos (GDD)
- [ ] Documento de diseño: bucle central, economía, condiciones de victoria/derrota, progresión.
- [ ] Nombre definitivo, identidad visual, paleta, tono (todo original).
- [ ] Decisiones técnicas: Canvas vs PixiJS, TypeScript, estructura de carpetas, resolución, soporte móvil/táctil.
- [ ] Vista del juego: mapa isométrico o top-down en cuadrícula; cámara fija vs scroll.
- [ ] Repo, Vite, linting, formato, CI y despliegue estático.

## Fase 2 — Motor y modelo de datos
- [ ] Bucle de juego con reloj fijo, pausa y velocidades (x1/x2).
- [ ] Mapa en cuadrícula: solares, caminos, obstáculos (árboles, rocas).
- [ ] Modelo de entidades: Solar, Edificio, Trabajador, Orden de trabajo.
- [ ] Datos en JSON: edificios, casas, mejoras, niveles, barrios, logros (editable sin tocar código).
- [ ] Sistema de eventos y estado serializable (base para guardado).

## Fase 3 — Economía y recursos
- [ ] Dinero, materiales, trabajadores disponibles/ocupados.
- [ ] Costos de compra de solares, construcción, mejora, reparación.
- [ ] Impuestos periódicos y desgaste/deterioro de edificios.
- [ ] Renta periódica por casa; precio de venta según estrellas y valor invertido.
- [ ] Hoja de balance para tunear números.

## Fase 4 — Casas y construcción
- [ ] Varios tipos de casa (≥6) con costo, tiempo, renta base y tamaño distintos.
- [ ] Cola de construcción: asignar trabajador, desplazamiento, progreso visible.
- [ ] Mejoras en 4 pasos (la 4.ª con permiso), con cambio visual por paso.
- [ ] Sistema de estrellas/calidad; vender vs alquilar; demolición.
- [ ] Reparaciones y mantenimiento.

## Fase 5 — Edificios funcionales
- [ ] Taller (velocidad de obra, inspecciones), Aserradero (abarata materiales, permisos).
- [ ] Banco, tienda de materiales, oficina de permisos, centro de formación (más trabajadores).
- [ ] Edificios comunitarios y de caridad (bonos y metas).
- [ ] Edificios decorativos/parques que suben el valor del vecindario.
- [ ] Reglas de requisitos y sinergias entre edificios.

## Fase 6 — Trabajadores e IA
- [ ] Pathfinding (A*) por calles/solares.
- [ ] Asignación automática de tareas y prioridades.
- [ ] Animaciones de trabajo, descanso, estados (ocupado/libre).
- [ ] Contratación y límites de cuadrilla.

## Fase 7 — Niveles, objetivos y progresión
- [ ] Sistema de objetivos configurables (renta, nº de edificios, dinero, tiempo, etc.).
- [ ] Objetivos principales y opcionales; estrellas por eficiencia/tiempo.
- [ ] Modo Carrera: 8 barrios, ~35 niveles originales con dificultad creciente.
- [ ] Modo Casual: cada pueblo suelto, sin presión de progresión.
- [ ] Pantallas de nivel completado/fallido, reintento, mapa de campaña.
- [ ] Tutorial guiado en los primeros niveles.

## Fase 8 — Eventos y sistemas adicionales
- [ ] Eventos aleatorios (clima, inspecciones, bonos de mercado, crisis).
- [ ] Inspecciones y multas.
- [ ] Bonificaciones y power-ups temporales.
- [ ] Logros y estadísticas globales.

## Fase 9 — Interfaz y experiencia
- [ ] HUD: dinero, materiales, trabajadores, objetivos, reloj.
- [ ] Menús: principal, opciones, selección de modo/nivel, pausa, ayuda.
- [ ] Panel contextual por solar/edificio con acciones y tooltips.
- [ ] Atajos de teclado, soporte táctil, diseño responsive.
- [ ] Localización (ES/EN) desde el inicio.

## Fase 10 — Arte y animación (original)
- [ ] Guía de estilo y hoja de sprites propia (casas, edificios, terreno, personajes, UI).
- [ ] Variantes visuales por mejora y por barrio/temática.
- [ ] Efectos: construcción, humo, monedas, clima, día/noche opcional.
- [ ] Iconografía y animaciones de UI.
- [ ] *Necesito de ti:* preferencia de estilo (cartoon, pixel art, low‑poly) y si quieres generar arte con IA o aportar el tuyo.

## Fase 11 — Audio (original)
- [ ] Música de menú y por barrio; efectos de UI, obra, venta, objetivo cumplido.
- [ ] Mezcla, volúmenes, silencio, carga diferida.

## Fase 12 — Guardado y persistencia
- [ ] Autoguardado, múltiples perfiles/ranuras, progreso de campaña.
- [ ] Versionado de saves y migraciones.
- [ ] Exportar/importar partida.

## Fase 13 — Calidad y balance
- [ ] Pruebas unitarias de economía y reglas; pruebas E2E con Playwright.
- [ ] Playtests de los 35 niveles; ajuste de dificultad y números.
- [ ] Rendimiento (60 fps, móviles), accesibilidad (contraste, daltonismo, teclado).
- [ ] Corrección de bugs, casos límite, guardado corrupto.

## Fase 14 — Lanzamiento v1.0 (juego 100% jugable)
- [ ] Todos los modos, niveles, tutorial, logros y audio completos.
- [ ] Despliegue (GitHub Pages/Cloudflare Pages), dominio, analítica opcional.
- [ ] Página de presentación y créditos.

## Fase 15 — Expansión (tu versión propia)
- [ ] Nuevos barrios/ciudades, edificios y temáticas.
- [ ] Editor de niveles y mapas.
- [ ] Modo desafío/infinito, tablas de clasificación, multijugador opcional.
- [ ] Moddabilidad vía JSON.

---

## Hitos jugables
| Hito | Contenido | Resultado |
|---|---|---|
| M1 | Fases 1–3 | Mapa, recursos y una casa construible |
| M2 | Fases 4–6 | Bucle completo construir→mejorar→vender/alquilar con trabajadores |
| M3 | Fase 7 + 9 | Primeros 10 niveles con menús y objetivos |
| M4 | Fases 8, 10–12 | Campaña completa con arte, audio y guardado |
| M5 | Fases 13–14 | v1.0 pulida y publicada |

## Qué necesito de ti
1. Estilo visual preferido y si aportas arte/sonido o los generamos.
2. Si tienes capturas o videos del original, úsalos solo como **referencia de mecánicas**; mis fuentes no pudieron abrirse por completo y me ayudarían a afinar la tabla de edificios y metas.
3. Plataforma objetivo: ¿escritorio, móvil o ambos?
4. Idioma principal (ES/EN) y nombre final del juego.


## Contraste con las reglas del juego original (búsqueda web)
- ✅ Planos, materiales, trabajadores, 4 mejoras (la 4.ª con permiso), alquiler periódico (cada 15 s), reparaciones, venta.
- ✅ Aserradero: materiales a mitad de precio y permiso más barato. Taller: obras más rápidas, trabajadores y reparaciones más baratos, **inspección** de casas (nuevo). Banco: bonus de renta.
- ✅ Modo Carrera (metas) y Modo Casual; solares ahora siguen la curva de la carretera.
- ⬜ Diferencias conocidas: precios/recursos exactos del original no se copian (balance propio).

### Hallazgos de la wiki (leída con acceso aprobado)
- ✅ Cuadrillas: las casas grandes ocupan varios trabajadores a la vez (escala propia: rancho 1, colonial 2, tudor 2, mansión 3, castillo 4).
- ✅ Banco: paga interés sobre el dinero (2 % por ciclo, con tope) en vez de subir rentas.
- ✅ Atractivo (appeal): pintar/ajardinar (+5 c/u), parque/fuente/pista (+10) y edificios culturales (+5) a los vecinos suben renta y valor; el taller resta 5. Cara sonriente/triste sobre cada casa y meta de atractivo.
- ✅ Edificios culturales (correos, biblioteca, museo, cine, pista de hielo) como metas de nivel. ✅ Puerto deportivo (con veleros) y tienda de surf (costa).
- ✅ Demoler edificios (con confirmación), permiso de 4.ª estrella que exige Aserradero (meta explícita en niveles de 4★), entrenamiento de eficiencia del Taller (obras −20 %).

### Hallazgos del video del tutorial
- ✅ Mensaje del alcalde al empezar cada nivel (retrato, globo y metas), globos del tutorial con el alcalde y botón «Saltar tutorial».
- ✅ Capataz que avisa cuando no hay trabajadores libres suficientes.
- ✅ Medidor «Cobrando renta…» (renta actual / potencial) y entrega de materiales con barra de progreso (más rápida con Aserradero).
- ✅ Venta con cartel «SE VENDE» que tarda 7 s en concretarse (sin renta mientras tanto).
- ✅ Flechas amarillas del tutorial (solares, botones, monedas). ✅ Panel de construcción con selector de edificios y estadísticas (renta, materiales, trabajadores, valor, tiempo).

## Cierre de los detalles del video (tutorial)
- ✅ Tutorial de 3 niveles (Valle Verde 1–3) con mensaje del alcalde propio en cada uno, globos numerados y flechas amarillas: comprar → construir → cobrar → pestaña Dinero y Metas → mejorar (nivel 1); construir 2 casas → Trabajadores → cobrar (nivel 2); pestaña Materiales → pedir → vender con cartel (nivel 3, con meta «Vender 1 casa»).
- ✅ Botón «SALTAR TUTORIAL» arriba a la izquierda, retrato redondo del alcalde con su nombre, retrato del capataz abajo a la derecha.
- ✅ Panel inferior con color por pestaña (verde dinero, dorado trabajadores, rojo materiales, azul planos/solar), miniatura con arte propio, siluetas de fondo, medidor «Cobrando renta» y «Metas del barrio» en dos columnas, barra grande «Entregando materiales» y «Construyendo…» con martillo.
- ✅ Barra flotante «CONSTRUYENDO» con martillo animado sobre la obra, franja «Metas:» arriba, flecha amarilla hacia las pestañas.
- ✅ Mensaje del alcalde con tres miniaturas y botón CONTINUAR.
- ⬜ No replicado (por decisión de originalidad/falta de material): ventana «Tutorial Panel» con video incrustado y las cifras exactas del original.


## Auditoría general (revisión completa)
Comparación con la wiki del juego original y pruebas automáticas con clics reales.
- ✅ Banco: se puede **donar** (sin interés, pero sin impuestos) y varios bancos reparten el dinero (rendimiento decreciente), como en el original.
- ✅ **Megatienda** (equivalente propio del CostMart): se desbloquea con 3★ en los 35 niveles de la campaña, no existe en Casual, hay que comprar su plano en cada nivel; reparte dinero y materiales gratis en cada ciclo.
- ✅ Tipos de meta del original: comprar solares, construir N casas, reparar N casas, comprar un plano, efectivo, vender N casas. Tutorial (niveles 1–3) con las metas simples del original; el plano nuevo de cada barrio (Colonial, Tudor, Mansión, Castillo) hay que comprarlo y el nivel da dinero extra para ello.
- ✅ Regalo especial del alcalde al terminar cada barrio (se guarda y se ve en Logros).
- ✅ Corregido: el guardado solo se escribía cada 5 s; ahora también al pausar, salir al menú, cambiar de app o cerrar la página (importante en iPad).
- ✅ Corregido: la regla «4★ exige Aserradero» no se aplicaba si la meta de estrellas no era la primera; el texto de la Megatienda mostraba el del banco.
- ✅ Pruebas: `tests/smoke.cjs` (4 formatos), `tests/features.cjs` (reglas nuevas), `tests/audit.cjs` (clics reales: jugar, guardar/continuar, exportar/importar, editor, diseño sin desbordes), `tests/audio.cjs`, `tests/bot.cjs` (35/35 con bot rápido y con bot de ritmo humano).
- ℹ️ Existen en la secuela (no en el original) el Centro de Negocios, Centro de Jardinería, Reciclaje y Refinería; el atractivo (appeal) también es de la secuela. Los incluyo solo en parte (atractivo sí; los edificios no).
- ✅ Móvil horizontal: el panel inferior arranca plegado (mapa de 194 a 309 px de alto); se abre al tocar una pestaña o un solar y se pliega al tocar de nuevo la pestaña activa.
- ✅ Al seleccionar un solar el mapa se desplaza solo para que el panel inferior no lo tape (importante en móvil horizontal).
- ⬜ Sigue sin poder verificarse por mí: sonido a oído, iPad real, juego por una persona, despliegue en Pages.

## Re-base a las reglas del juego original (revisión total)
Contraste con la wiki del juego original; se reescribió la economía y los niveles:
- **6 clases de casa** (como el original): Rancho (1 obrero, 75 mat., renta 750, valor 50.000), Colonial (2/150/1.500/75.000), Tudor (3/300/3.000/150.000), **Finca** neoclásica nueva (5/600/6.000/300.000), Mansión (7/1.200/12.000/600.000), Castillo (9/2.500/25.000/1.200.000). Se quitó la «Cabaña» inventada. Edificio nuevo: **Bomberos** (9 obreros).
- Construir cuesta **materiales + solar** (25.000; premier 60.000), no dinero. Paquetes de materiales 100/250/500/1000/2500/5000 (10.000…250.000; el Aserradero los abarata a la mitad). Contratar 1/2/3 obreros: 50.000/90.000/120.000 (Taller: mitad); hasta 40 obreros.
- 4 mejoras por casa: renta +20/40/60/80 % de la base (Rancho 750→900→1.200→1.650→2.250), materiales 20/40/60/80 % de la obra; la 4.ª exige permiso (Aserradero) y cuenta para la meta «permisos».
- **Vender** deja el solar propio y paga el valor de la casa. **Casas en venta** ya construidas (comprar = meta del nivel 2). **Solares premier** (+25 % renta y valor; museo, pista, cine, puerto y surf sólo ahí).
- El «atractivo» (de la secuela) sólo existe en Modo Creativo.
- **35 niveles en 8 barrios** (3+3+4+5×5) con las metas del recorrido del original: planos, demoler, inspeccionar, trabajadores totales, banco donando, permisos, casas por estrellas y tipo, edificios en solar premier, sin solares vacíos, renta y efectivo. Los niveles 32–35 son extrapolados.
- Bot de balance reescrito: 35/35 a ritmo 1, 6 y 12 s; plazos fijados a ≈3,4× el tiempo del bot.
- Partidas guardadas antiguas se descartan (claves v5 / progreso v2).

## PWA
- Manifiesto (standalone, iconos PNG 192/512 + maskable, apple-touch-icon 180), metaetiquetas de iOS (barra de estado translúcida, título).
- Service worker v2: precarga de la página y de los archivos con hash, caché primero para `/assets/`, red primero para la página, sin conexión funciona (probado).
- Botón «Instalar la app» (Chrome/Android: aviso nativo; iPad/iPhone: instrucción de Safari), pantalla siempre activa durante la partida (Wake Lock), audio en pausa al salir de la app y guardado al ocultarse.
- Diagnóstico: si el script falla al iniciar, se muestra el error en pantalla.

## Interfaz de juego (v2) y nuevo nombre
- Nombre: **Build a Town**.
- Menú tipo pantalla de título (emblema, logo, botón JUGAR/CONTINUAR grande, mosaicos de modo con iconos, medallas de progreso), selección de niveles con insignias redondas por barrio, HUD con fichas (reloj, dinero siempre visible, renta, metas), barra inferior con iconos, ventanas con marco y cinta, botones 3D, animaciones (desactivables con «reducir movimiento» o la opción de animaciones).
- Corregido: la burbuja del tutorial y «Saltar tutorial» aparecían detrás del menú.
