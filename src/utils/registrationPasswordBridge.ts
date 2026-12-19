const STORAGE_KEY = 'mcm-registration-password';

/** Guarda la contraseña solo durante el flujo registro → completar perfil (sessionStorage). */
export function stashRegistrationPassword(password: string): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(STORAGE_KEY, password);
}

/** Lee y borra la contraseña en memoria de sesión (un solo uso). */
export function takeRegistrationPassword(): string | undefined {
  if (typeof sessionStorage === 'undefined') return undefined;
  const value = sessionStorage.getItem(STORAGE_KEY)?.trim();
  sessionStorage.removeItem(STORAGE_KEY);
  return value || undefined;
}
