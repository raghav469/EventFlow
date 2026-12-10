import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, CheckCircle2 } from 'lucide-react';

export default function QRCodeTicket({ registration, event }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    const payload = JSON.stringify({
      code: registration.registrationCode,
      event: event.title,
      ticket: registration.ticketCategoryName,
      name: registration.participantName,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 2 }).then(setQrDataUrl);
  }, [registration, event]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${registration.registrationCode}-ticket.png`;
    link.click();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-lg mx-auto text-center shadow-sm">
      <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-7 h-7" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Registration Confirmed!</h2>
      <p className="text-slate-600 mt-1 text-sm">
        A confirmation email has been sent to{' '}
        <span className="font-medium text-slate-800">{registration.participantEmail || 'your email'}</span>.
      </p>

      <div className="mt-6 bg-slate-50 rounded-xl p-4 text-left space-y-2 border border-slate-200 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Registration ID</span>
          <span className="font-mono font-bold text-indigo-600">{registration.registrationCode}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Event</span>
          <span className="font-medium text-slate-900">{event.title}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Ticket Category</span>
          <span className="font-medium text-slate-900">{registration.ticketCategoryName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Participant</span>
          <span className="font-medium text-slate-900">{registration.participantName}</span>
        </div>
      </div>

      {qrDataUrl && (
        <div className="mt-6 flex flex-col items-center">
          <img
            src={qrDataUrl}
            alt="Ticket QR Code"
            className="w-44 h-44 border border-slate-200 rounded-xl p-2 bg-white"
          />
          <button
            type="button"
            onClick={handleDownload}
            className="mt-4 inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            <Download className="w-4 h-4" />
            Download QR Ticket
          </button>
        </div>
      )}
    </div>
  );
}
