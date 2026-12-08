const express = require('express');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const { queryOne, queryAll, execute, withTransaction } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { certificateIssueSchema } = require('../validators/schemas');
const { generateCertificatePDF } = require('../services/certificatePdfService');
const { logAudit } = require('../utils/audit');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// PUBLIC: GET /api/certificates/verify/:code
router.get('/verify/:code', async (req, res) => {
  const { code } = req.params;
  const cert = await queryOne(
    `SELECT certificate_number, student_name, company_name, internship_domain,
            internship_duration, start_date, end_date, issue_date, status, verification_code, revoked_reason
     FROM certificates
     WHERE verification_code = ? OR certificate_number = ?`,
    [code, code]
  );

  if (!cert) {
    return res.status(404).json({ valid: false, error: 'Certificate record not found' });
  }

  res.json({
    valid: cert.status === 'issued',
    certificate: {
      certificate_number: cert.certificate_number,
      student_name: cert.student_name,
      company_name: cert.company_name,
      internship_domain: cert.internship_domain,
      internship_duration: cert.internship_duration,
      start_date: cert.start_date,
      end_date: cert.end_date,
      issue_date: cert.issue_date,
      status: cert.status,
      verification_code: cert.verification_code,
      revoked_reason: cert.status === 'revoked' ? cert.revoked_reason : null
    }
  });
});

// GET /api/certificates
router.get('/', authenticate, async (req, res) => {
  if (req.user.role === 'student') {
    const certs = await queryAll(
      `SELECT c.*
       FROM certificates c
       JOIN student_internships si ON si.id = c.student_internship_id
       JOIN student_profiles sp ON sp.id = si.student_id
       WHERE sp.profile_id = ? AND c.status = 'issued'
       ORDER BY c.issue_date DESC`,
      [req.user.id]
    );
    return res.json({ data: certs });
  }

  if (req.user.role === 'admin') {
    const certs = await queryAll(`
      SELECT c.*, sp.student_code, p.email as student_email
      FROM certificates c
      JOIN student_internships si ON si.id = c.student_internship_id
      JOIN student_profiles sp ON sp.id = si.student_id
      JOIN profiles p ON p.id = sp.profile_id
      ORDER BY c.created_at DESC
    `);

    const pendingApprovals = (await queryAll(`
      SELECT si.id as student_internship_id, si.joining_date, si.completion_date, si.status,
             p.full_name as student_name, sp.student_code, ip.title as program_title,
             ip.domain, ip.duration_weeks, mp_p.full_name as mentor_name,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status = 'present') as present_days,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status IN ('present','absent','leave')) as applicable_days,
             (SELECT AVG(overall_score) FROM performance_evaluations pe WHERE pe.student_internship_id = si.id) as avg_score
      FROM student_internships si
      JOIN student_profiles sp ON sp.id = si.student_id
      JOIN profiles p ON p.id = sp.profile_id
      JOIN internship_programs ip ON ip.id = si.program_id
      LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
      LEFT JOIN profiles mp_p ON mp_p.id = mp.profile_id
      LEFT JOIN certificates c ON c.student_internship_id = si.id
      WHERE c.id IS NULL AND si.status IN ('active', 'pending_completion', 'completed')
      ORDER BY (si.status = 'pending_completion') DESC, p.full_name ASC
    `)).map((r) => {
      const present = Number(r.present_days || 0);
      const applicable = Number(r.applicable_days || 0);
      return {
        ...r,
        present_days: present,
        applicable_days: applicable,
        avg_score: r.avg_score ? Number(Number(r.avg_score).toFixed(2)) : null,
        attendance_pct: applicable > 0 ? Number(((present / applicable) * 100).toFixed(1)) : 0
      };
    });

    return res.json({
      data: certs,
      pendingApprovals,
      stats: {
        total: certs.length,
        issued: certs.filter((c) => c.status === 'issued').length,
        pending: pendingApprovals.filter((p) => p.status === 'pending_completion').length,
        revoked: certs.filter((c) => c.status === 'revoked').length
      }
    });
  }

  return res.status(403).json({ error: 'Access denied' });
});

