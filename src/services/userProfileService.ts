import type { TransactionResponse } from '../types';
import { isLocalSession } from '../config/devMode';
import { devGameApi } from '../dev/devGameStore';
import { resolveAuthUid } from '../utils/resolveAuthUid';
import { getFirestoreErrorMessage } from '../utils/firestoreErrors';
import { takeRegistrationPassword } from '../utils/registrationPasswordBridge';
import {
  validateBirthdate,
  validateNationality,
  validateNickname,
} from '../utils/profileValidation';

export async function saveUserProfile(
  payload: {
    nickname: string;
    birthdate: string;
    nationality: string;
  },
  _hintUid?: string
): Promise<TransactionResponse> {
  const nickErr = validateNickname(payload.nickname);
  const birthErr = validateBirthdate(payload.birthdate);
  const natErr = validateNationality(payload.nationality);
  const first = nickErr || birthErr || natErr;
  if (first) {
    return { success: false, message: first, error: first };
  }

  if (isLocalSession()) {
    return devGameApi.completeUserProfile(payload);
  }

  try {
    const { cloudFunctionsService } = await import('./cloudFunctionsService');
    const registrationPassword = takeRegistrationPassword();
    return cloudFunctionsService.completeUserProfile({
      nickname: payload.nickname.trim(),
      birthdate: payload.birthdate,
      nationality: payload.nationality,
      ...(registrationPassword ? { registrationPassword } : {}),
    });
  } catch (error) {
    const message = getFirestoreErrorMessage(error, 'No se pudo guardar el perfil');
    return { success: false, message, error: message };
  }
}

export async function markAreaTutorialSeen(
  areaId: string,
  hintUid?: string
): Promise<TransactionResponse> {
  if (isLocalSession()) {
    return devGameApi.markAreaTutorialSeen(areaId);
  }

  try {
    const uid = await resolveAuthUid(hintUid);
    const { db } = await import('../config/firebase');
    const { doc, updateDoc } = await import('firebase/firestore');

    await updateDoc(doc(db, 'users', uid), {
      [`tutorialAreasSeen.${areaId}`]: true,
      updatedAt: Date.now(),
    });

    return { success: true, message: 'Tutorial guardado' };
  } catch (error) {
    const message = getFirestoreErrorMessage(error, 'No se pudo guardar el tutorial');
    return { success: false, message, error: message };
  }
}

export async function markTutorialCompleted(_hintUid?: string): Promise<TransactionResponse> {
  if (isLocalSession()) {
    return devGameApi.completeTutorial();
  }

  try {
    const { cloudFunctionsService } = await import('./cloudFunctionsService');
    return cloudFunctionsService.completeTutorial();
  } catch (error) {
    const message = getFirestoreErrorMessage(error, 'No se pudo completar el tutorial');
    return { success: false, message, error: message };
  }
}
