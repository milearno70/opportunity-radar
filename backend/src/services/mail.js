const crypto = require('node:crypto');
const pool = require('../db/pool');
const enabled = () => !!process.env.SMTP_URL;
const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex');
async function sendLink(user, kind) {
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('DELETE FROM auth_tokens WHERE user_id=$1 AND kind=$2', [user.id, kind]);
  await pool.query("INSERT INTO auth_tokens VALUES($1,$2,$3,NOW()+($4::int * INTERVAL '1 minute'))", [hash(token), user.id, kind, kind === 'reset' ? 30 : 1440]);
  const link = `${process.env.APP_URL || 'http://localhost:3000'}/#/${kind}?token=${token}`;
  if (!enabled()) { if (process.env.NODE_ENV !== 'production') console.log(`[mail] ${user.email}: ${link}`); return; }
  await require('nodemailer').createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: user.email,
    subject: kind === 'reset' ? 'Şifrə bərpası / Password reset' : 'E-poçt təsdiqi / Verify email', text: `Opportunity Radar\n\n${link}` });
}
const consume = async (token, kind) => (await pool.query('DELETE FROM auth_tokens WHERE token_hash=$1 AND kind=$2 AND expires_at>NOW() RETURNING user_id', [hash(token), kind])).rows[0]?.user_id;
module.exports = { enabled, sendLink, consume };
