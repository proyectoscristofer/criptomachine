import type { CryptoNewsArticle } from '../types/news';
import { ALLIANCE_STORAGE_IMAGES } from './newsStorageImages';

export const MCM_ALLIANCE_SLUG = 'cripto-machine-partners-alliance-2024';
const MCM_ALLIANCE_LEGACY_SLUGS = ['alianza-socios-cripto-machine-lanzamiento-2024'] as const;

/** Imágenes en Firebase Storage (WebP); fallback local si no hay bucket. */
const IMG = {
  operacion: ALLIANCE_STORAGE_IMAGES.operacion,
  escala: ALLIANCE_STORAGE_IMAGES.escala,
} as const;

type AllianceLang = 'ru' | 'es' | 'en';

type AllianceCopy = Omit<CryptoNewsArticle, 'id' | 'slug' | 'publishedAt' | 'editorial'>;

const ALLIANCE: Record<AllianceLang, AllianceCopy> = {
  es: {
    title:
      'El ruido de los ventiladores: así se ve la granja real detrás de Cripto Machine',
    excerpt:
      'Dos fotos del proyecto muestran la otra cara del simulador: técnicos con chaleco MCM entre racks de ASIC y un pasillo industrial que no cabe en la pantalla del móvil. La alianza BitRiver · 2Miners · UltraMining nació en 2020; el juego público llegó en noviembre de 2024.',
    body: `Cuatro años separan la firma del acuerdo y el estreno del cliente web. Entre medias, **Cripto Machine** pasó de ser una idea compartida por **BitRiver**, **2Miners** y **UltraMining** a un simulador donde millones de clics de "encender ASIC" tienen un eco muy tangible: **granjas físicas** que no se apagan al cerrar el navegador.

## Imagen 1 — El turno de mantenimiento

![Técnico con uniforme MCM revisando racks de ASIC en una granja asociada al proyecto](${IMG.operacion})

**Qué muestra esta foto:** un operador con chaleco **MCM** ajustando equipos en una sala de minería real. Filas de ASIC, cables de alimentación amarillos, ventiladores a toda velocidad. No es render ni captura del juego: es el tipo de visita que convierte un simulador en algo más que una barra de progreso.

**Por qué importa:** en la app, reparar una máquina es un botón. Aquí es destornillar, revisar temperatura y volver a conectar potencia. Esa fricción es la que los tres socios quisieron reflejar cuando cerraron la alianza en **2020**: el jugador administra una granja digital; la economía agregada se apoya en operadores y hardware que ya existen en el mundo físico.

## La alianza que armó el tablero en 2020

**BitRiver** aportó hosting y energía. **2Miners** enchufó la producción al pool. **UltraMining** reforzó la capa operativa. No fue un cartel publicitario: fue repartir quién mueve megavatios, quién consolida bloques y quién mantiene el día a día de las máquinas.

El objetivo era ambicioso para la época: acercar la minería a quien no puede montar un contenedor en su garaje, sin mentirle con recompensas aleatorias.

## Imagen 2 — La escala que no entra en el móvil

![Pasillo de una granja industrial con cientos de unidades de minería iluminadas en verde](${IMG.escala})

**Qué muestra esta foto:** un corredor largo de una instalación industrial. Estantes metálicos cargados de hardware, luz verde, conductos de ventilación en el techo y un mar de cables. Es la vista que tienes cuando dejas de mirar un solo ASIC y entiendes **cuánta potencia** hay detrás de una tesorería compartida.

**Por qué importa:** el jugador ve iconos y números; la foto enseña **volumen**. Cada unidad consume, calienta y compite por espacio en rack. Esa densidad explica por qué el simulador habla de energía, desgaste y ciclos de reparación: no es decoración, es la gramática de una granja real comprimida en una interfaz.

## Noviembre de 2024: de sala de máquinas a pantalla de inicio

Tras el desarrollo conjunto, la versión pública se abrió en **noviembre de 2024**: depósitos en **Bitcoin** y **USDT (BEP-20)**, mercado P2P, retiros y transferencias de máquinas entre jugadores. El salto no fue solo de calendario: fue el momento en el que la infraestructura que ya se veía en fotos como estas se convirtió en producto abierto.

## Qué queda para el jugador

Entrar a **Cripto Machine** sigue siendo jugar. Pero estas imágenes cuentan otra historia: hay técnicos con logo MCM en pasillos que huelen a metal caliente, y hay pasillos enteros de hardware que producen mientras alguien, en otro país, fusiona dos ASIC virtuales antes de dormir.

En un sector GameFi saturado de promesas vacías, la pregunta ya no es si un simulador puede ser divertido, sino **si puede enseñar de dónde viene el hashrate** que alimenta su economía. Estas dos fotos son la respuesta visual que el proyecto puso sobre la mesa.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Redacción Polkan News',
  },
  en: {
    title:
      'The sound of the fans: what Cripto Machine’s real farm actually looks like',
    excerpt:
      'Two project photos reveal the other side of the simulator: MCM-branded technicians between ASIC racks and an industrial aisle that does not fit on a phone screen. The BitRiver · 2Miners · UltraMining alliance began in 2020; the public game shipped in November 2024.',
    body: `Four years sit between the handshake and the public web launch. In between, **Cripto Machine** turned a **2020** pact among **BitRiver**, **2Miners**, and **UltraMining** into a browser simulator where every "power on" tap echoes something louder: **physical farms** that keep running after you close the tab.

## Image 1 — The maintenance shift

![MCM-branded technician servicing ASIC racks in an affiliated mining room](${IMG.operacion})

**What this photo shows:** an operator in an **MCM** jacket working on live hardware. Rows of ASICs, yellow power feeds, fans at full tilt. It is not a game screenshot — it is the kind of floor visit that separates a mining simulator from a progress bar with crypto wallpaper.

**Why it matters:** in-app, repairing a machine is a button. On site, it is heat checks, cabling, and putting power back online. That friction is what the three partners wanted to mirror when they aligned in **2020**: players run a digital farm; aggregated economics lean on people and machines that already exist offline.

## The 2020 alliance that set the board

**BitRiver** brought hosting and power. **2Miners** plugged production into the pool. **UltraMining** reinforced day-to-day operations. The split was practical: who moves megawatts, who consolidates blocks, who keeps racks alive.

The pitch, ambitious for its time: bring mining closer to players who will never park a container in their garage — without faking random rewards.

## Image 2 — Scale that does not fit your phone

![Industrial mining aisle with hundreds of units under green lighting](${IMG.escala})

**What this photo shows:** a long corridor in an industrial facility. Metal shelving packed with hardware, green light, ceiling ventilation ducts, cables everywhere. It is the view you get when you stop staring at one ASIC and grasp **how much hashrate** backs a shared treasury.

**Why it matters:** players see icons and numbers; this image shows **volume**. Each unit draws power, sheds heat, and fights for rack space. That density is why the simulator talks about energy, wear, and repair cycles — not as flavor text, but as the grammar of a real farm squeezed into UI.

## November 2024: from machine room to home screen

The public build opened in **November 2024** with **Bitcoin** and **USDT (BEP-20)** deposits, a P2P market, withdrawals, and nickname-based machine transfers. The calendar change mattered less than the product shift: infrastructure that already looked like these photos became a game anyone could open.

## What players are actually touching

**Cripto Machine** is still a game to play. These photos tell a parallel story: MCM-branded technicians in aisles that smell of warm metal, and entire corridors of hardware producing while someone, somewhere else, merges two virtual ASICs before bed.

In a GameFi market full of hollow promises, the question is no longer whether a simulator can be fun — it is **whether it can show where the hashrate comes from**. These two images are the visual answer the project put on the record.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Polkan News desk',
  },
  ru: {
    title:
      'Шум вентиляторов: как выглядит реальная ферма за Cripto Machine',
    excerpt:
      'Два кадра из проекта показывают обратную сторону симулятора: техник в куртке MCM между стойками ASIC и промышленный коридор, который не поместится на экране телефона. Альянс BitRiver · 2Miners · UltraMining родился в 2020-м; публичный запуск — в ноябре 2024-го.',
    body: `Между подписанием соглашения и открытием веб-клиента — четыре года. За это время **Cripto Machine** из идеи трёх партнёров — **BitRiver**, **2Miners** и **UltraMining** — превратился в симулятор, где каждый клик «включить ASIC» имеет продолжение вне браузера: **физические фермы**, которые не выключаются вместе с вкладкой.

## Кадр 1 — Смена обслуживания

![Техник в форме MCM обслуживает стойки ASIC на майнинговой площадке проекта](${IMG.operacion})

**Что на фото:** оператор в куртке **MCM** работает с живым оборудованием. Ряды ASIC, жёлтые силовые кабели, вентиляторы на полных оборотах. Это не скриншот игры — это тот зал, где симулятор перестаёт быть полоской прогресса.

**Почему это важно:** в приложении ремонт — кнопка. На площадке — проверка температуры, кабели, возврат питания. Именно эту разницу партнёры закладывали в альянс **2020 года**: игрок ведёт цифровую ферму, а агрегированная экономика опирается на людей и машины в реальном мире.

## Альянс 2020 года

**BitRiver** — хостинг и энергия. **2Miners** — подключение к пулу. **UltraMining** — операционный слой. Роли распределили прагматично: кто двигает мегаватты, кто собирает блоки, кто держит стойки в рабочем состоянии.

Задача звучала смело: дать доступ к логике майнинга тем, кто никогда не поставит контейнер во дворе, — без случайных «наград из воздуха».

## Кадр 2 — Масштаб, который не влезает в телефон

![Промышленный коридор фермы с сотнями майнинговых устройств в зелёном свете](${IMG.escala})

**Что на фото:** длинный проход промышленной площадки. Металлические стеллажи, оборудование, зелёная подсветка, вентиляционные каналы, плотная паутина проводов. Это вид, когда перестаёшь смотреть на один ASIC и понимаешь **объём хешрейта** за общей казной.

**Почему это важно:** игрок видит цифры; фото показывает **плотность**. Каждая единица жрёт энергию, греется, занимает место в стойке. Отсюда в симуляторе энергия, износ и ремонт — не декор, а сжатая грамматика настоящей фермы.

## Ноябрь 2024: из машинного зала — на главный экран

В **ноябре 2024** открылся публичный клиент: депозиты в **Bitcoin** и **USDT (BEP-20)**, P2P-маркет, вывод, передача машин по нику. Важен не месяц в календаре, а момент, когда инфраструктура с таких снимков стала продуктом для всех.

## Что остаётся игроку

**Cripto Machine** по-прежнему игра. Но эти кадры рассказывают другое: техники с логотипом MCM в проходах, где пахнет нагретым металлом, и целые коридоры железа, которые майнят, пока кто-то в другой стране сливает два виртуальных ASIC перед сном.

На переполненном рынке GameFi вопрос уже не в том, может ли симулятор быть увлекательным, а **покажет ли он, откуда берётся хешрейт**. Эти два фото — визуальный ответ, который проект вынес на стол.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Редакция Polkan News',
  },
};

function resolveAllianceLang(language: string): AllianceLang {
  if (language.startsWith('ru')) return 'ru';
  if (language.startsWith('es')) return 'es';
  return 'en';
}

export function getMcmAllianceArticle(language: string): CryptoNewsArticle {
  const copy = ALLIANCE[resolveAllianceLang(language)];
  return {
    id: 'mcm-alliance-editorial-2024',
    slug: MCM_ALLIANCE_SLUG,
    publishedAt: '2025-06-04T09:00:00.000Z',
    editorial: true,
    ...copy,
  };
}

export function isMcmAllianceSlug(slug: string): boolean {
  return slug === MCM_ALLIANCE_SLUG || MCM_ALLIANCE_LEGACY_SLUGS.includes(slug as (typeof MCM_ALLIANCE_LEGACY_SLUGS)[number]);
}
