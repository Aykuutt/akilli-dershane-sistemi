const nodemailer = require('nodemailer');

// Ethereal ile test mail hesabı oluştur
async function createTransporter() {
  const testAccount = await nodemailer.createTestAccount();
  console.log('📧 Ethereal Test Mail Hesabı:', testAccount.user);

  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  return transporter;
}

async function sendVerificationEmail(toEmail, token) {
  const transporter = await createTransporter();
  const apiUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`;
  const verifyUrl = `${apiUrl}/api/auth/verify/${token}`;
  // Gönderen adında tırnak/köşeli parantez olmasın (başlık bozulmasın)
  const dershaneAdi = String(process.env.DERSHANE_ADI || 'Dershane Sistemi').replace(/["<>]/g, '');

  const info = await transporter.sendMail({
    from: `"${dershaneAdi}" <no-reply@dershane.com>`,
    to: toEmail,
    subject: `${dershaneAdi} · Hesabınızı Onaylayın`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>${dershaneAdi} · Hesabınızı Onaylayın</h2>
        <p>Merhaba, aşağıdaki butona tıklayarak hesabınızı aktif edin:</p>
        <a href="${verifyUrl}" 
           style="background-color: #4CAF50; color: white; padding: 14px 25px; 
                  text-decoration: none; border-radius: 8px; display: inline-block;">
          Hesabımı Onayla
        </a>
        <p style="margin-top: 20px; color: #888;">Bu linke tıklayamıyorsanız şu adresi kopyalayın: ${verifyUrl}</p>
      </div>
    `,
  });

  // Test mailini konsolda göster (Ethereal'da link açılır)
  console.log('✅ Mail gönderildi! Mail önizlemesi için bu linke tıklayın:');
  console.log('🔗', nodemailer.getTestMessageUrl(info));

  return nodemailer.getTestMessageUrl(info);
}

module.exports = { sendVerificationEmail };
