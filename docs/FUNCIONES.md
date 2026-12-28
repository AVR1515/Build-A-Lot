# Funciones implementadas

## Reglas base
- Compra de solares, obras con obreros, 4 mejoras por casa (la 4.ª exige permiso, comprado con Aserradero), venta, demolición.
- Seis clases de casa con materiales, tiempo, renta y valor propios. Solares *premier* (+25 % renta y valor; únicos para museo, pista, surf, cine y puerto).
- Materiales en paquetes, contratar obreros, planos que se compran y se heredan entre niveles.
- Rentas por ciclo cobradas con monedas, impuestos, banco con intereses y donaciones.
- Averías (eléctrica, tubería, techo) e inspecciones; auge inmobiliario (rentas x2).
- Metas: estrellas, cantidad, sin solares vacíos, atractivo, renta, ventas, compras, obras, reparaciones, dinero, planos, demoliciones, inspecciones, obreros, donaciones, permisos y premier.

## Inspirado en toda la saga
| Función | Desde | Detalle |
|---|---|---|
| Ofertas −20 % | nivel 3 | Probabilidad según solares en venta; si se rechaza, espera 25 s |
| Casas en ruinas | nivel 9 | 50 % del precio, sin renta hasta reparar, restan atractivo |
| Atractivo del barrio | nivel 7 | Pintar, ajardinar, parques, cultura suben; industria, averías y ruinas bajan |
| Cartas del correo | con Correos | Cheques aleatorios |
| Tienda | nivel 14 | +$400 por casa y ciclo; pide empleados (cubrir cuesta 1 obrero) |
| Centro de negocios | nivel 23 | Evita que las tiendas pidan empleados |
| Inmobiliaria | nivel 15 | Tasar (+6 % valor), presentar (venta rápida +5 %), oferta doble (solar con Rancho hecho) |
| Policía / Hospital / Bomberos | 18 / 22 / 21 | Evitan multas por ruido, obreros enfermos e incendios |
| Clima | – | Lluvia o nieve: obras 25 % más lentas (no en desierto) |
| Obrero enfermo | – | Un obrero descansa 40–45 s |
| Hambruna | nivel 7 | 50 s: rentas −30 %, contratar x2 |
| Sequía | nivel 7 | 60 s: jardines, parques, fuentes y bosques no dan atractivo |
| Bosques | nivel 13 | Talar (+40 mat, +$4.000) o reforestar (+3 atractivo) |
| Centro de jardinería | nivel 16 | Mantiene limpios los parques (si no, se ensucian y hay que limpiar por $500) |
| Taller de reciclaje | nivel 19 | +30 materiales por ciclo |
| Fábrica y zonas industriales | nivel 20 | +$3.000 por ciclo; −8 atractivo (−2 en zona industrial) |
| Monumento | nivel 28 | +15 atractivo a vecinos |
| Energía / Central solar | nivel 27 | Cada central abastece 8 casas (10 gratis); con apagón rentas −10 % |
| Campaña Experta | – | Metas de dinero +25 %, tiempo −25 %, estrellas propias |
| Récords, cinta dorada, regalos de alcaldes, coches | – | Coleccionables y rejugabilidad |

(Los niveles de desbloqueo son los de la tabla `BP_FROM` en `src/levels.ts`; el nivel en que se ofrece el plano es el siguiente al indicado en el código.)
