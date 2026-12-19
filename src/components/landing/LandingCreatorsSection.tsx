import { useTranslation } from 'react-i18next';
import { BULLETIN_IMAGES } from '../../config/bulletinImages';
import { CreatorApplicationForm } from './CreatorApplicationForm';

const BENEFIT_KEYS = ['earlyAccess', 'referral', 'assets', 'visibility'] as const;
const STEP_KEYS = ['apply', 'review', 'kit', 'publish'] as const;

export function LandingCreatorsSection() {
  const { t, i18n } = useTranslation();
  const promoSrc = i18n.language.startsWith('ru')
    ? BULLETIN_IMAGES.creatorsProgram2026Ru
    : BULLETIN_IMAGES.creatorsProgram2026;

  return (
    <section
      id="creadores"
      className="mcm-landing-section mcm-landing-creators"
      aria-labelledby="landing-creators-title"
    >
      <div className="mcm-landing-creators-glow" aria-hidden />

      <figure className="mcm-landing-creators-promo">
        <img
          src={promoSrc}
          alt={t('landing.creators.title')}
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
        />
      </figure>

      <div className="mcm-landing-section-head mcm-landing-creators-head">
        <div>
          <p className="mcm-landing-section-label mcm-landing-creators-label">
            {t('landing.creators.label')}
          </p>
          <h2 id="landing-creators-title" className="mcm-landing-section-title">
            {t('landing.creators.title')}
          </h2>
          <p className="mcm-landing-section-intro mcm-landing-creators-intro">
            {t('landing.creators.intro')}
          </p>
        </div>
      </div>

      <div className="mcm-landing-creators-benefits" aria-labelledby="landing-creators-benefits-title">
        <h3 id="landing-creators-benefits-title" className="mcm-landing-creators-subtitle">
          {t('landing.creators.benefitsTitle')}
        </h3>
        <ul className="mcm-landing-creators-benefit-grid">
          {BENEFIT_KEYS.map((key) => (
            <li key={key} className="mcm-landing-creators-benefit-card">
              <span className="mcm-landing-creators-benefit-icon" aria-hidden>
                {t(`landing.creators.benefits.${key}.icon`)}
              </span>
              <h4>{t(`landing.creators.benefits.${key}.title`)}</h4>
              <p>{t(`landing.creators.benefits.${key}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mcm-landing-creators-steps" aria-labelledby="landing-creators-steps-title">
        <h3 id="landing-creators-steps-title" className="mcm-landing-creators-subtitle">
          {t('landing.creators.howTitle')}
        </h3>
        <ol className="mcm-landing-creators-step-list">
          {STEP_KEYS.map((key, index) => (
            <li key={key} className="mcm-landing-creators-step">
              <span className="mcm-landing-creators-step-num" aria-hidden>
                {index + 1}
              </span>
              <div>
                <h4>{t(`landing.creators.steps.${key}.title`)}</h4>
                <p>{t(`landing.creators.steps.${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <aside className="mcm-landing-creators-apply">
        <h3>{t('landing.creators.applyTitle')}</h3>
        <p>{t('landing.creators.applyBody')}</p>
        <ul className="mcm-landing-creators-requirements">
          {(t('landing.creators.requirements', { returnObjects: true }) as string[]).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <p className="mcm-landing-creators-monetization">{t('landing.creators.monetization')}</p>

        <CreatorApplicationForm />
      </aside>
    </section>
  );
}
