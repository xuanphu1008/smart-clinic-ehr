const GENERIC = 'Chưa lưu được lúc này. Vui lòng thử lại.';

const NOT_OWNER = 'Không tìm thấy hồ sơ hoặc bạn không có quyền sửa.';
const TOO_LONG = 'Nội dung quá dài.';
const ONSET = 'Ngày khởi phát phải từ 01/01/1900 đến hôm nay.';

const MESSAGES: Record<string, string> = {
  NOT_PROFILE_OWNER: NOT_OWNER,
  PROFILE_NOT_FOUND: NOT_OWNER,
  RECORD_NOT_FOUND: 'Mục này không còn. Vui lòng tải lại trang.',
  RECORD_LOCKED: 'Mục do bác sĩ ghi, không sửa hay xóa được.',
  SELF_PROFILE_LOCKED: 'Không xóa được hồ sơ của chính bạn.',
  TEXT_TOO_LONG: TOO_LONG,
  FULL_NAME_TOO_LONG: TOO_LONG,
  MEASURE_OUT_OF_RANGE: 'Chiều cao từ 30 đến 250 cm, cân nặng từ 0,5 đến 300 kg.',
  ONSET_DATE_IN_FUTURE: ONSET,
  ONSET_DATE_TOO_EARLY: ONSET,
  INGREDIENT_NOT_FOUND: 'Hoạt chất không còn trong danh sách. Vui lòng tải lại trang.',
  MEMBER_EMAIL_NOT_FOUND: 'Không có tài khoản bệnh nhân nào đã xác nhận email này.',
  MEMBER_IS_OWNER: 'Đây là email của chính bạn.',
  MEMBER_ALREADY_LINKED: 'Người này đã được mời hoặc đã liên kết.',
  INVITATION_NOT_FOUND: 'Lời mời không còn hiệu lực.',
  SHARE_LINK_NOT_FOUND: 'Không tìm thấy liên kết chia sẻ.',
};

export function errorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  return (typeof message === 'string' && Object.hasOwn(MESSAGES, message) && MESSAGES[message]) || GENERIC;
}
