const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

async function generateCertificatePDF(certificate, verifyBaseUrl) {
  const verifyUrl = `${verifyBaseUrl}/verify/${certificate.verification_code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 140,
    margin: 1,
    color: {
      dark: '#172554',
      light: '#FFFFFF'
    }
  });

  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 36, bottom: 36, left: 48, right: 48 }
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width;
    const H = doc.page.height;

    // Ivory / crisp white corporate background
    doc.rect(0, 0, W, H).fill('#FCFDFD');

    // Outer deep navy border
    doc.lineWidth(3).strokeColor('#172554').rect(24, 24, W - 48, H - 48).stroke();
    // Inner subtle blue accent border
    doc.lineWidth(1).strokeColor('#2563EB').rect(34, 34, W - 68, H - 68).stroke();

    // Top corporate header accent bar
    doc.rect(34, 34, W - 68, 8).fill('#172554');

    // Company emblem & name
    const logoPath = path.join(__dirname, '..', 'assets', 'logo.png');
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, W / 2 - 28, 54, { fit: [56, 56], align: 'center', valign: 'center' });
    } else {
      doc.save();
      doc.roundedRect(W / 2 - 22, 62, 44, 44, 8).fill('#172554');
      doc.font('Helvetica-Bold').fontSize(20).fillColor('#FFFFFF').text('IT', W / 2 - 22, 74, {
        width: 44,
        align: 'center'
      });
      doc.restore();
    }

    doc.font('Helvetica-Bold').fontSize(13).fillColor('#172554').text(
      certificate.company_name.toUpperCase(),
      0,
      116,
      { align: 'center', characterSpacing: 2 }
    );

    // Main title
    doc.font('Helvetica-Bold').fontSize(30).fillColor('#172554').text(
      'CERTIFICATE OF COMPLETION',
      0,
      146,
      { align: 'center', characterSpacing: 1.5 }
    );

    // Subtle divider line
    doc.moveTo(W / 2 - 140, 188).lineTo(W / 2 + 140, 188).lineWidth(1.5).strokeColor('#2563EB').stroke();

    // Presentation text
    doc.font('Helvetica').fontSize(12).fillColor('#64748B').text(
      'This is to proudly certify that',
      0,
      208,
      { align: 'center' }
    );

    // Student Name
    doc.font('Helvetica-Bold').fontSize(28).fillColor('#111827').text(
      certificate.student_name,
      0,
      234,
      { align: 'center' }
    );

    // Description
    const desc = `has successfully completed an intensive ${certificate.internship_duration} corporate internship in`;
    doc.font('Helvetica').fontSize(12.5).fillColor('#334155').text(desc, 90, 280, {
      width: W - 180,
      align: 'center'
    });

    // Domain highlight
    doc.font('Helvetica-Bold').fontSize(17).fillColor('#2563EB').text(
      certificate.internship_domain,
      0,
      306,
      { align: 'center' }
    );

    // Dates
    doc.font('Helvetica').fontSize(11.5).fillColor('#475569').text(
      `Program Duration: ${certificate.start_date} to ${certificate.end_date}   •   Issued on ${certificate.issue_date}`,
      0,
      338,
      { align: 'center' }
    );

    // Bottom Section: Signatory (left), Certificate Metadata (center), QR Code (right)
    const bottomY = 408;

    // Signatory block
    doc.moveTo(76, bottomY + 38).lineTo(266, bottomY + 38).lineWidth(1).strokeColor('#94A3B8').stroke();
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#172554').text(certificate.signatory_name, 76, bottomY + 46, {
      width: 190,
      align: 'center'
    });
    doc.font('Helvetica').fontSize(9.5).fillColor('#64748B').text(certificate.signatory_title, 76, bottomY + 62, {
      width: 190,
      align: 'center'
    });

    // Certificate ID & Verification details in center
    doc.roundedRect(W / 2 - 115, bottomY + 14, 230, 62, 6).lineWidth(1).strokeColor('#E2E8F0').fillAndStroke('#F8FAFC', '#E2E8F0');
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#64748B').text('CERTIFICATE ID', W / 2 - 115, bottomY + 24, {
      width: 230,
      align: 'center'
    });
    doc.font('Helvetica-Bold').fontSize(11.5).fillColor('#172554').text(certificate.certificate_number, W / 2 - 115, bottomY + 38, {
      width: 230,
      align: 'center'
    });
    doc.font('Helvetica').fontSize(8.5).fillColor('#16A34A').text('VERIFIED CREDENTIAL', W / 2 - 115, bottomY + 56, {
      width: 230,
      align: 'center'
    });

    // QR Code on right
    doc.image(qrBuffer, W - 166, bottomY - 4, { width: 82, height: 82 });
    doc.font('Helvetica').fontSize(8).fillColor('#64748B').text('Scan to verify', W - 176, bottomY + 82, {
      width: 102,
      align: 'center'
    });

    doc.end();
  });
}

module.exports = { generateCertificatePDF };
