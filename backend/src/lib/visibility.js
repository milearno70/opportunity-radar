// İctimaiyyətə görünənlər: təsdiqlənmişlər və siyahıdakı saytlardan avtomatik toplanmış, hələ yoxlanılmamış elanlar.
const unverified = process.env.SHOW_UNVERIFIED === 'true';
const visible = (a = '') => unverified ? `(${a}status='verified' OR (${a}status='pending' AND ${a}source_id IS NOT NULL))` : `${a}status='verified'`;
module.exports = { visible };
