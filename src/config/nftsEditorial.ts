import type { CryptoNewsArticle } from '../types/news';

export const MCM_COLLABORATORS = ['BitRiver', '2Miners', 'UltraMining'] as const;

export const MCM_EDITORIAL_SLUG = 'cripto-machine-new-mining-format';
const MCM_EDITORIAL_LEGACY_SLUGS = ['cripto-machine-nueva-forma-de-minar'] as const;

const EDITORIAL_IMAGE =
  'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&q=80&auto=format&fit=crop';

type EditorialLang = 'en' | 'ru';

type EditorialCopy = Omit<CryptoNewsArticle, 'id' | 'slug' | 'publishedAt' | 'editorial'>;

const EDITORIAL: Record<EditorialLang, EditorialCopy> = {
  en: {
    title: 'Browser mining simulators gain traction as GameFi explores real hashrate models',
    excerpt:
      'Since 2020 Cripto Machine has been developed with BitRiver, 2Miners, and UltraMining, offering a datacenter-free entry into mining economics.',
    body: `**GameFi** projects continue testing ways to connect real mining infrastructure with a playable layer. **Cripto Machine**, a browser simulator launched in **2020** with **BitRiver**, **2Miners**, and **UltraMining**, remains a recurring example in the sector.

## How the model works

Players run a virtual ASIC farm: machines consume power, wear down, and yield in-game **MCM**. The team says economics rely on partner operations rather than random rewards.

## Deposits and withdrawals

The platform supports **Bitcoin** and **USDT (BEP-20)**, withdrawals, and nickname-based machine transfers. Repair cycles, merges, a P2P market, and referrals are built in.

## Market context

With volatile mining margins, these simulators are positioned as a lightweight entry without building a private datacenter. Analysts note that sustainability depends on reserve transparency and agreements with pools and hosting providers.

Cripto Machine is available as a web application; terms and fees are listed on the operator site.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: EDITORIAL_IMAGE,
    author: 'NFTS Editorial',
  },
  ru: {
    title:
      'Браузерные симуляторы майнинга набирают обороты на фоне экспериментов GameFi с реальным хешрейтом',
    excerpt:
      'С 2020 года Cripto Machine развивается совместно с BitRiver, 2Miners и UltraMining, предлагая модель без собственного дата-центра.',
    body: `Проекты **GameFi** продолжают искать способы связать реальную майнинговую инфраструктуру с игровым интерфейсом. Одним из заметных примеров остаётся **Cripto Machine** — браузерный симулятор, запущенный в **2020 году** при участии **BitRiver**, **2Miners** и **UltraMining**.

## Как устроена модель

Вместо покупки физического оборудования пользователь управляет виртуальной фермой ASIC: машины потребляют энергию, изнашиваются и приносят внутриигровую валюту **MCM**. По данным команды, экономика опирается на операционную инфраструктуру партнёров, а не на случайную генерацию наград.

## Пополнения и вывод

Платформа принимает депозиты в **Bitcoin** и **USDT (BEP-20)**; предусмотрены вывод средств и передача машин между игроками по никнейму. Внутри доступны циклы ремонта, слияния оборудования, P2P-маркет и реферальная программа.

## Оценка рынка

На фоне волатильности доходности майнинга подобные симуляторы позиционируются как «лёгкий вход» в отрасль без собственного ЦОД. Аналитики отмечают, что устойчивость таких моделей зависит от прозрачности резервов и договорённостей с пулами и хостинг-провайдерами.

Cripto Machine доступен как веб-приложение; детали условий и комиссий размещены на сайте оператора.`,
    category: 'tech',
    sentiment: 'neutral',
    sourceUrl: 'https://criptomachine.com',
    imageUrl: EDITORIAL_IMAGE,
    author: 'Редакция NFTS',
  },
};

export function getMcmEditorialArticle(language: string): CryptoNewsArticle {
  const lang: EditorialLang = language.startsWith('ru') ? 'ru' : 'en';
  const copy = EDITORIAL[lang];
  return {
    id: 'mcm-editorial-cripto-machine',
    slug: MCM_EDITORIAL_SLUG,
    publishedAt: '2020-06-01T12:00:00.000Z',
    editorial: true,
    ...copy,
  };
}

export function isMcmEditorialSlug(slug: string): boolean {
  return (
    slug === MCM_EDITORIAL_SLUG ||
    MCM_EDITORIAL_LEGACY_SLUGS.includes(slug as (typeof MCM_EDITORIAL_LEGACY_SLUGS)[number])
  );
}
