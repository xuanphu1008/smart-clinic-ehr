export type Phase = 'booting' | 'choices' | 'login' | 'register' | 'checkEmail' | 'unlocking' | 'open' | 'closing';

export type PhaseEvent = 'noSession' | 'login' | 'register' | 'dismiss' | 'sent' | 'signedIn' | 'opened' | 'logout' | 'closed';

const TRANSITIONS: Record<Phase, Partial<Record<PhaseEvent, Phase>>> = {
  booting: { noSession: 'choices', signedIn: 'unlocking' },
  choices: { login: 'login', register: 'register' },
  login: { register: 'register', dismiss: 'choices', signedIn: 'unlocking' },
  register: { login: 'login', dismiss: 'choices', sent: 'checkEmail' },
  checkEmail: { login: 'login', dismiss: 'choices' },
  unlocking: { opened: 'open' },
  open: { logout: 'closing' },
  closing: { closed: 'choices' },
};

export function nextPhase(phase: Phase, event: PhaseEvent): Phase {
  return TRANSITIONS[phase][event] ?? phase;
}
