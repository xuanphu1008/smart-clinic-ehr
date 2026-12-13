import type { Database } from './database.types';

type Enums = Database['public']['Enums'];

export const GENDER_LABELS: Record<Enums['gender'], string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

export const RELATIONSHIP_LABELS: Record<Enums['relationship'], string> = {
  self: 'Bản thân',
  child: 'Con',
  parent: 'Cha mẹ',
  spouse: 'Vợ/chồng',
  other: 'Khác',
};

export const BLOOD_TYPE_LABELS: Record<Enums['blood_type'], string> = {
  A_POS: 'A+',
  A_NEG: 'A-',
  B_POS: 'B+',
  B_NEG: 'B-',
  AB_POS: 'AB+',
  AB_NEG: 'AB-',
  O_POS: 'O+',
  O_NEG: 'O-',
  UNKNOWN: 'Chưa rõ',
};

export const SEVERITY_LABELS: Record<Enums['allergy_severity'], string> = {
  MILD: 'Nhẹ',
  MODERATE: 'Vừa',
  SEVERE: 'Nặng',
};
