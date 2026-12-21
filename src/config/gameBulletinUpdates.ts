import type { CryptoNewsArticle } from '../types/news';
import { resolveBulletinLocale, type BulletinLocale } from './gameBulletinLocale';
import { BULLETIN_IMAGES } from './bulletinImages';

export const BULLETIN_SLUGS = {
  alpha2021: 'mcm-browser-simulator-alpha-2021',
  serverEconomy2021: 'server-validated-economy-2021',
  fusion2022: 'fusion-lab-plus-five-percent-2022',
  generations2023: 'six-machine-generations-2023',
  bank2023: 'mcm-bank-and-energy-system-2023',
  publicLaunch2024: 'public-launch-november-2024',
  marketplace2025: 'p2p-marketplace-machine-transfers-2025',
  metabot2025: 'meta-bot-autonomous-farm-2025',
  disasters2025: 'natural-disasters-operational-risk-2025',
  shards2026: 'game-shards-leaderboard-2026',
  lootRoulettePatch2026: 'patch-loot-roulette-june-2026',
  hudRedesign2026: 'platform-hud-redesign-june-2026',
  referralBoost10_2026: 'referral-profit-boost-10-percent-2026',
  creatorsProgram2026: 'creators-program-2026',
  inventory2026: 'inventory-storage-system-2026',
  securityIncident2026: 'security-incident-restoration-2026',
  economyUpdate2026: 'economy-rebalance-upcoming-2026',
} as const;

const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  'cripto-machine-partners-alliance-2024': BULLETIN_SLUGS.publicLaunch2024,
  'alianza-socios-cripto-machine-lanzamiento-2024': BULLETIN_SLUGS.publicLaunch2024,
  'cripto-machine-browser-mining-gamefi': BULLETIN_SLUGS.alpha2021,
  'cripto-machine-novyj-format-mayninga': BULLETIN_SLUGS.alpha2021,
};

type UpdateCopy = Omit<CryptoNewsArticle, 'id' | 'slug' | 'publishedAt' | 'editorial'>;

export type BulletinSection = 'milestone' | 'patch';

interface BulletinEntry {
  id: string;
  slug: string;
  publishedAt: string;
  tagKey: string;
  section?: BulletinSection;
  imageUrl?: string;
  copy: Record<BulletinLocale, UpdateCopy>;
}

const AUTHOR: Record<BulletinLocale, string> = {
  es: 'Equipo MCM',
  en: 'MCM Team',
  ru: 'Команда MCM',
};

