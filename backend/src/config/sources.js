// Opportunity Radar-ın icazə verilən saytlarının vahid siyahısı.
const groups = {
  'WhatsApp qruplarından': 'Edumap.az=edumap.az;HRIN.AZ=hrin.az',
  'Dövlət və təhsil': 'Elm və Təhsil Nazirliyi=edu.gov.az;Dövlət Proqramı=dp.edu.az;Gənclər Fondu=youthfoundation.az;TTKF=e-ttkf.edu.az;DOST Agentliyi=dost.gov.az;Könüllü DOST=konullu.dost.gov.az;ASAN xidmət=asan.gov.az;ASAN Könüllüləri=asankonulluleri.az;İRİA=idda.az;Dövlət Məşğulluq Agentliyi=dma.gov.az',
  'Mübadilə və təqaüd': 'Erasmus+ Azərbaycan=erasmusplus.az;ESN Azerbaijan=esn.az;Avropa Gənclər Portalı=youth.europa.eu;DAAD Azərbaycan=daad.az;DAAD=daad.de;ABŞ Səfirliyi=az.usembassy.gov;British Council=britishcouncil.az',
  'İş və təcrübə': 'Busy.az=busy.az;Hellojob.az=www.hellojob.az;Boss.az=boss.az;JobSearch.az=jobsearch.az;Glorri=glorri.com',
  'Universitetlər': 'ADA Universiteti=ada.edu.az;BANM=bhos.edu.az;BMU=beu.edu.az;UNEC=unec.edu.az;BDU=bsu.edu.az;ADNSU=asoiu.edu.az',
  'Startap və müsabiqə': 'SABAH.HUB=sabahhub.com;Devpost=devpost.com;MLH=mlh.io;Kaggle=kaggle.com'
};
const SOURCES = Object.entries(groups).flatMap(([group, list]) => list.split(';').map(entry => {
  const [name, host] = entry.split('=');
  return { name, group, domain: host.replace(/^www\./, ''), url: `https://${host}` };
}));
const DOMAINS = SOURCES.map(s => s.domain);
function allowedUrl(value) {
  try {
    const u = new URL(value);
    const host = u.hostname.replace(/^www\./, '');
    return u.protocol === 'https:' && DOMAINS.some(d => host === d || host.endsWith('.' + d)) ? u : null;
  } catch { return null; }
}
module.exports = { SOURCES, DOMAINS, allowedUrl };
