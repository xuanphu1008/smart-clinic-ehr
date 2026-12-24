import type { Allergy } from '@smart-clinic/shared';

const RANK: Record<NonNullable<Allergy['severity']>, number> = { SEVERE: 0, MODERATE: 1, MILD: 3 };
const UNKNOWN_RANK = 2;

const rankOf = ({ severity }: Allergy) => (severity ? RANK[severity] : UNKNOWN_RANK);

export const bySeverity = (allergies: Allergy[]) => [...allergies].sort((a, b) => rankOf(a) - rankOf(b));
