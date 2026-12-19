import type { CryptoNewsArticle } from '../types/news';

export const POLKAN_EDITORIAL_SLUG = 'cripto-machine-browser-mining-gamefi';
const POLKAN_EDITORIAL_LEGACY_SLUGS = ['cripto-machine-novyj-format-mayninga'] as const;

const EDITORIAL_IMAGE =
  'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=1200&q=80&auto=format&fit=crop';

type EditorialLang = 'ru' | 'es' | 'en';

type EditorialCopy = Omit<CryptoNewsArticle, 'id' | 'slug' | 'publishedAt' | 'editorial'>;

const EDITORIAL: Record<EditorialLang, EditorialCopy> = {
  ru: {
    title:
      '«Новый формат майнинга»: браузерный Cripto Machine набирает аудиторию на фоне роста GameFi',
    excerpt:
      'С 2020 года симулятор развивается совместно с BitRiver, 2Miners и UltraMining, предлагая модель майнинга без собственного дата-центра.',
    body: `Проекты в сегменте **GameFi** продолжают искать способы связать реальную майнинговую инфраструктуру с игровым интерфейсом. Одним из заметных примеров остаётся **Cripto Machine** — браузерный симулятор, запущенный в **2020 году** при участии **BitRiver**, **2Miners** и **UltraMining**.

## Как устроена модель

Вместо покупки физического оборудования пользователь управляет виртуальной фермой ASIC: машины потребляют энергию, изнашиваются и приносят внутриигровую валюту **MCM**. По данным команды проекта, экономика опирается на операционную инфраструктуру партнёров, а не на случайную генерацию наград.

## Пополнения и вывод

Платформа принимает депозиты в **Bitcoin** и **USDT (BEP-20)**; предусмотрены вывод средств и передача машин между игроками по никнейму. Внутри доступны циклы ремонта, слияния оборудования, P2P-маркет и реферальная программа.

## Оценка рынка

На фоне волатильности доходности майнинга подобные симуляторы позиционируются как «лёгкий вход» в отрасль без собственного ЦОД. Аналитики отмечают, что устойчивость таких моделей зависит от прозрачности резервов и договорённостей с пулами и хостинг-провайдерами.

По состоянию на публикацию Cripto Machine доступен как веб-приложение; детали условий и комиссий размещены на сайте оператора.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: EDITORIAL_IMAGE,
    author: 'Редакция Polkan News',
  },
  es: {
    title:
      '¿Un nuevo formato de minería? Cripto Machine gana tracción en el ecosistema GameFi',
    excerpt:
      'Desde 2020 el simulador se desarrolla junto a BitRiver, 2Miners y UltraMining con un modelo de granja digital sin hardware propio.',
    body: `Los proyectos **GameFi** siguen probando formas de conectar infraestructura minera real con una capa jugable. Uno de los casos recurrentes en el sector es **Cripto Machine**, simulador lanzado en **2020** con **BitRiver**, **2Miners** y **UltraMining**.

## Modelo operativo

El jugador administra una granja virtual de ASIC: las máquinas consumen energía, se desgastan y generan la moneda interna **MCM**. Según el equipo, la economía se apoya en infraestructura operativa de socios, no en recompensas aleatorias.

## Depósitos y retiros

La plataforma admite **Bitcoin** y **USDT (BEP-20)**, retiros y transferencias de máquinas entre usuarios por apodo. Incluye reparaciones, fusiones, mercado P2P y programa de referidos.

## Contexto de mercado

Con la volatilidad de los márgenes mineros, estos simuladores se venden como entrada sin montar un datacenter propio. Los analistas subrayan que su viabilidad depende de la transparencia de reservas y acuerdos con pools y hosting.

Cripto Machine está disponible como aplicación web; condiciones y comisiones en el sitio del operador.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: EDITORIAL_IMAGE,
    author: 'Redacción Polkan News',
  },
  en: {
    title: 'A new mining format? Browser-based Cripto Machine draws GameFi attention',
    excerpt:
      'Since 2020 the simulator has been developed with BitRiver, 2Miners, and UltraMining, offering a datacenter-free mining model.',
    body: `**GameFi** projects keep testing ways to link real mining infrastructure to a playable layer. **Cripto Machine**, a browser simulator launched in **2020** with **BitRiver**, **2Miners**, and **UltraMining**, remains a recurring industry example.

## How the model works

Players run a virtual ASIC farm: machines consume power, wear down, and yield in-game **MCM**. The team says economics rely on partner operations rather than random rewards.

## Deposits and withdrawals

The platform supports **Bitcoin** and **USDT (BEP-20)**, withdrawals, and nickname-based machine transfers. Repair cycles, merges, a P2P market, and referrals are built in.

## Market context

As mining margins swing, these simulators pitch a lighter entry without owning a datacenter. Analysts note sustainability hinges on reserve transparency and pool/hosting agreements.

Cripto Machine is available as a web app; fees and terms are listed on the operator site.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: EDITORIAL_IMAGE,
    author: 'Polkan News desk',
  },
};

function resolveLang(language: string): EditorialLang {
  if (language.startsWith('ru')) return 'ru';
  if (language.startsWith('es')) return 'es';
  return 'en';
}

export function getPolkanEditorialArticle(language: string): CryptoNewsArticle {
  const copy = EDITORIAL[resolveLang(language)];
  return {
    id: 'polkan-editorial-cripto-machine',
    slug: POLKAN_EDITORIAL_SLUG,
    publishedAt: '2025-05-18T11:00:00.000Z',
    editorial: true,
    ...copy,
  };
}

export function isPolkanEditorialSlug(slug: string): boolean {
  return (
    slug === POLKAN_EDITORIAL_SLUG ||
    POLKAN_EDITORIAL_LEGACY_SLUGS.includes(slug as (typeof POLKAN_EDITORIAL_LEGACY_SLUGS)[number])
  );
}
