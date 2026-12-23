export type Phase = 'booting' | 'choices' | 'login' | 'register' | 'checkEmail' | 'open';

export type PhaseEvent = 'noSession' | 'login' | 'register' | 'dismiss' | 'sent' | 'signedIn' | 'logout';

const TRANSITIONS: Record<Phase, Partial<Record<PhaseEvent, Phase>>> = {
  booting: { noSession: 'choices', signedIn: 'open' },
  choices: { login: 'login', register: 'register', signedIn: 'open' },
  login: { register: 'register', dismiss: 'choices', signedIn: 'open' },
  register: { login: 'login', dismiss: 'choices', sent: 'checkEmail' },
  checkEmail: { login: 'login', dismiss: 'choices' },
  open: { logout: 'choices' },
};

export function nextPhase(phase: Phase, event: PhaseEvent): Phase {
  return TRANSITIONS[phase][event] ?? phase;
}
