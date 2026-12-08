import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Search, ArrowLeft, CheckCircle2, Building2, Calendar, Award } from 'lucide-react';
import api from '../../services/api';
import { Badge } from '../../components/ui/Badge';

export default function VerifyCertificatePage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(code || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const verifyCode = async (targetCode) => {
    if (!targetCode?.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.get(`/certificates/verify/${encodeURIComponent(targetCode.trim())}`);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Certificate could not be found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code) {
      setQuery(code);
      verifyCode(code);
    }
  }, [code]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/verify/${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="InternTrack Logo" className="h-10 w-10 rounded-lg object-contain bg-white border border-[#E2E8F0] p-0.5" />
            <div>
              <span className="font-bold text-base text-[#172554]">InternTrack</span>
              <span className="block text-[11px] text-[#64748B]">Credential Verification Portal</span>
            </div>
          </div>
          <Link to="/login" className="it-btn-secondary text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Portal Login</span>
          </Link>
        </div>

        <div className="it-card p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-[#172554]">
            <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
            <h1 className="text-lg font-bold">Verify Digital Certificate</h1>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Enter a Certificate ID (e.g., <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">CERT-2026-0001</code>) or Verification Code to confirm authenticity.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="CERT-2026-0001 or VER-..."
                className="it-input pl-9"
              />
            </div>
            <button type="submit" disabled={loading} className="it-btn-primary">
              {loading ? 'Verifying...' : 'Verify Credential'}
            </button>
          </form>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#DC2626]">Verification Failed</h3>
                <p className="text-xs text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          {result?.certificate && (
            <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2.5">
                  {result.valid ? (
                    <CheckCircle2 className="h-6 w-6 text-[#16A34A]" />
                  ) : (
                    <ShieldAlert className="h-6 w-6 text-[#DC2626]" />
                  )}
                  <div>
                    <h2 className="text-sm font-bold text-[#111827]">
                      {result.valid ? 'Authentic Verified Certificate' : 'Certificate Revoked'}
                    </h2>
                    <p className="text-xs text-[#64748B]">ID: {result.certificate.certificate_number}</p>
                  </div>
                </div>
                <Badge status={result.certificate.status} />
              </div>

              <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#64748B]">Recipient Name</dt>
                  <dd className="font-semibold text-[#111827] mt-0.5">{result.certificate.student_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B] flex items-center gap-1"><Building2 className="h-3 w-3" /> Issuing Organization</dt>
                  <dd className="font-semibold text-[#111827] mt-0.5">{result.certificate.company_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B] flex items-center gap-1"><Award className="h-3 w-3" /> Internship Domain</dt>
                  <dd className="font-semibold text-[#2563EB] mt-0.5">{result.certificate.internship_domain}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Duration</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">
                    {result.certificate.internship_duration} ({result.certificate.start_date} – {result.certificate.end_date})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B] flex items-center gap-1"><Calendar className="h-3 w-3" /> Issue Date</dt>
                  <dd className="font-medium text-[#111827] mt-0.5">{result.certificate.issue_date}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Verification Code</dt>
                  <dd className="font-mono text-xs font-semibold text-[#172554] mt-0.5">{result.certificate.verification_code}</dd>
                </div>
              </dl>

              {!result.valid && result.certificate.revoked_reason && (
                <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-[#DC2626]">
                  Reason: {result.certificate.revoked_reason}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
