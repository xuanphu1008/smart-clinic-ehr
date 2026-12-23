const FIRST_STEP = ['fullName', 'email', 'phone'];

export type Step = 1 | 2;

export function errorsOfStep<T extends object>(errors: T, step: Step): Partial<T> {
  return Object.fromEntries(Object.entries(errors).filter(([name]) => FIRST_STEP.includes(name) === (step === 1))) as Partial<T>;
}

export function firstStepWithError(errors: object): Step {
  return Object.keys(errors).some((name) => FIRST_STEP.includes(name)) ? 1 : 2;
}
