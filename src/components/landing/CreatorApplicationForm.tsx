import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  submitCreatorApplication,
  type CreatorApplicationInput,
} from '../../services/creatorApplicationService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MIN_PITCH = 20;

type FormErrors = Partial<Record<keyof CreatorApplicationInput, string>>;

function validateForm(values: CreatorApplicationInput, t: (key: string) => string): FormErrors {
  const errors: FormErrors = {};
  const email = values.email.trim();
  const telegram = values.telegram.trim();
  const youtube = values.youtubeChannel.trim();
  const tiktok = values.tiktokChannel.trim();
  const pitch = values.pitch.trim();

  if (!email) errors.email = t('landing.creators.form.errors.emailRequired');
  else if (!EMAIL_RE.test(email)) errors.email = t('landing.creators.form.errors.emailInvalid');

  if (!telegram) errors.telegram = t('landing.creators.form.errors.telegramRequired');
  else if (telegram.length < 3) errors.telegram = t('landing.creators.form.errors.telegramInvalid');

  if (!youtube && !tiktok) {
    errors.youtubeChannel = t('landing.creators.form.errors.channelRequired');
    errors.tiktokChannel = t('landing.creators.form.errors.channelRequired');
  }

  if (!pitch) errors.pitch = t('landing.creators.form.errors.pitchRequired');
  else if (pitch.length < MIN_PITCH) errors.pitch = t('landing.creators.form.errors.pitchTooShort');

  return errors;
}

const EMPTY_FORM: CreatorApplicationInput = {
  email: '',
  telegram: '',
  youtubeChannel: '',
  tiktokChannel: '',
  pitch: '',
};

export function CreatorApplicationForm() {
  const { t } = useTranslation();
  const [values, setValues] = useState<CreatorApplicationInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pitchCount = values.pitch.length;
  const pitchMin = MIN_PITCH;

  const fieldClass = (key: keyof CreatorApplicationInput) =>
    `mcm-landing-creators-input${errors[key] ? ' mcm-landing-creators-input--error' : ''}`;

  const updateField = (key: keyof CreatorApplicationInput, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateForm(values, t);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    const result = await submitCreatorApplication(values);
    setSubmitting(false);

    if (result.success) {
      setSubmitted(true);
      setValues(EMPTY_FORM);
      setErrors({});
      return;
    }

    setSubmitError(result.error ?? t('landing.creators.form.errors.generic'));
  };

  const successMessage = useMemo(() => t('landing.creators.form.success'), [t]);

  if (submitted) {
    return (
      <div className="mcm-landing-creators-form-success" role="status">
        <p className="mcm-landing-creators-form-success-title">{successMessage}</p>
        <button
          type="button"
          className="mcm-landing-hero-secondary mcm-landing-creators-form-reset"
          onClick={() => setSubmitted(false)}
        >
          {t('landing.creators.form.sendAnother')}
        </button>
      </div>
    );
  }

  return (
    <form className="mcm-landing-creators-form" onSubmit={handleSubmit} noValidate>
      <div className="mcm-landing-creators-form-grid">
        <label className="mcm-landing-creators-field">
          <span>{t('landing.creators.form.email')}</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            className={fieldClass('email')}
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder={t('landing.creators.form.emailPlaceholder')}
          />
          {errors.email && <em className="mcm-landing-creators-field-error">{errors.email}</em>}
        </label>

        <label className="mcm-landing-creators-field">
          <span>{t('landing.creators.form.telegram')}</span>
          <input
            type="text"
            name="telegram"
            autoComplete="off"
            className={fieldClass('telegram')}
            value={values.telegram}
            onChange={(e) => updateField('telegram', e.target.value)}
            placeholder={t('landing.creators.form.telegramPlaceholder')}
          />
          {errors.telegram && (
            <em className="mcm-landing-creators-field-error">{errors.telegram}</em>
          )}
        </label>

        <label className="mcm-landing-creators-field">
          <span>{t('landing.creators.form.youtube')}</span>
          <input
            type="text"
            name="youtubeChannel"
            autoComplete="off"
            className={fieldClass('youtubeChannel')}
            value={values.youtubeChannel}
            onChange={(e) => updateField('youtubeChannel', e.target.value)}
            placeholder={t('landing.creators.form.youtubePlaceholder')}
          />
          {errors.youtubeChannel && (
            <em className="mcm-landing-creators-field-error">{errors.youtubeChannel}</em>
          )}
        </label>

        <label className="mcm-landing-creators-field">
          <span>{t('landing.creators.form.tiktok')}</span>
          <input
            type="text"
            name="tiktokChannel"
            autoComplete="off"
            className={fieldClass('tiktokChannel')}
            value={values.tiktokChannel}
            onChange={(e) => updateField('tiktokChannel', e.target.value)}
            placeholder={t('landing.creators.form.tiktokPlaceholder')}
          />
          {errors.tiktokChannel && (
            <em className="mcm-landing-creators-field-error">{errors.tiktokChannel}</em>
          )}
        </label>
      </div>

      <label className="mcm-landing-creators-field mcm-landing-creators-field--full">
        <span>{t('landing.creators.form.pitch')}</span>
        <textarea
          name="pitch"
          rows={5}
          className={`${fieldClass('pitch')} mcm-landing-creators-textarea`}
          value={values.pitch}
          onChange={(e) => updateField('pitch', e.target.value)}
          placeholder={t('landing.creators.form.pitchPlaceholder')}
          maxLength={2000}
        />
        <span className="mcm-landing-creators-pitch-count">
          {pitchCount}/{pitchMin}+
        </span>
        {errors.pitch && <em className="mcm-landing-creators-field-error">{errors.pitch}</em>}
      </label>

      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="mcm-landing-creators-honeypot"
        aria-hidden
      />

      {submitError && (
        <p className="mcm-landing-creators-form-error" role="alert">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        className="mcm-landing-play-btn mcm-landing-creators-apply-btn"
        disabled={submitting}
      >
        {submitting ? t('landing.creators.form.submitting') : `${t('landing.creators.applyButton')} →`}
      </button>
    </form>
  );
}
