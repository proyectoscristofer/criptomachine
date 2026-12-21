import type { CryptoNewsArticle } from '../types/news';
import { ALLIANCE_STORAGE_IMAGES } from './newsStorageImages';

export const ECONOMY_UPDATE_SLUG = 'cripto-machine-economia-proxima-actualizacion-2026';

/** Imagen del CDN editorial (rack de ASIC) como cabecera de la noticia. */
const IMG = {
  operacion: ALLIANCE_STORAGE_IMAGES.operacion,
} as const;

type EconomyLang = 'ru' | 'es' | 'en';

type EconomyCopy = Omit<CryptoNewsArticle, 'id' | 'slug' | 'publishedAt' | 'editorial'>;

const ECONOMY: Record<EconomyLang, EconomyCopy> = {
  es: {
    title:
      'Próxima actualización: rebalanceo de la economía y nuevas reglas para ASIC',
    excerpt:
      'Cripto Machine prepara su mayor actualización económica: costes de energía dinámicos, comisiones revisadas y nuevos incentivos para máquinas de gama alta. El equipo adelanta qué cambiará y por qué.',
    body: `El equipo de **Cripto Machine** anuncia una **próxima actualización** centrada en la economía del juego. El objetivo: una economía más estable, predecible y competitiva, donde cada decisión —quedarse con una máquina, ampliar la granja o reinvertir— tenga un peso real.

## Qué cambia en la economía

La actualización toca los tres pilares que sostienen el simulador: **energía**, **comisiones** y **recompensas por máquina**.

### 1. Coste de energía dinámico

La tarifa de energía dejará de ser fija. Se introducirá un sistema de **franjas de consumo** por servidor: a mayor número de ASIC activos en una misma granja, mayor será el coste unitario de mantenerlos encendidos.

> **Idea clave:** el coste dinámico premia la eficiencia y desincentiva acumular decenas de máquinas apagadas o infrautilizadas. Quien optimice su granja verá mejores márgenes.

### 2. Comisiones revisadas en retiros y transferencias

Las comisiones de retiro y de transferencia de máquinas se recalibrarán. La nueva tabla separará claramente lo que cuesta mover el dinero del coste de la red subyacente, con **topes por nivel de jugador**.

### 3. Nuevos incentivos para ASIC de gama alta

Las máquinas de mayor producción recibirán un **bonus de eficiencia** cuando estén operando a plena capacidad durante ciclos consecutivos. Esto busca que la progresión no sea solo "comprar más", sino "operar mejor".

## Por qué ahora

La economía del juego se ha mantenido estable desde el lanzamiento, pero el crecimiento de la base de jugadores exige **reglas más finas**. Esta actualización no introduce una moneda nueva ni borra progreso: **rebalancea** lo existente para que el ritmo de juego siga siendo sostenible a largo plazo.

## Qué significa para el jugador

- **Menos incentivo** a la acumulación pasiva sin uso.
- **Más valor** a la gestión activa de energía y a la elección de hardware.
- **Sin reseteo**: saldos, máquinas y progreso se conservan íntegros.

## Fecha prevista

El equipo trabaja en el **despliegue gradual** de estos cambios. Las fechas exactas y el detalle de la tabla de comisiones se publicarán en el **próximo comunicado** dentro del propio juego y en el boletín.

Seguiremos informando. Mientras tanto, en **Cripto Machine** la pregunta deja de ser cuántas máquinas tienes, y empieza a ser **cómo las haces trabajar**.`,
    category: 'press',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Redacción Cripto Machine',
  },
  en: {
    title:
      'Upcoming update: economy rebalance and new rules for ASICs',
    excerpt:
      'Cripto Machine is preparing its biggest economy update yet: dynamic energy costs, revised fees, and new incentives for high-end machines. The team previews what changes and why.',
    body: `The **Cripto Machine** team announces an **upcoming update** focused on the game economy. The goal: a more stable, predictable and competitive economy, where every decision — keep a machine, expand the farm, or reinvest — carries real weight.

## What changes in the economy

The update touches the three pillars of the simulator: **energy**, **fees**, and **per-machine rewards**.

### 1. Dynamic energy cost

The energy rate will stop being flat. A **consumption-bracket** system per server is being introduced: the more ASICs running in one farm, the higher the unit cost to keep them on.

> **Key idea:** dynamic cost rewards efficiency and discourages hoarding dozens of idle or underused machines. Players who optimize their farm will see better margins.

### 2. Revised withdrawal and transfer fees

Withdrawal and machine-transfer fees will be recalibrated. The new schedule clearly separates what it costs to move money from the underlying network cost, with **caps by player tier**.

### 3. New incentives for high-end ASICs

Higher-output machines will earn an **efficiency bonus** when running at full capacity for consecutive cycles. The aim is to make progression about "operating better", not just "buying more".

## Why now

The game economy has been stable since launch, but a growing player base demands **finer rules**. This update does not add a new currency or wipe progress: it **rebalances** what exists so the game pace stays sustainable long-term.

## What it means for players

- **Less incentive** for passive hoarding.
- **More value** on active energy management and hardware choice.
- **No reset**: balances, machines and progress are fully preserved.

## Timeline

The team is working on a **gradual rollout**. Exact dates and the detailed fee schedule will be published in the **next announcement** in-game and in the newsletter.

Stay tuned. Meanwhile, in **Cripto Machine** the question is no longer how many machines you have — it is **how well you put them to work**.`,
    category: 'press',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Cripto Machine desk',
  },
  ru: {
    title:
      'Грядущее обновление: ребаланс экономики и новые правила для ASIC',
    excerpt:
      'Cripto Machine готовит крупнейшее экономическое обновление: динамические цены на энергию, пересмотренные комиссии и новые стимулы для машин высокого класса. Команда анонсирует, что изменится и почему.',
    body: `Команда **Cripto Machine** анонсирует **грядущее обновление**, сосредоточенное на экономике игры. Цель — более стабильная, предсказуемая и конкурентная экономика, где каждое решение — оставить машину, расширить ферму или реинвестировать — имеет реальный вес.

## Что меняется в экономике

Обновление затрагивает три опоры симулятора: **энергию**, **комиссии** и **награды за машины**.

### 1. Динамическая цена энергии

Тариф на энергию перестанет быть фиксированным. Вводится система **диапазонов потребления** на сервер: чем больше активных ASIC на одной ферме, тем выше удельная стоимость их содержания.

> **Ключевая идея:** динамическая цена поощряет эффективность и сдерживает складирование десятков простаивающих машин. Тот, кто оптимизирует ферму, увидит лучшую маржу.

### 2. Пересмотренные комиссии на вывод и переводы

Комиссии на вывод средств и передачу машин будут откалиброваны заново. Новая таблица чётко разделяет стоимость движения денег и затраты сети, с **лимитами по уровню игрока**.

### 3. Новые стимулы для ASIC высокого класса

Машины с большей производительностью получат **бонус эффективности** при работе на полную мощность несколько циклов подряд. Цель — чтобы прогресс был не «купи больше», а «управляй лучше».

## Почему сейчас

Экономика игры оставалась стабильной с запуска, но рост базы игроков требует **более точных правил**. Это обновление не вводит новую валюту и не стирает прогресс: оно **ребалансирует** существующее, чтобы темп игры оставался устойчивым в долгосрочной перспективе.

## Что это значит для игрока

- **Меньше стимула** к пассивному накоплению без использования.
- **Больше ценности** активному управлению энергией и выбору железа.
- **Без сброса**: балансы, машины и прогресс полностью сохраняются.

## Сроки

Команда работает над **постепенным развёртыванием**. Точные даты и детальная таблица комиссий будут опубликованы в **следующем анонсе** в игре и в бюллетене.

Следите за новостями. Тем временем в **Cripto Machine** вопрос уже не в том, сколько у тебя машин, а **насколько хорошо ты их используешь**.`,
    category: 'press',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: IMG.operacion,
    author: 'Редакция Cripto Machine',
  },
};

function resolveEconomyLang(language: string): EconomyLang {
  if (language.startsWith('ru')) return 'ru';
  if (language.startsWith('es')) return 'es';
  return 'en';
}

export function getEconomyUpdateArticle(language: string): CryptoNewsArticle {
  const copy = ECONOMY[resolveEconomyLang(language)];
  return {
    id: 'mcm-economy-update-editorial-2026',
    slug: ECONOMY_UPDATE_SLUG,
    publishedAt: '2026-12-19T10:00:00.000Z',
    editorial: true,
    featured: true,
    ...copy,
  };
}

export function isEconomyUpdateSlug(slug: string): boolean {
  return slug === ECONOMY_UPDATE_SLUG;
}