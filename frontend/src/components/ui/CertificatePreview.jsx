import { ShieldCheck } from 'lucide-react';

export function CertificatePreview({ certificate, qrDataUrl }) {
  if (!certificate) return null;

  return (
    <div className="bg-[#FCFDFD] border-4 border-[#172554] p-2 sm:p-3 rounded-lg shadow-sm">
      <div className="border border-[#2563EB] p-5 sm:p-8 relative">
        <div className="h-1.5 bg-[#172554] w-full absolute top-0 left-0" />

        <div className="text-center pt-2">
          <img src="/logo.png" alt="InternTrack Logo" className="mx-auto h-14 w-14 object-contain" />
          <p className="mt-2 text-xs font-bold tracking-[0.2em] text-[#172554] uppercase">
            {certificate.company_name}
          </p>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-wide text-[#172554]">
            CERTIFICATE OF COMPLETION
          </h2>
          <div className="mx-auto mt-2.5 h-0.5 w-44 bg-[#2563EB]" />

          <p className="mt-5 text-xs sm:text-sm text-[#64748B]">This is to proudly certify that</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-[#111827]">{certificate.student_name}</p>
          <p className="mt-2 text-xs sm:text-sm text-[#334155] max-w-lg mx-auto">
            has successfully completed an intensive <span className="font-semibold">{certificate.internship_duration}</span> corporate internship in
          </p>
          <p className="mt-1 text-base sm:text-lg font-bold text-[#2563EB]">{certificate.internship_domain}</p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Program Duration: {certificate.start_date} to {certificate.end_date} &bull; Issued on {certificate.issue_date}
          </p>
        </div>

        <div className="mt-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center min-w-[160px]">
            <div className="border-b border-slate-400 pb-1 mb-1.5 font-serif italic text-sm text-[#172554]">
              {certificate.signatory_name}
            </div>
            <p className="text-xs font-bold text-[#172554]">{certificate.signatory_name}</p>
            <p className="text-[11px] text-[#64748B]">{certificate.signatory_title}</p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-2.5 text-center">
            <p className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">Certificate ID</p>
            <p className="text-xs font-bold text-[#172554] mt-0.5">{certificate.certificate_number}</p>
            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#16A34A]">
              <ShieldCheck className="h-3 w-3" />
              <span>{certificate.status === 'revoked' ? 'REVOKED' : 'VERIFIED CREDENTIAL'}</span>
            </div>
          </div>

          <div className="text-center">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR verification code for ${certificate.certificate_number}`} className="h-20 w-20 mx-auto border border-[#E2E8F0] rounded" />
            ) : (
              <div className="h-20 w-20 mx-auto bg-slate-100 border border-[#E2E8F0] rounded flex items-center justify-center text-[10px] text-[#64748B]">
                QR Code
              </div>
            )}
            <p className="text-[10px] text-[#64748B] mt-1">Scan to verify</p>
          </div>
        </div>
      </div>
    </div>
  );
}