const ENTRIES: BulletinEntry[] = [
  {
    id: 'bulletin-alpha-2021',
    slug: BULLETIN_SLUGS.alpha2021,
    publishedAt: '2021-03-15T10:00:00.000Z',
    tagKey: 'news.tags.launch',
    imageUrl: BULLETIN_IMAGES.alpha2021,
    copy: {
      es: {
        title: 'Arranca la alpha del simulador MCM en el navegador',
        excerpt:
          'Primer boletín oficial: Cripto Machine abre pruebas cerradas como granja ASIC virtual respaldada por BitRiver, 2Miners y UltraMining.',
        body: `Marzo de **2021** marca el primer número de este boletín y la primera alpha jugable de **Cripto Machine**.

## Qué incluye esta alpha

- Granja virtual de ASIC con producción, energía y desgaste.
- Economía **MCM** calculada en servidor, no en el cliente.
- Acceso web sin instalar software de minería local.

## Contexto

La alianza operativa con **BitRiver**, **2Miners** y **UltraMining** (cerrada en 2020) pasa de documento a interfaz: el jugador administra máquinas; la infraestructura real sostiene el modelo agregado.

Este boletín documentará desde aquí cada hito público del proyecto.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'MCM browser simulator alpha goes live',
        excerpt:
          'First official bulletin: Cripto Machine opens closed testing as a virtual ASIC farm backed by BitRiver, 2Miners, and UltraMining.',
        body: `**March 2021** marks the first issue of this bulletin and the first playable alpha of **Cripto Machine**.

## What the alpha includes

- Virtual ASIC farm with production, power draw, and wear.
- **MCM** economy computed on the server, not in the client.
- Web access with no local mining software required.

## Context

The operational alliance with **BitRiver**, **2Miners**, and **UltraMining** (signed in 2020) moves from paper to UI: players run machines; real infrastructure supports the aggregated model.

This bulletin will document every public milestone from here on.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Стартует альфа браузерного симулятора MCM',
        excerpt:
          'Первый официальный бюллетень: Cripto Machine открывает закрытое тестирование виртуальной ASIC-фермы при поддержке BitRiver, 2Miners и UltraMining.',
        body: `**Март 2021** — первый выпуск бюллетеня и первая играбельная альфа **Cripto Machine**.

## Что входит в альфу

- Виртуальная ферма ASIC с производством, энергией и износом.
- Экономика **MCM** считается на сервере, а не в клиенте.
- Доступ через браузер без локального майнингового ПО.

## Контекст

Операционный альянс с **BitRiver**, **2Miners** и **UltraMining** (2020) переходит из документов в интерфейс: игрок управляет машинами; реальная инфраструктура поддерживает агрегированную модель.

Здесь мы будем публиковать каждый публичный этап проекта.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-server-2021',
    slug: BULLETIN_SLUGS.serverEconomy2021,
    publishedAt: '2021-09-22T14:00:00.000Z',
    tagKey: 'news.tags.economy',
    imageUrl: BULLETIN_IMAGES.serverEconomy2021,
    copy: {
      es: {
        title: 'Economía validada en servidor: fin de la confianza ciega',
        excerpt:
          'Todas las transacciones críticas — compra, reparación, energía y reclamo — pasan por Cloud Functions con reglas atómicas.',
        body: `Actualización mayor de **septiembre de 2021**: el motor económico deja de ser una promesa y se convierte en arquitectura.

## Cambios principales

- **Cloud Functions** validan saldo antes de cada operación.
- Compras, reparaciones, pago de energía y reclamo de producción son **transacciones atómicas**.
- El cliente solo envía intenciones; nunca recalcula balance en local.

## Por qué importa

Esta capa es la base de depósitos, retiros y marketplace posteriores. Sin economía server-side no hay MCM como moneda seria dentro del simulador.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Server-validated economy: no more blind trust',
        excerpt:
          'All critical transactions — buy, repair, energy, claim — go through Cloud Functions with atomic rules.',
        body: `Major **September 2021** update: the economic engine becomes architecture, not a promise.

## Key changes

- **Cloud Functions** verify balance before every operation.
- Purchases, repairs, energy payments, and production claims are **atomic transactions**.
- The client sends intents only; it never recalculates balance locally.

## Why it matters

This layer underpins later deposits, withdrawals, and the marketplace. Without server-side economics, MCM cannot work as a serious in-game currency.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Экономика на сервере: конец «слепому» доверию',
        excerpt:
          'Все критические операции — покупка, ремонт, энергия, сбор — проходят через Cloud Functions с атомарными правилами.',
        body: `Крупное обновление **сентября 2021**: экономический движок становится архитектурой, а не обещанием.

## Основные изменения

- **Cloud Functions** проверяют баланс перед каждой операцией.
- Покупки, ремонт, оплата энергии и сбор производства — **атомарные транзакции**.
- Клиент только отправляет намерения; баланс локально не пересчитывается.

## Зачем это нужно

Этот слой — основа будущих депозитов, выводов и маркетплейса. Без серверной экономики MCM не может быть полноценной внутриигровой валютой.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-fusion-2022',
    slug: BULLETIN_SLUGS.fusion2022,
    publishedAt: '2022-05-10T11:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.fusion2022,
    copy: {
      es: {
        title: 'Laboratorio de Fusión y la regla del +5 %',
        excerpt:
          'Fusionar dos ASIC del mismo tier crea una unidad superior que produce un 5 % más que la suma del tier anterior.',
        body: `Mayo de **2022** — el **Laboratorio de Fusión** redefine la progresión de granja.

## La regla del +5 %

Al combinar **dos máquinas activas del mismo tier**, la unidad resultante produce **un 5 % más** que la suma de las dos del tier anterior.

## Impacto en el juego

- Evolucionar deja de ser opcional: es la vía eficiente de escalar hashrate.
- Se abren seis líneas de hardware con tiers V1–V5.
- La energía y el desgaste siguen el ciclo operativo completo.

La fusión es hoy uno de los pilares de la economía MCM documentados en el protocolo.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Fusion Lab and the +5% rule',
        excerpt:
          'Merging two ASICs of the same tier creates a higher unit that produces 5% more than the sum of the previous tier.',
        body: `**May 2022** — the **Fusion Lab** redefines farm progression.

## The +5% rule

Combining **two active machines of the same tier** yields a unit that produces **5% more** than the sum of the previous tier's pair.

## Game impact

- Evolving becomes the efficient path to scale hashrate.
- Six hardware lines open with V1–V5 tiers.
- Power draw and wear follow the full operational cycle.

Fusion remains one of the documented pillars of the MCM economy.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Лаборатория слияния и правило +5 %',
        excerpt:
          'Слияние двух ASIC одного тира создаёт машину выше, дающую на 5 % больше суммы предыдущего тира.',
        body: `**Май 2022** — **Лаборатория слияния** меняет прогрессию фермы.

## Правило +5 %

Объединение **двух активных машин одного тира** даёт юнит с производством **на 5 % выше** суммы пары предыдущего тира.

## Влияние на игру

- Эволюция — эффективный путь наращивания hashrate.
- Открываются шесть линий железа с тирами V1–V5.
- Энергия и износ следуют полному операционному циклу.

Слияние остаётся одной из опор экономики MCM в протоколе.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-generations-2023',
    slug: BULLETIN_SLUGS.generations2023,
    publishedAt: '2023-03-18T09:00:00.000Z',
    tagKey: 'news.tags.milestone',
    imageUrl: BULLETIN_IMAGES.generations2023,
    copy: {
      es: {
        title: 'Seis generaciones de hardware: de SPARK a GENESIS-PRIME',
        excerpt:
          'El catálogo completo de series — SPARK, ANDROMEDA, NEBULA, TITAN-GRID, VOID-RUNNER y GENESIS-PRIME — entra en producción.',
        body: `Marzo de **2023** completa el arco de hardware del protocolo MCM.

## Las seis generaciones

| Gen | Serie | Rol |
|-----|-------|-----|
| 0 | **SPARK** | Entrada y primera ASIC |
| 1 | **ANDROMEDA** | Red base modular |
| 2 | **NEBULA** | Alta densidad estelar |
| 3 | **TITAN-GRID** | Infraestructura industrial |
| 4 | **VOID-RUNNER** | Operaciones extremas |
| 5 | **GENESIS-PRIME** | Tier OMEGA |

Cada serie tiene cinco niveles de evolución y economía propia de energía/reparación. La tienda agrupa el catálogo por categorías de patrocinio lore.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Six hardware generations: SPARK through GENESIS-PRIME',
        excerpt:
          'The full series catalog — SPARK, ANDROMEDA, NEBULA, TITAN-GRID, VOID-RUNNER, and GENESIS-PRIME — enters production.',
        body: `**March 2023** completes the MCM protocol hardware arc.

## The six generations

| Gen | Series | Role |
|-----|--------|------|
| 0 | **SPARK** | Entry-level first ASIC |
| 1 | **ANDROMEDA** | Modular base network |
| 2 | **NEBULA** | High stellar density |
| 3 | **TITAN-GRID** | Industrial infrastructure |
| 4 | **VOID-RUNNER** | Extreme operations |
| 5 | **GENESIS-PRIME** | OMEGA tier |

Each line has five evolution tiers and its own energy/repair economy. The shop groups the catalog by sponsor categories.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Шесть поколений железа: от SPARK до GENESIS-PRIME',
        excerpt:
          'Полный каталог серий — SPARK, ANDROMEDA, NEBULA, TITAN-GRID, VOID-RUNNER и GENESIS-PRIME — выходит в продакшен.',
        body: `**Март 2023** завершает линейку железа протокола MCM.

## Шесть поколений

| Gen | Серия | Роль |
|-----|-------|------|
| 0 | **SPARK** | Вход и первая ASIC |
| 1 | **ANDROMEDA** | Модульная базовая сеть |
| 2 | **NEBULA** | Высокая плотность |
| 3 | **TITAN-GRID** | Промышленная инфраструктура |
| 4 | **VOID-RUNNER** | Экстремальные условия |
| 5 | **GENESIS-PRIME** | Тир OMEGA |

У каждой линии пять уровней эволюции и своя экономика энергии/ремонта. Магазин группирует каталог по категориям спонсоров.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-bank-2023',
    slug: BULLETIN_SLUGS.bank2023,
    publishedAt: '2023-10-05T16:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.bank2023,
    copy: {
      es: {
        title: 'Banco MCM: balance, cupones y primeros depósitos cripto',
        excerpt:
          'La pestaña Banco centraliza MCM, cupones de energía, historial de movimientos e integración con procesadores de pago.',
        body: `Octubre de **2023** — el **Banco MCM** unifica la tesorería del jugador.

## Novedades

- Vista unificada de **balance MCM** y **cupones de energía**.
- Historial de transacciones auditado en servidor.
- Pipeline de **depósitos cripto** (BTC, USDT y redes compatibles) vía procesadores externos.
- Prioridad de cupones antes de balance al pagar energía diaria.

El banco es el puente entre la granja virtual y el ecosistema financiero real del protocolo.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'MCM Bank: balance, coupons, and first crypto deposits',
        excerpt:
          'The Bank tab centralizes MCM, energy coupons, transaction history, and payment processor integration.',
        body: `**October 2023** — **MCM Bank** unifies the player treasury.

## What's new

- Unified **MCM balance** and **energy coupon** view.
- Server-audited transaction history.
- **Crypto deposit** pipeline (BTC, USDT, supported networks) via external processors.
- Coupons spent before balance when paying daily energy.

The bank bridges the virtual farm and the protocol's real financial layer.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Банк MCM: баланс, купоны и первые криптодепозиты',
        excerpt:
          'Вкладка «Банк» объединяет MCM, купоны энергии, историю операций и интеграцию с платёжными процессорами.',
        body: `**Октябрь 2023** — **Банк MCM** объединяет казну игрока.

## Новое

- Единый экран **баланса MCM** и **купонов энергии**.
- История транзакций с серверной проверкой.
- Конвейер **криптодепозитов** (BTC, USDT, поддерживаемые сети) через внешних процессоров.
- При оплате энергии сначала тратятся купоны, затем баланс.

Банк — мост между виртуальной фермой и реальным финансовым слоем протокола.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-launch-2024',
    slug: BULLETIN_SLUGS.publicLaunch2024,
    publishedAt: '2024-11-12T12:00:00.000Z',
    tagKey: 'news.tags.launch',
    imageUrl: BULLETIN_IMAGES.publicLaunch2024,
    copy: {
      es: {
        title: 'Lanzamiento público: Cripto Machine abre sus puertas',
        excerpt:
          'Noviembre 2024 — cliente web abierto, depósitos BTC/USDT, retiros, PWA móvil y transferencias de máquinas entre jugadores.',
        body: `**Noviembre de 2024** es el hito más grande del proyecto hasta la fecha: **Cripto Machine** sale de beta cerrada.

## Qué incluye el lanzamiento

- Cliente web público con registro por correo y Google.
- Depósitos en **Bitcoin** y **USDT (BEP-20)**.
- **Retiros** y tesorería custodiada en servidor.
- **PWA** instalable en Android e iOS.
- Transferencia de ASIC entre jugadores por apodo.

Cuatro años de desarrollo con **BitRiver**, **2Miners** y **UltraMining** convergen en un producto que cualquier granjero puede abrir desde el móvil.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Public launch: Cripto Machine opens to everyone',
        excerpt:
          'November 2024 — open web client, BTC/USDT deposits, withdrawals, mobile PWA, and machine transfers between players.',
        body: `**November 2024** is the project's biggest milestone to date: **Cripto Machine** leaves closed beta.

## Launch scope

- Public web client with email and Google sign-in.
- **Bitcoin** and **USDT (BEP-20)** deposits.
- **Withdrawals** and server-custodied treasury.
- Installable **PWA** on Android and iOS.
- ASIC transfers between players by nickname.

Four years of work with **BitRiver**, **2Miners**, and **UltraMining** converge in a product any farmer can open from a phone.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Публичный запуск: Cripto Machine открыт для всех',
        excerpt:
          'Ноябрь 2024 — открытый веб-клиент, депозиты BTC/USDT, вывод, мобильная PWA и передача машин между игроками.',
        body: `**Ноябрь 2024** — главная веха проекта: **Cripto Machine** выходит из закрытой беты.

## Что входит в релиз

- Публичный веб-клиент с входом по почте и Google.
- Депозиты **Bitcoin** и **USDT (BEP-20)**.
- **Вывод** и казначейство на сервере.
- Устанавливаемая **PWA** на Android и iOS.
- Передача ASIC между игроками по нику.

Четыре года работы с **BitRiver**, **2Miners** и **UltraMining** превращаются в продукт, который можно открыть с телефона.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-marketplace-2025',
    slug: BULLETIN_SLUGS.marketplace2025,
    publishedAt: '2025-04-08T10:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.marketplace2025,
    copy: {
      es: {
        title: 'Marketplace P2P: compra y vende ASIC entre granjeros',
        excerpt:
          'Listados con precio sugerido, comisión de mercado y visita a granjas ajenas para comparar flotas.',
        body: `Abril de **2025** activa el **Marketplace MCM**.

## Funciones principales

- Publicar ASIC en venta con precio sugerido según tier y estado.
- Comprar equipos de otros jugadores sin salir del simulador.
- **Visitar granjas** por apodo para inspeccionar flotas antes de operar.

El marketplace cierra el ciclo *Conecta* del protocolo: equipa en tienda, optimiza con fusión, conecta en el exchange.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'P2P Marketplace: trade ASICs between farmers',
        excerpt:
          'Listings with suggested pricing, market fees, and farm visits to compare fleets before you buy.',
        body: `**April 2025** enables the **MCM Marketplace**.

## Core features

- List ASICs for sale with suggested pricing by tier and condition.
- Buy equipment from other players without leaving the simulator.
- **Visit farms** by nickname to inspect fleets before trading.

The marketplace closes the protocol's *Connect* loop: equip in the shop, optimize via fusion, connect on the exchange.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'P2P-маркетплейс: торговля ASIC между фермерами',
        excerpt:
          'Листинги с рекомендуемой ценой, комиссия рынка и визиты на чужие фермы перед сделкой.',
        body: `**Апрель 2025** — запуск **маркетплейса MCM**.

## Основное

- Выставление ASIC с рекомендуемой ценой по тиру и состоянию.
- Покупка у других игроков без выхода из симулятора.
- **Визит на фермы** по нику для осмотра парка.

Маркетплейс замыкает цикл *Connect*: экипировка в магазине, оптимизация слиянием, связь на бирже.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-metabot-2025',
    slug: BULLETIN_SLUGS.metabot2025,
    publishedAt: '2025-08-19T14:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.metabot2025,
    copy: {
      es: {
        title: 'Meta Bot: operador autónomo para granjas grandes',
        excerpt:
          'El agente reclama producción, paga energía, repara y reanuda ASIC automáticamente (comisión diaria del 5 %).',
        body: `Agosto de **2025** — **MCM Ultima** licencia el **Meta Bot** para operadores con decenas de máquinas.

## Qué hace el Meta Bot

- Reclama producción acumulada.
- Paga energía con cupones o balance.
- Repara y reactiva ASIC en mantenimiento.
- Fee diario del **5 %** sobre la producción gestionada.

Es la respuesta del protocolo a granjas que ya no caben en clics manuales.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Meta Bot: autonomous operator for large farms',
        excerpt:
          'The agent claims production, pays energy, repairs, and resumes ASICs automatically (5% daily fee).',
        body: `**August 2025** — **MCM Ultima** licenses **Meta Bot** for operators running dozens of machines.

## What Meta Bot does

- Claims accumulated production.
- Pays energy from coupons or balance.
- Repairs and resumes ASICs in maintenance.
- **5%** daily fee on managed production.

The protocol's answer to farms that outgrow manual clicks.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Meta Bot: автономный оператор для крупных ферм',
        excerpt:
          'Агент собирает производство, платит за энергию, чинит и запускает ASIC автоматически (комиссия 5 % в день).',
        body: `**Август 2025** — **MCM Ultima** лицензирует **Meta Bot** для операторов с десятками машин.

## Возможности Meta Bot

- Сбор накопленного производства.
- Оплата энергии купонами или балансом.
- Ремонт и запуск ASIC на обслуживании.
- Ежедневная комиссия **5 %** с управляемого производства.

Ответ протокола на фермы, которые переросли ручные клики.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-disasters-2025',
    slug: BULLETIN_SLUGS.disasters2025,
    publishedAt: '2025-11-03T09:00:00.000Z',
    tagKey: 'news.tags.milestone',
    imageUrl: BULLETIN_IMAGES.disasters2025,
    copy: {
      es: {
        title: 'Desastres naturales: riesgo operativo en la granja',
        excerpt:
          'Nevadas, tormentas, tormentas de arena y tornados afectan producción y durabilidad de la flota.',
        body: `Noviembre de **2025** introduce **eventos de desastre natural** al simulador.

## Fenómenos documentados

| Evento | Efecto |
|--------|--------|
| ❄️ Nevada | Congela equipos |
| ⛈️ Tormenta | Reduce producción |
| 🌪️ Tormenta de arena | Daña durabilidad |
| 🌀 Tornado | Impacto masivo en flota |

Los informes de campo del protocolo MCM describen estos fenómenos como riesgo operativo real traducido a mecánica de juego.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Natural disasters: operational risk on the farm',
        excerpt:
          'Blizzards, storms, sandstorms, and tornadoes affect production and fleet durability.',
        body: `**November 2025** adds **natural disaster events** to the simulator.

## Documented phenomena

| Event | Effect |
|-------|--------|
| ❄️ Blizzard | Freezes equipment |
| ⛈️ Storm | Reduces production |
| 🌪️ Sandstorm | Damages durability |
| 🌀 Tornado | Massive fleet impact |

MCM protocol field reports describe these as real operational risk translated into gameplay.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Стихийные бедствия: операционный риск на ферме',
        excerpt:
          'Метели, штормы, песчаные бури и торнадо влияют на производство и прочность парка.',
        body: `**Ноябрь 2025** — в симулятор добавлены **события стихийных бедствий**.

## Задокументированные явления

| Событие | Эффект |
|---------|--------|
| ❄️ Метель | Замораживает оборудование |
| ⛈️ Шторм | Снижает производство |
| 🌪️ Песчаная буря | Бьёт по прочности |
| 🌀 Тornado | Массовый удар по флоту |

Полевые отчёты протокола MCM описывают это как реальный операционный риск в геймплее.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-shards-2026',
    slug: BULLETIN_SLUGS.shards2026,
    publishedAt: '2026-02-20T11:00:00.000Z',
    tagKey: 'news.tags.expansion',
    imageUrl: BULLETIN_IMAGES.shards2026,
    copy: {
      es: {
        title: 'Servidores shard, ranking y programa de referidos',
        excerpt:
          'Elige servidor al iniciar sesión, compite en el leaderboard, invita amigos y expande slots de granja.',
        body: `Febrero de **2026** escala la capa social y multijugador del protocolo.

## Actualización mayor

- **Selección de servidor (shard)** al conectar — cada mundo con su población.
- **Leaderboard** por servidor con visita a granjas rivales.
- **Programa de referidos** con bonificación de cupones al primer depósito del invitado.
- **Slots extra** de granja comprables para flotas grandes.
- Línea **industrial** y **cajas sorpresa** en tienda.

El boletín seguirá publicando aquí cada hito relevante del simulador.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Game shards, leaderboard, and referral program',
        excerpt:
          'Pick a server at login, compete on the leaderboard, invite friends, and expand farm slots.',
        body: `**February 2026** scales the protocol's social and multiplayer layer.

## Major update

- **Server shard** selection on connect — each world with its own population.
- Per-server **leaderboard** with rival farm visits.
- **Referral program** with coupon bonus on the invitee's first deposit.
- Purchasable **extra farm slots** for large fleets.
- **Industrial** line and **surprise boxes** in the shop.

This bulletin will keep publishing every relevant simulator milestone here.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Игровые шарды, рейтинг и реферальная программа',
        excerpt:
          'Выбор сервера при входе, таблица лидеров, приглашение друзей и расширение слотов фермы.',
        body: `**Февраль 2026** — масштабирование социального и мультиплеерного слоя протокола.

## Крупное обновление

- **Выбор шарда** при подключении — у каждого мира своя популяция.
- **Рейтинг** по серверу с визитом на фермы соперников.
- **Реферальная программа** с бонусом купонов при первом депозите приглашённого.
- Покупка **дополнительных слотов** фермы.
- **Промышленная** линейка и **с surprise-боксы** в магазине.

В этом бюллетене мы будем публиковать каждую значимую веху симулятора.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-referral-boost-10-2026',
    slug: BULLETIN_SLUGS.referralBoost10_2026,
    publishedAt: '2026-06-22T10:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.referralBoost10_2026,
    copy: {
      es: {
        title: 'Referidos: el 10% de la rentabilidad de tu invitado, para ti',
        excerpt:
          'Al referir a un jugador recibes el 10% extra de su producción durante 60 días, sin restarle nada a su granja.',
        body: `**22 de junio de 2026** — el programa de referidos suma un incentivo directo para quienes traen nuevos granjeros al protocolo MCM.

## Cómo funciona

- Invita con tu enlace o nickname de referido.
- Cuando el jugador referido **mina y reclama producción**, tú recibes un **10% adicional** de esa rentabilidad.
- El boost **no reduce** lo que gana tu invitado: su economía sigue intacta; el 10% se acredita aparte en tu cuenta.
- El beneficio permanece **activo durante 60 días** desde la vinculación del referido.

## Detalles

- Aplica a la producción neta reclamada por el referido mientras el boost esté vigente.
- Puedes acumular varios referidos activos; cada uno mantiene su propia ventana de 60 días.
- Sigue sumando puntos y cupones del programa de referidos por la primera compra de máquina.

Comparte tu enlace desde el **Banco** o el **perfil** y haz crecer tu flota con rentabilidad extra.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Referrals: earn 10% of your invitee’s profitability',
        excerpt:
          'When you refer a player you receive an extra 10% of their production for 60 days, without reducing their farm earnings.',
        body: `**June 22, 2026** — the referral program adds a direct incentive for bringing new miners into the MCM protocol.

## How it works

- Invite with your referral link or nickname.
- When the referred player **mines and claims production**, you receive an **additional 10%** of that profitability.
- The boost **does not reduce** what your invitee earns: their economy stays untouched; the 10% is credited separately to you.
- The benefit stays **active for 60 days** from when the referral is linked.

## Details

- Applies to net production claimed by the referred player while the boost is active.
- You can stack multiple active referrals; each keeps its own 60-day window.
- Referral points and energy coupons on the invitee’s first machine purchase still apply.

Share your link from the **Bank** or **profile** and grow your fleet with extra yield.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Рефералы: 10% доходности приглашённого — вам',
        excerpt:
          'При приглашении игрока вы получаете дополнительные 10% его производства в течение 60 дней, не уменьшая его заработок.',
        body: `**22 июня 2026** — реферальная программа получает прямой бонус за привлечение новых фермеров в протокол MCM.

## Как это работает

- Приглашайте по ссылке или nickname.
- Когда приглашённый **добывает и забирает производство**, вы получаете **дополнительные 10%** этой доходности.
- Буст **не уменьшает** заработок приглашённого: его экономика не меняется; 10% начисляются вам отдельно.
- Бонус действует **60 дней** с момента привязки реферала.

## Детали

- Учитывается чистое производство, забранное рефералом, пока активен буст.
- Можно иметь несколько активных рефералов; у каждого своё окно 60 дней.
- Очки и купоны за первую покупку машины рефералом по-прежнему начисляются.

Делитесь ссылкой из **Банка** или **профиля** и увеличивайте флот за счёт дополнительной доходности.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-creators-program-2026',
    slug: BULLETIN_SLUGS.creatorsProgram2026,
    publishedAt: '2026-06-23T12:00:00.000Z',
    tagKey: 'news.tags.launch',
    imageUrl: BULLETIN_IMAGES.creatorsProgram2026,
    copy: {
      es: {
        title: 'Programa oficial para creadores de contenido',
        excerpt:
          'Postula con tu canal de YouTube, TikTok o Twitch. Kit promocional, enlace de referido y monetización según tu alcance.',
        body: `**23 de junio de 2026** — Cripto Machine abre su **programa oficial para creadores de contenido**.

## ¿Qué es?

Una convocatoria para streamers y creadores de gaming, simulación y cripto que quieran mostrar la experiencia de minería virtual del protocolo MCM a su audiencia.

## Qué incluye

- **Acceso anticipado** a novedades, parches y funciones antes del anuncio público.
- **Kit para creadores**: logos, capturas, clips oficiales y guías rápidas.
- **Enlace de referido** integrado con el programa del juego: puntos, cupones y el 10 % de la producción de tus invitados durante 60 días.
- **Visibilidad** en boletín, redes oficiales y destacados de la comunidad.

## Monetización

**Monetiza con nosotros según tu alcance.** Cuanto mayor sea tu comunidad activa, mayor será el potencial de recompensas en MCM a través de referidos y visibilidad.

## Requisitos

- Canal activo con contenido de gaming, simulación o cripto.
- Mínimo recomendado: 500 seguidores o comunidad recurrente en directo.
- Menciones honestas y cumplimiento de las normas del juego.

## Cómo postular

1. Entra en [criptomachine.com/#creadores](https://criptomachine.com/#creadores).
2. Completa el formulario con tu correo, Telegram y enlaces de YouTube o TikTok.
3. Cuéntanos por qué quieres formar parte del universo MCM.
4. Revisaremos tu perfil y te contactaremos por correo o Telegram.

¡Graba, transmite y haz crecer tu granja junto a tu comunidad!`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/#creadores',
        author: AUTHOR.es,
      },
      en: {
        title: 'Official content creator program',
        excerpt:
          'Apply with your YouTube, TikTok, or Twitch channel. Promo kit, referral link, and monetization based on your reach.',
        body: `**June 23, 2026** — Cripto Machine launches its **official content creator program**.

## What is it?

An open call for streamers and gaming, simulation, and crypto creators who want to showcase the MCM protocol's virtual mining experience to their audience.

## What's included

- **Early access** to news, patches, and features before public release.
- **Creator kit**: logos, screenshots, official clips, and quick guides.
- **Referral link** tied to the in-game program: points, coupons, and 10% of your invitees' production for 60 days.
- **Visibility** in the bulletin, official channels, and community highlights.

## Monetization

**Monetize with us based on your reach.** The more active your community, the greater your MCM reward potential through referrals and exposure.

## Requirements

- Active channel with gaming, simulation, or crypto content.
- Recommended minimum: 500 followers or a recurring live audience.
- Honest coverage and compliance with game rules.

## How to apply

1. Go to [criptomachine.com/#creadores](https://criptomachine.com/#creadores).
2. Fill out the form with your email, Telegram, and YouTube or TikTok links.
3. Tell us why you want to join the MCM universe.
4. We'll review your profile and contact you by email or Telegram.

Record, stream, and grow your farm with your community!`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/#creadores',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Официальная программа для создателей контента',
        excerpt:
          'Подай заявку с каналом YouTube, TikTok или Twitch. Промо-набор, реферальная ссылка и монетизация по охвату.',
        body: `**23 июня 2026** — Cripto Machine запускает **официальную программу для создателей контента**.

## Что это?

Открытый набор для стримеров и авторов gaming, симуляторов и крипто-контента, готовых показать аудитории виртуальный майнинг протокола MCM.

## Что входит

- **Ранний доступ** к новостям, патчам и функциям до публичного релиза.
- **Набор креатора**: логотипы, скриншоты, официальные клипы и краткие гайды.
- **Реферальная ссылка** в игре: очки, купоны и 10 % производства приглашённых в течение 60 дней.
- **Видимость** в бюллетене, официальных каналах и подборках сообщества.

## Монетизация

**Монетизируй с нами в зависимости от охвата.** Чем активнее сообщество, тем выше потенциал наград в MCM через рефералов и продвижение.

## Требования

- Активный канал с gaming, симуляторами или крипто-контентом.
- Рекомендуемый минимум: 500 подписчиков или постоянная аудитория в эфире.
- Честные обзоры и соблюдение правил игры.

## Как подать заявку

1. Перейди на [criptomachine.com/#creadores](https://criptomachine.com/#creadores).
2. Заполни форму: email, Telegram, ссылки YouTube или TikTok.
3. Расскажи, почему хочешь войти во вселенную MCM.
4. Мы проверим профиль и свяжемся по email или Telegram.

Снимай, стримь и развивай ферму вместе с сообществом!`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/#creadores',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-inventory-2026',
    slug: BULLETIN_SLUGS.inventory2026,
    publishedAt: '2026-07-16T16:00:00.000Z',
    tagKey: 'news.tags.feature',
    imageUrl: BULLETIN_IMAGES.inventoryUpdate2026,
    copy: {
      es: {
        title: 'Apartado Inventario: almacén de máquinas y cajas sin abrir',
        excerpt:
          'Nueva pestaña Inventario: guarda equipos cuando la granja está llena, abre cajas y despliega ASIC cuando quieras. Todo queda en pausa en almacén.',
        body: `**16 de julio de 2026** — **Cripto Machine** activa el **Apartado Inventario**, una capa de almacenamiento para granjeros con flotas en crecimiento.

## Qué incluye

- Nueva pestaña **Inventario** en el dashboard (icono 🎒).
- **Máquinas guardadas** fuera de la granja cuando no hay slots libres.
- **Cajas sin abrir** almacenadas hasta que decidas abrirlas.
- **Instalar en granja** o **enviar a inventario** desde la granja y la tienda.

## Todo en pausa en almacén

Las ASIC en inventario **no producen MCM** y **no consumen energía**. Producción, reparación y ciclos de energía quedan congelados hasta que vuelves a instalar el equipo en la granja.

## Flujos conectados

- Compras con granja llena → la máquina llega al inventario automáticamente.
- **Cajas sorpresa** se compran al inventario; la apertura es un paso aparte.
- Ruleta de premios y referidos enrutan al inventario si no hay espacio.
- Marketplace: al cancelar un anuncio, la máquina vuelve al almacén.

## Cómo empezar

1. Entra en **Inventario** desde la barra principal.
2. Compra máquinas o cajas — si la granja está llena, se guardan aquí.
3. Libera un slot y pulsa **Instalar en granja** cuando quieras activar el equipo.

Gestiona tu flota con calma: el protocolo MCM ya no te obliga a vender o fusionar solo porque se llenó la granja.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/game',
        author: AUTHOR.es,
      },
      en: {
        title: 'Inventory tab: warehouse for machines and unopened boxes',
        excerpt:
          'New Inventory tab: store equipment when your farm is full, open boxes, and deploy ASICs on your schedule. Everything stays paused in storage.',
        body: `**July 16, 2026** — **Cripto Machine** launches the **Inventory** layer for farmers scaling their fleets.

## What's included

- New **Inventory** tab on the dashboard (🎒).
- **Stored machines** when no farm slots are free.
- **Unopened boxes** held until you choose to open them.
- **Deploy to farm** or **send to inventory** from the farm and shop.

## Everything paused in storage

ASICs in inventory **do not produce MCM** and **do not consume energy**. Production, repair, and energy cycles stay frozen until you install the unit back on the farm.

## Connected flows

- Purchases with a full farm → machines go to inventory automatically.
- **Surprise boxes** are bought into inventory; opening is a separate step.
- Loot roulette and referrals route to inventory when there is no space.
- Marketplace: cancelling a listing returns the machine to storage.

## Getting started

1. Open **Inventory** from the main tab bar.
2. Buy machines or boxes — if the farm is full, they land here.
3. Free a slot and tap **Deploy to farm** when you want the unit active.

Manage your fleet on your terms: the MCM protocol no longer forces you to sell or fuse just because the farm is full.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/game',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Инвентарь: склад машин и неоткрытых ящиков',
        excerpt:
          'Новая вкладка «Инвентарь»: храните оборудование при заполненной ферме, открывайте ящики и устанавливайте ASIC когда удобно. На складе всё на паузе.',
        body: `**16 июля 2026** — **Cripto Machine** запускает **Инвентарь** для фермеров с растущим парком.

## Что нового

- Новая вкладка **Инвентарь** в дашборде (🎒).
- **Машины на складе**, когда на ферме нет свободных слотов.
- **Неоткрытые ящики** до момента открытия.
- **Установить на ферму** или **отправить в инвентарь** из фермы и магазина.

## Всё на паузе на складе

ASIC в инвентаре **не добывают MCM** и **не потребляют энергию**. Производство, ремонт и циклы энергии заморожены, пока вы не вернёте машину на ферму.

## Связанные сценарии

- Покупка при полной ферме → машина автоматически попадает в инвентарь.
- **Сюрприз-боксы** покупаются в инвентарь; открытие — отдельный шаг.
- Рулетка и рефералы направляют награды в инвентарь при нехватке места.
- Маркетплейс: отмена объявления возвращает машину на склад.

## С чего начать

1. Откройте **Инвентарь** на главной панели.
2. Покупайте машины или ящики — при полной ферме они окажутся здесь.
3. Освободите слот и нажмите **Установить на ферму**, когда захотите активировать оборудование.

Управляйте флотом в своём темпе: протокол MCM больше не заставляет продавать или сливать машины только из‑за нехватки слотов.`,
        category: 'tech',
        sentiment: 'positive',
        sourceUrl: 'https://criptomachine.com/game',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-security-incident-2026',
    slug: BULLETIN_SLUGS.securityIncident2026,
    publishedAt: '2026-09-29T18:00:00.000Z',
    tagKey: 'news.tags.update',
    imageUrl: BULLETIN_IMAGES.securityIncident2026,
    copy: {
      es: {
        title: 'Incidente de seguridad: servidores atacados y restaurados por completo',
        excerpt:
          'Ofrecemos nuestras disculpas en nombre de todo el equipo MCM. Nuestros servidores sufrieron un ataque masivo y perdimos el control de ellos. Hemos trabajado incansablemente para recuperar el control. Actualmente lo hemos logrado y hemos restaurado y mejorado la seguridad. 🛡️',
        body: `Ofrecemos nuestras disculpas en nombre de todo el equipo MCM. Nuestros servidores sufrieron un ataque masivo y perdimos el control de ellos. Hemos trabajado incansablemente para recuperar el control. Actualmente lo hemos logrado y hemos restaurado y mejorado la seguridad. 🛡️`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Security incident: servers attacked and fully restored',
        excerpt:
          'We offer our apologies on behalf of the entire MCM team. Our servers suffered a massive attack and we lost control of them. We have been working tirelessly to regain control. Currently, we have succeeded and have restored and improved security. 🛡️',
        body: `We offer our apologies on behalf of the entire MCM team. Our servers suffered a massive attack and we lost control of them. We have been working tirelessly to regain control. Currently, we have succeeded and have restored and improved security. 🛡️`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Инцидент безопасности: серверы атакованы и полностью восстановлены',
        excerpt:
          'Мы приносим извинения от имени всей команды MCM. Наши серверы подверглись массированной атаке, и мы потеряли над ними контроль. Мы неустанно работали, чтобы вернуть контроль. На данный момент нам это удалось: безопасность восстановлена и усилена. 🛡️',
        body: `Мы приносим извинения от имени всей команды MCM. Наши серверы подверглись массированной атаке, и мы потеряли над ними контроль. Мы неустанно работали, чтобы вернуть контроль. На данный момент нам это удалось: безопасность восстановлена и усилена. 🛡️`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'bulletin-economy-rebalance-2026',
    slug: BULLETIN_SLUGS.economyUpdate2026,
    publishedAt: '2026-12-19T10:00:00.000Z',
    tagKey: 'news.tags.update',
    imageUrl: BULLETIN_IMAGES.economyUpdate2026,
    copy: {
      es: {
        title:
          'Próxima actualización: rebalanceo de la economía y nuevas reglas para ASIC',
        excerpt:
          'El equipo MCM anuncia su mayor actualización económica: costes de energía dinámicos, comisiones revisadas y nuevos incentivos para máquinas de gama alta. Sin reseteo: saldos y progreso se conservan.',
        body: `El equipo de **Cripto Machine** anuncia una **próxima actualización** centrada en la economía del juego. El objetivo: una economía más estable, predecible y competitiva.

## Qué cambia en la economía

### 1. Coste de energía dinámico

La tarifa de energía dejará de ser fija. Se introduce un sistema de **franjas de consumo** por servidor: cuantos más ASIC activos haya en una granja, mayor será el coste unitario de mantenerlos encendidos. Esto premia la eficiencia y desincentiva acumular máquinas ociosas.

### 2. Comisiones revisadas en retiros y transferencias

Las comisiones de retiro y de transferencia de máquinas se recalibrarán, separando claramente el coste de mover el dinero del coste de la red subyacente, con **topes por nivel de jugador**.

### 3. Nuevos incentivos para ASIC de gama alta

Las máquinas de mayor producción recibirán un **bonus de eficiencia** al operar a plena capacidad durante ciclos consecutivos. La progresión deja de ser solo "comprar más" y pasa a ser "operar mejor".

## Por qué ahora

La base de jugadores crece y la economía necesita **reglas más finas**. Esta actualización **rebalancea** lo existente: no introduce moneda nueva ni borra progreso.

## Qué significa para el jugador

- Menos incentivo a la acumulación pasiva sin uso.
- Más valor a la gestión activa de energía y a la elección de hardware.
- **Sin reseteo**: saldos, máquinas y progreso se conservan íntegros.

Las fechas exactas y la tabla de comisiones se publicarán en el **próximo comunicado** dentro del juego y en el boletín. Mientras tanto, la pregunta deja de ser cuántas máquinas tienes, y empieza a ser **cómo las haces trabajar**.`,
        category: 'press',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Upcoming update: economy rebalance and new rules for ASICs',
        excerpt:
          'The MCM team announces its biggest economy update yet: dynamic energy costs, revised fees, and new incentives for high-end machines. No reset: balances and progress are preserved.',
        body: `The **Cripto Machine** team announces an **upcoming update** focused on the game economy. The goal: a more stable, predictable and competitive economy.

## What changes in the economy

### 1. Dynamic energy cost

The energy rate will stop being flat. A **consumption-bracket** system per server is being introduced: the more ASICs running in one farm, the higher the unit cost to keep them on. This rewards efficiency and discourages hoarding idle machines.

### 2. Revised withdrawal and transfer fees

Withdrawal and machine-transfer fees will be recalibrated, clearly separating the cost of moving money from the underlying network cost, with **caps by player tier**.

### 3. New incentives for high-end ASICs

Higher-output machines will earn an **efficiency bonus** when running at full capacity for consecutive cycles. Progression becomes about "operating better", not just "buying more".

## Why now

The player base is growing and the economy needs **finer rules**. This update **rebalances** what exists: no new currency, no progress wipe.

## What it means for players

- Less incentive for passive hoarding.
- More value on active energy management and hardware choice.
- **No reset**: balances, machines and progress are fully preserved.

Exact dates and the fee schedule will be published in the **next announcement** in-game and in the newsletter. Meanwhile, the question is no longer how many machines you have — it is **how well you put them to work**.`,
        category: 'press',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Грядущее обновление: ребаланс экономики и новые правила для ASIC',
        excerpt:
          'Команда MCM анонсирует крупнейшее экономическое обновление: динамические цены на энергию, пересмотренные комиссии и новые стимулы для машин высокого класса. Без сброса: балансы и прогресс сохраняются.',
        body: `Команда **Cripto Machine** анонсирует **грядущее обновление**, сосредоточенное на экономике игры. Цель — более стабильная, предсказуемая и конкурентная экономика.

## Что меняется в экономике

### 1. Динамическая цена энергии

Тариф на энергию перестанет быть фиксированным. Вводится система **диапазонов потребления** на сервер: чем больше активных ASIC на ферме, тем выше удельная стоимость их содержания. Это поощряет эффективность и сдерживает складирование простаивающих машин.

### 2. Пересмотренные комиссии на вывод и переводы

Комиссии на вывод средств и передачу машин будут откалиброваны заново, с чётким разделением стоимости движения денег и затрат сети, с **лимитами по уровню игрока**.

### 3. Новые стимулы для ASIC высокого класса

Машины с большей производительностью получат **бонус эффективности** при работе на полную мощность несколько циклов подряд. Прогресс становится не «купи больше», а «управляй лучше».

## Почему сейчас

База игроков растёт, и экономике нужны **более точные правила**. Это обновление **ребалансирует** существующее: без новой валюты и без сброса прогресса.

## Что это значит для игрока

- Меньше стимула к пассивному накоплению без использования.
- Больше ценности активному управлению энергией и выбору железа.
- **Без сброса**: балансы, машины и прогресс полностью сохраняются.

Точные даты и таблица комиссий будут опубликованы в **следующем анонсе** в игре и в бюллетене. Тем временем вопрос уже не в том, сколько у тебя машин, а **насколько хорошо ты их используешь**.`,
        category: 'press',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
];

const PATCH_ENTRIES: BulletinEntry[] = [
  {
    id: 'patch-loot-roulette-2026-06',
    slug: BULLETIN_SLUGS.lootRoulettePatch2026,
    publishedAt: '2026-06-16T12:00:00.000Z',
    tagKey: 'news.tags.patch',
    section: 'patch',
    imageUrl: BULLETIN_IMAGES.sparkV1,
    copy: {
      es: {
        title: 'Ruleta de premios, balance y correcciones de animación',
        excerpt:
          'Nueva ruleta en tienda (4 MCM), cajas con 30 fragmentos y arreglo de la animación congelada.',
        body: `**16 de junio de 2026** — parche de tienda y cliente.

## Novedades

- **Ruleta de premios** en la tienda: giro a **4 MCM** con fragmentos, cajas y máquinas en el pool.
- Animación horizontal estilo CS2 al abrir cajas y al girar la ruleta.
- Las **cajas de la ruleta** entregan **30 fragmentos** (las cajas de tienda siguen con 3).

## Correcciones

- La ruleta de recompensas ya no se queda congelada al final del giro (animación con Web Animations API).
- Eliminado doble sonido de compra al abrir cajas o ruleta.
- Resultado de caja en ruleta agrupa los 30 fragmentos por tipo en lugar de listar tarjetas duplicadas.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Loot roulette, balance tweaks, and animation fixes',
        excerpt:
          'New shop roulette (4 MCM), boxes with 30 fragments, and frozen animation fix.',
        body: `**June 16, 2026** — shop and client patch.

## What's new

- **Loot roulette** in the shop: **4 MCM** per spin with fragments, boxes, and machines in the pool.
- Horizontal CS2-style animation when opening boxes and spinning the roulette.
- **Roulette boxes** grant **30 fragments** (shop surprise boxes still grant 3).

## Fixes

- Reward roulette no longer freezes at the end of a spin (Web Animations API).
- Removed duplicate purchase sound when opening boxes or roulette.
- Roulette box results group 30 fragments by type instead of duplicate cards.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Рулетка наград, баланс и исправления анимации',
        excerpt:
          'Новая рулетка в магазине (4 MCM), боксы с 30 фрагментами и исправление зависшей анимации.',
        body: `**16 июня 2026** — патч магазина и клиента.

## Новое

- **Рулетка наград** в магазине: **4 MCM** за спин — фрагменты, боксы и машины в пуле.
- Горизонтальная анимация в стиле CS2 при открытии боксов и в рулетке.
- **Боксы рулетки** дают **30 фрагментов** (сюрприз-боксы в магазине — по-прежнему 3).

## Исправления

- Рулетка больше не зависает в конце спина (Web Animations API).
- Убран двойной звук покупки при открытии боксов/рулетки.
- Результат бокса группирует 30 фрагментов по типу.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
  {
    id: 'patch-hud-redesign-2026-06',
    slug: BULLETIN_SLUGS.hudRedesign2026,
    publishedAt: '2026-06-16T18:00:00.000Z',
    tagKey: 'news.tags.ui',
    section: 'patch',
    imageUrl: BULLETIN_IMAGES.alpha2021,
    copy: {
      es: {
        title: 'Renovación visual: interfaz HUD sci-fi y paneles transparentes',
        excerpt:
          'Nuevo marco HUD en dashboard, menús con cristal esmerilado, botones futuristas y login con borde eléctrico.',
        body: `**16 de junio de 2026** — el cliente web de **Cripto Machine** recibe su mayor renovación gráfica desde el lanzamiento público.

## Nuevo sistema HUD

- **Marcos sci-fi** con esquinas, rieles y acentos cyan/púrpura en header, panel principal y navegación.
- **Paneles y tarjetas semitransparentes** con blur de fondo: la red de partículas del simulador se ve a través de Granja, Tienda, Banco y Marketplace.
- **Botones HUD** con clip-path, brillo al hover y variantes para iconos y pestañas.
- **Tarjetas de máquinas, tienda y mercado** unificadas bajo el mismo lenguaje visual.

## Login y fondo

- Panel de acceso con **borde eléctrico** animado (modo alto rendimiento).
- Se conserva el fondo clásico del simulador: grid, scanlines, partículas y orbes cyan/púrpura.

## Rendimiento

- En **modo bajo rendimiento** se simplifican decoraciones, blur y animaciones del HUD sin perder legibilidad.

La economía y la lógica del juego no cambian: es una actualización puramente de interfaz para acercar la plataforma al estilo operativo del protocolo MCM.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.es,
      },
      en: {
        title: 'Visual overhaul: sci-fi HUD and glass panels',
        excerpt:
          'New dashboard HUD frames, frosted-glass menus, futuristic buttons, and electric-border login.',
        body: `**June 16, 2026** — the **Cripto Machine** web client gets its biggest visual refresh since public launch.

## New HUD system

- **Sci-fi frames** with corners, rails, and cyan/purple accents on the header, main panel, and navigation.
- **Semi-transparent panels and cards** with background blur: the particle field shows through Farm, Shop, Bank, and Marketplace.
- **HUD buttons** with clip-path, hover glow, and variants for icons and tabs.
- **Machine, shop, and market cards** unified under the same visual language.

## Login and background

- Sign-in panel with animated **electric border** (high-performance mode).
- Classic simulator background kept: grid, scanlines, particles, and cyan/purple orbs.

## Performance

- **Low-performance mode** simplifies HUD decorations, blur, and animations while keeping readability.

Game economy and logic are unchanged — this is a pure interface update to match the MCM protocol's operational look.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.en,
      },
      ru: {
        title: 'Визуальное обновление: sci-fi HUD и прозрачные панели',
        excerpt:
          'Новые HUD-рамки в дашборде, матовые меню, футуристические кнопки и электрическая рамка на экране входа.',
        body: `**16 июня 2026** — веб-клиент **Cripto Machine** получает крупнейшее визуальное обновление с публичного запуска.

## Новая система HUD

- **Sci-fi рамки** с углами, рельсами и акцентами cyan/фиолетовый в шапке, главной панели и навигации.
- **Полупрозрачные панели и карточки** с размытием фона: поле частиц видно сквозь Ферму, Магазин, Банк и Маркетплейс.
- **HUD-кнопки** с clip-path, свечением при наведении и вариантами для иконок и вкладок.
- **Карточки машин, магазина и рынка** приведены к единому визуальному языку.

## Вход и фон

- Панель входа с анимированной **электрической рамкой** (режим высокой производительности).
- Сохранён классический фон симулятора: сетка, scanlines, частицы и cyan/фиолетовые орбы.

## Производительность

- В **режиме низкой производительности** упрощаются декорации HUD, blur и анимации без потери читаемости.

Экономика и логика игры не меняются — это чисто интерфейсное обновление под операционный стиль протокола MCM.`,
        category: 'tech',
        sentiment: 'neutral',
        sourceUrl: 'https://criptomachine.com',
        author: AUTHOR.ru,
      },
    },
  },
];

const ALL_ENTRIES: BulletinEntry[] = [...ENTRIES, ...PATCH_ENTRIES];

export function isBulletinSlug(slug: string): boolean {
  const canonical = canonicalBulletinSlug(slug);
  return ALL_ENTRIES.some((e) => e.slug === canonical);
}

export function canonicalBulletinSlug(slug: string): string {
  return LEGACY_SLUG_REDIRECTS[slug] ?? slug;
}

export interface BulletinArticle extends CryptoNewsArticle {
  section: BulletinSection;
}

function resolveEntryImageUrl(entry: BulletinEntry, lang: BulletinLocale): string | undefined {
  if (entry.id === 'bulletin-creators-program-2026' && lang === 'ru') {
    return BULLETIN_IMAGES.creatorsProgram2026Ru;
  }
  return entry.imageUrl;
}

function mapBulletinEntry(entry: BulletinEntry, lang: BulletinLocale): BulletinArticle {
  const copy = entry.copy[lang];
  return {
    id: entry.id,
    slug: entry.slug,
    publishedAt: entry.publishedAt,
    editorial: true,
    imageUrl: resolveEntryImageUrl(entry, lang),
    section: entry.section ?? 'milestone',
    ...copy,
  };
}

function sortBulletinArticles(articles: BulletinArticle[]): BulletinArticle[] {
  return [...articles].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function getBulletinUpdateArticles(language: string): BulletinArticle[] {
  const lang = resolveBulletinLocale(language);
  return sortBulletinArticles(ALL_ENTRIES.map((entry) => mapBulletinEntry(entry, lang)));
}

export function getBulletinMilestoneArticles(language: string): BulletinArticle[] {
  return getBulletinUpdateArticles(language).filter((a) => a.section === 'milestone');
}

export function getBulletinPatchArticles(language: string): BulletinArticle[] {
  return getBulletinUpdateArticles(language).filter((a) => a.section === 'patch');
}

export function findBulletinUpdate(
  slug: string,
  language: string
): BulletinArticle | undefined {
  const canonical = canonicalBulletinSlug(slug);
  return getBulletinUpdateArticles(language).find((a) => a.slug === canonical);
}

export function bulletinTagKeyForSlug(slug: string): string {
  const canonical = canonicalBulletinSlug(slug);
  const entry = ALL_ENTRIES.find((e) => e.slug === canonical);
  return entry?.tagKey ?? 'news.tags.update';
}
