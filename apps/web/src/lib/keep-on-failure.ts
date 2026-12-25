import { unstable_rethrow } from "next/navigation";

const NOT_SENT = "Không nhận được phản hồi từ máy chủ. Kiểm tra kết nối rồi thử lại.";

export function keepOnFailure<S extends { message: string }, P>(action: (previous: S, payload: P) => Promise<S>) {
  return async (previous: S, payload: P): Promise<S> => {
    try {
      return await action(previous, payload);
    } catch (error) {
      unstable_rethrow(error);
      return { ...previous, message: NOT_SENT, errors: {}, saved: false };
    }
  };
}

export const keepTyped = (event: React.FormEvent<HTMLFormElement>) => event.preventDefault();
