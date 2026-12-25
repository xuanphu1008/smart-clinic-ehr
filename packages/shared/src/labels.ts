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

export const APPOINTMENT_STATUS_LABELS: Record<Enums['appointment_status'], string> = {
  PENDING: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đã check-in',
  IN_CONSULTATION: 'Đang khám',
  TESTING: 'Đang xét nghiệm',
  COMPLETED: 'Đã hoàn tất',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Không đến',
};

export const LAB_STATUS_LABELS: Record<Enums['lab_status'], string> = {
  ORDERED: 'Chờ kết quả',
  COMPLETED: 'Đã có kết quả',
  CANCELLED: 'Đã hủy',
};

export const MEAL_RELATION_LABELS: Record<Enums['meal_relation'], string> = {
  ANY: 'Không liên quan bữa ăn',
  BEFORE_MEAL: 'Trước ăn',
  AFTER_MEAL: 'Sau ăn',
};

export const WARNING_SEVERITY_LABELS: Record<Enums['warning_severity'], string> = {
  HIGH: 'Mức cao',
  MODERATE: 'Mức vừa',
  LOW: 'Mức nhẹ',
};

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  0: 'Chủ nhật',
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
};
