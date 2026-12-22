"use client";

import { QRCodeSVG } from "qrcode.react";

const QR_TITLE = "Mã QR của phiếu khám";

export function BookingCodeQr({ bookingCode }: { bookingCode: string }) {
  return (
    <QRCodeSVG
      value={bookingCode}
      title={QR_TITLE}
      size={208}
      level="M"
      marginSize={4}
      bgColor="#ffffff"
      fgColor="#000000"
      className="h-auto max-w-full"
    />
  );
}