// POST /api/certificates/issue
router.post('/issue', authenticate, authorize('admin'), validate(certificateIssueSchema), async (req, res) => {
  const { student_internship_id, signatory_name, signatory_title } = req.validated;

  const si = await queryOne(
    `SELECT si.*, sp.profile_id as student_profile_id, p.full_name as student_name,
            ip.domain, ip.duration_weeks
     FROM student_internships si
     JOIN student_profiles sp ON sp.id = si.student_id
     JOIN profiles p ON p.id = sp.profile_id
     JOIN internship_programs ip ON ip.id = si.program_id
     WHERE si.id = ?`,
    [student_internship_id]
  );

  if (!si) return res.status(404).json({ error: 'Internship record not found' });

  const existing = await queryOne('SELECT id FROM certificates WHERE student_internship_id = ?', [student_internship_id]);
  if (existing) return res.status(409).json({ error: 'A certificate already exists for this internship' });

  const count = Number((await queryOne('SELECT COUNT(*) as c FROM certificates')).c);
  const certNumber = `CERT-2026-${String(count + 1).padStart(4, '0')}`;
  const verificationCode = `VER-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const id = uuidv4();
  const issueDate = new Date().toISOString().slice(0, 10);

  try {
    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO certificates (
          id, certificate_number, student_internship_id, student_name, company_name,
          internship_domain, internship_duration, start_date, end_date, issue_date,
          signatory_name, signatory_title, verification_code, status, issued_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', ?)`,
        [
          id,
          certNumber,
          student_internship_id,
          si.student_name,
          process.env.COMPANY_NAME || 'Acme Technologies Inc.',
          si.domain,
          `${si.duration_weeks} Weeks`,
          si.joining_date,
          si.completion_date,
          issueDate,
          signatory_name || process.env.COMPANY_SIGNATORY_NAME || 'Dr. Elena Vance',
          signatory_title || process.env.COMPANY_SIGNATORY_TITLE || 'VP of Engineering & Talent Development',
          verificationCode,
          req.user.id
        ]
      );

      await tx.execute(
        `UPDATE student_internships
         SET status = 'completed', actual_completed_at = ?, completion_approved_by = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [issueDate, req.user.id, student_internship_id]
      );
    });
  } catch (err) {
    console.error('Issue certificate error:', err.message);
    return res.status(500).json({ error: 'Failed to issue certificate' });
  }

  createNotification({
    userId: si.student_profile_id,
    title: 'Certificate Issued',
    message: `Congratulations! Your Internship Completion Certificate (${certNumber}) has been issued.`,
    category: 'certificate',
    link: '/student/certificates'
  });

  logAudit({
    req,
    action: 'CERTIFICATE_ISSUED',
    entityType: 'certificate',
    entityId: certNumber,
    details: { student: si.student_name, domain: si.domain }
  });

  const cert = await queryOne('SELECT * FROM certificates WHERE id = ?', [id]);
  res.status(201).json({ message: 'Certificate issued successfully', certificate: cert });
});

// PATCH /api/certificates/:id/revoke
router.patch('/:id/revoke', authenticate, authorize('admin'), async (req, res) => {
  const { reason } = req.body;
  const cert = await queryOne('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
  if (!cert) return res.status(404).json({ error: 'Certificate not found' });

  await execute(
    `UPDATE certificates
     SET status = 'revoked', revoked_reason = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [reason || 'Revoked by administrator', cert.id]
  );

  logAudit({ req, action: 'CERTIFICATE_REVOKED', entityType: 'certificate', entityId: cert.certificate_number, details: { reason } });
  res.json({ message: 'Certificate revoked' });
});

// PATCH /api/certificates/:id/reissue
router.patch('/:id/reissue', authenticate, authorize('admin'), async (req, res) => {
  const cert = await queryOne('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
  if (!cert) return res.status(404).json({ error: 'Certificate not found' });

  const issueDate = new Date().toISOString().slice(0, 10);
  await execute(
    `UPDATE certificates
     SET status = 'issued', revoked_reason = NULL, issue_date = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [issueDate, cert.id]
  );

  logAudit({ req, action: 'CERTIFICATE_REISSUED', entityType: 'certificate', entityId: cert.certificate_number });
  res.json({ message: 'Certificate reissued' });
});

// GET /api/certificates/:id/qr
router.get('/:id/qr', authenticate, async (req, res) => {
  const cert = await queryOne(
    `SELECT c.*, sp.profile_id as student_profile_id
     FROM certificates c
     JOIN student_internships si ON si.id = c.student_internship_id
     JOIN student_profiles sp ON sp.id = si.student_id
     WHERE c.id = ?`,
    [req.params.id]
  );
  if (!cert) return res.status(404).json({ error: 'Certificate not found' });

  if (req.user.role === 'student') {
    if (cert.student_profile_id !== req.user.id || cert.status !== 'issued') {
      return res.status(403).json({ error: 'Access denied' });
    }
  } else if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyUrl = `${frontendUrl}/verify/${cert.verification_code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1, color: { dark: '#172554', light: '#FFFFFF' } });
  res.json({ qrDataUrl, verifyUrl });
});

// GET /api/certificates/:id/pdf
router.get('/:id/pdf', authenticate, async (req, res) => {
  try {
    const cert = await queryOne(
      `SELECT c.*, sp.profile_id as student_profile_id
       FROM certificates c
       JOIN student_internships si ON si.id = c.student_internship_id
       JOIN student_profiles sp ON sp.id = si.student_id
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (!cert) return res.status(404).json({ error: 'Certificate not found' });

    if (req.user.role === 'student') {
      if (cert.student_profile_id !== req.user.id || cert.status !== 'issued') {
        return res.status(403).json({ error: 'Access denied' });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const pdfBuffer = await generateCertificatePDF(cert, frontendUrl);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificate_number}-${cert.student_name.replace(/\s+/g, '_')}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('PDF error:', err);
    res.status(500).json({ error: 'Failed to generate certificate PDF' });
  }
});

module.exports = router;
