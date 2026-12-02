export const CITIZEN_SESSION_INVALID_EVENT = 'dlh-citizen-session-invalid';

export function notifyCitizenSessionInvalid(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CITIZEN_SESSION_INVALID_EVENT));
  }
}
