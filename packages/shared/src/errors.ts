const GENERIC = 'Chưa lưu được lúc này. Vui lòng thử lại.';

const NOT_OWNER = 'Không tìm thấy hồ sơ hoặc bạn không có quyền sửa.';
const TOO_LONG = 'Nội dung quá dài.';
const ONSET = 'Ngày khởi phát phải từ 01/01/1900 đến hôm nay.';

const GONE = 'Mục này không còn. Vui lòng tải lại trang.';

const MESSAGES: Record<string, string> = {
  NOT_PROFILE_OWNER: NOT_OWNER,
  PROFILE_NOT_FOUND: NOT_OWNER,
  RECORD_NOT_FOUND: GONE,
  RECORD_LOCKED: 'Mục do bác sĩ ghi, không sửa hay xóa được.',
  SELF_PROFILE_LOCKED: 'Không xóa được hồ sơ của chính bạn.',
  TEXT_TOO_LONG: TOO_LONG,
  FULL_NAME_TOO_LONG: TOO_LONG,
  FULL_NAME_REQUIRED: 'Vui lòng nhập họ và tên.',
  MEASURE_OUT_OF_RANGE: 'Chiều cao từ 30 đến 250 cm, cân nặng từ 0,5 đến 300 kg.',
  ONSET_DATE_IN_FUTURE: ONSET,
  ONSET_DATE_TOO_EARLY: ONSET,
  INGREDIENT_NOT_FOUND: 'Hoạt chất không còn trong danh sách. Vui lòng tải lại trang.',
  MEMBER_EMAIL_NOT_FOUND: 'Không có tài khoản bệnh nhân nào đã xác nhận email này.',
  MEMBER_IS_OWNER: 'Đây là email của chính bạn.',
  MEMBER_ALREADY_LINKED: 'Người này đã được mời hoặc đã liên kết.',
  INVITATION_NOT_FOUND: 'Lời mời không còn hiệu lực.',
  SHARE_LINK_NOT_FOUND: 'Không tìm thấy liên kết chia sẻ.',
  NOT_ALLOWED: 'Vai trò của bạn không thực hiện được việc này.',
  NOT_ADMIN: 'Chỉ quản trị viên thực hiện được việc này.',
  INVALID_ROLE: 'Vai trò không hợp lệ.',
  EMAIL_REQUIRED: 'Vui lòng nhập email.',
  EMAIL_ALREADY_REGISTERED: 'Email này đã có tài khoản.',
  INVITATION_ALREADY_SENT: 'Email này đang có lời mời còn hiệu lực.',
  DOCTOR_NOT_FOUND: GONE,
  LICENSE_NUMBER_TAKEN: 'Số chứng chỉ hành nghề này đã dùng cho bác sĩ khác.',
  FORBIDDEN_COLUMN: 'Bạn chỉ sửa được một số thông tin của chính mình.',
  SLOT_IN_PAST: 'Khung giờ này đã qua. Vui lòng chọn giờ khác.',
  SLOT_TOO_FAR: 'Chỉ đặt được lịch trong vòng 30 ngày tới.',
  SLOT_INVALID: 'Khung giờ không còn đúng với lịch làm việc. Vui lòng chọn lại.',
  SLOT_ON_LEAVE: 'Bác sĩ nghỉ vào ngày này. Vui lòng chọn ngày khác.',
  SLOT_FULL: 'Khung giờ vừa hết chỗ, vui lòng chọn giờ khác.',
  DOCTOR_INACTIVE: 'Bác sĩ này hiện không nhận lịch khám.',
  DUPLICATE_DOCTOR_SAME_DAY: 'Hồ sơ này đã có lịch khám với bác sĩ này trong ngày.',
  DUPLICATE_TIME_SLOT: 'Hồ sơ này đã có lịch khám khác trùng giờ.',
  BOOKING_CODE_GENERATION_FAILED: GENERIC,
  SYMPTOMS_NOTE_TOO_LONG: 'Ghi chú triệu chứng tối đa 500 ký tự.',
  APPOINTMENT_NOT_FOUND: GONE,
  INVALID_TRANSITION: 'Lịch khám đã đổi trạng thái, vui lòng tải lại trang.',
  CANCEL_REASON_REQUIRED: 'Vui lòng nhập lý do hủy.',
  CANCEL_TOO_LATE: 'Chỉ hủy được khi còn hơn 2 giờ tới giờ hẹn. Vui lòng liên hệ lễ tân.',
  BOOKING_NOT_FOUND: 'Không tìm thấy mã phiếu khám này.',
  CHECK_IN_WRONG_DATE: 'Mã phiếu này không phải của hôm nay.',
  NOT_TREATING_DOCTOR: 'Bạn không phải bác sĩ phụ trách lịch khám này.',
  SCHEDULE_OVERLAP: 'Ca làm việc này chồng giờ với một ca khác của bác sĩ.',
  SCHEDULE_NOT_FOUND: GONE,
  SCHEDULE_MAX_BELOW_BOOKED: 'Không thể giảm số bệnh nhân mỗi khung giờ xuống dưới số đã đặt.',
  SCHEDULE_CHANGE_BREAKS_BOOKING: 'Đổi giờ này sẽ làm lịch đã đặt rơi ra ngoài ca làm việc.',
  EXCEPTION_CONFLICTS_WITH_BOOKINGS: 'Khoảng nghỉ này đang có lịch đã xác nhận.',
  EXCEPTION_NOT_FOUND: GONE,
  ALLERGEN_REQUIRED: 'Chọn hoạt chất hoặc nhập mô tả.',
  CONDITION_REQUIRED: 'Chọn mã bệnh hoặc nhập tên bệnh.',
  VITAL_SIGN_OUT_OF_RANGE: 'Có sinh hiệu nằm ngoài khoảng cho phép.',
  BLOOD_PRESSURE_INVALID: 'Huyết áp tâm thu phải lớn hơn tâm trương.',
  ICD10_CODE_NOT_FOUND: 'Mã bệnh không còn trong danh mục. Vui lòng chọn lại.',
  ICD10_NOT_PRIMARY: 'Mã bệnh này không được dùng làm chẩn đoán chính.',
  ICD10_DUPLICATE: 'Một mã bệnh không thể vừa là chẩn đoán chính vừa là bệnh kèm theo.',
  TOO_MANY_CODES: 'Tối đa 20 bệnh kèm theo.',
  RE_EXAM_DATE_TOO_EARLY: 'Ngày tái khám không được trước ngày khám.',
  ENCOUNTER_NOT_FOUND: 'Không tìm thấy bệnh án của lịch khám này.',
  ENCOUNTER_NOT_OPEN: 'Ca khám này đã đóng, không sửa được nữa.',
  RECORD_SIGNED: 'Bệnh án đã ký, không sửa được nữa.',
  DELETION_ALREADY_REQUESTED: 'Bạn đã gửi yêu cầu xóa tài khoản rồi.',
  DELETION_REQUEST_NOT_FOUND: 'Yêu cầu này không còn chờ xử lý.',
  DELETION_VISIT_IN_PROGRESS: 'Người này đang có lần khám chưa xong. Hoàn tất hoặc hủy lần khám đó rồi thử lại.',
};

export function errorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  return (typeof message === 'string' && Object.hasOwn(MESSAGES, message) && MESSAGES[message]) || GENERIC;
}
