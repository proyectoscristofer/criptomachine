import i18n from '../i18n';
import { isSupabaseConfigured } from '../config/supabase';
import { supabaseCallable } from '../utils/supabaseCallable';

export interface CreatorApplicationInput {
  email: string;
  telegram: string;
  youtubeChannel: string;
  tiktokChannel: string;
  pitch: string;
}

export interface CreatorApplicationResult {
  success: boolean;
  message?: string;
  error?: string;
}

export async function submitCreatorApplication(
  input: CreatorApplicationInput
): Promise<CreatorApplicationResult> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error: i18n.t('landing.creators.form.errors.unavailable'),
    };
  }

  try {
    const fn = supabaseCallable<Record<string, unknown>, { success?: boolean; message?: string }>(
      null,
      'submitCreatorApplication'
    );
    const result = await fn({
      email: input.email.trim(),
      telegram: input.telegram.trim(),
      youtubeChannel: input.youtubeChannel.trim(),
      tiktokChannel: input.tiktokChannel.trim(),
      pitch: input.pitch.trim(),
      locale: i18n.language?.slice(0, 2) || 'es',
      website: '',
    });

    const data = result.data;
    if (data?.success) {
      return { success: true, message: i18n.t('landing.creators.form.success') };
    }
    return {
      success: false,
      error: i18n.t('landing.creators.form.errors.generic'),
    };
  } catch (error) {
    const { getCallableErrorMessage } = await import('../utils/functionErrors');
    return {
      success: false,
      error: getCallableErrorMessage(error, i18n.t('landing.creators.form.errors.generic')),
    };
  }
}
