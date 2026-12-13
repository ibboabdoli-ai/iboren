export const statuses = ['unknown', 'not found', 'eligible', 'pending', 'verified', 'blocked', 'not applicable'] as const;
export type PlatformStatus = typeof statuses[number];
export type Platform = {
  id: string; name: string; group: 'reference' | 'candidate'; family: string;
  route: 'manual' | 'indirect' | 'measurement' | 'unknown'; officialUrl: string | null;
  sourceUrl: string | null; evidence: string; checkedAt: string; free: boolean | null;
  sweden: boolean | null; nextStep: string;
};
const checkedAt = '2026-12-08';
const manual = 'Sök efter befintlig profil först. Kontrollera adresskydd och konto. Begär separat godkännande före registrering eller ändring.';
function p(id: string, name: string, group: Platform['group'], route: Platform['route'], officialUrl: string | null, sourceUrl: string | null, free: boolean | null, sweden: boolean | null, evidence: string, nextStep = manual, family = id): Platform {
  return { id, name, group, route, officialUrl, sourceUrl, free, sweden, evidence, nextStep, family, checkedAt };
}
// Public capability research only. Private account states and measurements live in the protected database.
export const platforms: Platform[] = [
  p('amex', 'American Express', 'reference', 'unknown', 'https://www.americanexpress.com/se/', 'https://www.americanexpress.com/us/small-business/shop-small/howtoparticipate', null, null, 'Den granskade Shop Small-källan gäller USA. Svensk kostnadsfri publicering och Iborens behörighet är inte styrkta.', 'Kontrollera svensk handlarbehörighet. Ingen anslutning eller betalning.'),
  p('apple', 'Apple', 'reference', 'manual', 'https://business.apple.com/', 'https://www.apple.com/se/newsroom/2026/03/introducing-apple-business/', true, true, 'Apple Business erbjuder kostnadsfria varumärkes- och platsverktyg i Sverige. Iborens Maps-behörighet utan besöksadress måste kontrolleras.'),
  p('aroundme', 'AroundMe', 'reference', 'indirect', 'https://www.aroundmeapp.com/', null, null, null, 'Officiell webbplats gick inte att läsa. Ingen oberoende gratis publiceringsväg verifierad.', 'Verifiera dataleverantör och Sverige-stöd; räkna inte en indirekt visning som ny publicering.'),
  p('bing', 'Bing', 'reference', 'manual', 'https://www.bing.com/forbusiness/', 'https://www.bing.com/forbusiness/help/supportedLanguagesAndCountries', true, true, 'Microsoft anger att Bing Places är gratis och listar Sverige.', 'Kontrollera befintligt publiceringsärende innan någon ny registrering.', 'bing'),
  p('brave', 'Brave', 'reference', 'indirect', 'https://search.brave.com/', 'https://search.brave.com/help', null, null, 'Sökmotor, inte en verifierad fristående företagsregistrering. Ingen ranking eller AI-rekommendation garanteras.', 'Kontrollera organisk upptäckt kvalitativt; ingen ny profil skapas.'),
  p('brownbook', 'Brownbook.net', 'reference', 'manual', 'https://www.brownbook.net/', 'https://www.brownbook.net/', true, null, 'Officiella startsidan anger gratis listning, claim och Profile+. Svensk serviceområdes- och adresshantering är ännu inte verifierad.'),
  p('cylex', 'Cylex', 'reference', 'manual', 'https://www.cylex.se/', 'https://www.cylex.se/info/faq.html', true, true, 'Gratis svensk grundregistrering. Premium och massuppladdning ingår inte. Publicera inte bostadsadress som kundlokal.'),
  p('dola', 'Dola', 'reference', 'unknown', null, null, null, null, 'Namnet finns i referenslistan. Tjänstens identitet, officiella URL och svensk gratisväg är inte verifierade.', 'Identifiera tjänsten från Robin innan någon åtgärd.'),
  p('eniro', 'Eniro', 'reference', 'manual', 'https://uppdatera.eniro.se/', 'https://uppdatera.eniro.se/', true, true, 'Befintlig företagsprofil kan uppdateras gratis med BankID.', 'Kontrollera redan inskickad ändring. Skicka inte samma uppgifter igen.'),
  p('facebook', 'Facebook', 'reference', 'manual', 'https://www.facebook.com/pages/create/', 'https://business.facebook.com/business/small-business', true, null, 'Meta erbjuder kostnadsfria sidor. Iborens befintliga sida, ägarskap och svenska kontovillkor behöver verifieras.'),
  p('foursquare', 'Foursquare', 'reference', 'manual', 'https://foursquare.com/products/business-listings/', 'https://foursquare.com/products/business-listings/', null, null, 'Officiell listningshantering finns. Gratis claim och svensk serviceområdesbehörighet har inte styrkts.', 'Kontrollera befintlig plats och pris. Stoppa om avgift krävs.'),
  p('google', 'Google', 'reference', 'manual', 'https://business.google.com/se/business-profile/', 'https://business.google.com/se/business-profile/', true, true, 'Google Företagsprofil är kostnadsfri i Sverige och stöder företag som besöker kunder.', 'Läs befintlig profil. Förhandsgranska ändringar och begär separat publiceringsgodkännande.', 'google'),
  p('here', 'HERE', 'reference', 'manual', 'https://mapcreator.here.com/', 'https://here.navigation.com/cms/page.BeMapMaker/en_US/GMNA/USD', true, null, 'HERE beskriver Map Creator som gratis. Svensk platsbehörighet och adresskydd för Iboren behöver kontrolleras.'),
  p('hitta', 'Hitta', 'reference', 'manual', 'https://www.hitta.se/', 'https://support.hitta.se/faq/f%C3%B6retagskonto', true, true, 'Företagskonto är gratis. Beskrivningsfältet i Iborens konto krävde uppgradering vid tidigare kontroll.', 'Kontrollera befintlig kategori. Använd endast fria fält; köp inte Basic/Premium.'),
  p('hotfrog', 'HotFrog', 'reference', 'manual', 'https://www.hotfrog.se/', 'https://www.support.hotfrog.com/getting-started/how-to-add-your-business-to-hotfrog/', null, null, 'Officiell hjälp beskriver registrering. Aktuellt gratisalternativ i Sverige är inte verifierat.'),
  p('infobel', 'Infobel', 'reference', 'unknown', 'https://www.infobel.com/', null, null, null, 'Officiella sidan gick inte att läsa; pris och svensk redigeringsväg är okända.'),
  p('infoisinfo', 'InfoIsInfo', 'reference', 'unknown', 'https://www.infoisinfo.com/', null, null, null, 'Officiella sidan gick inte att läsa; svensk katalog och gratisväg är okända.'),
  p('gsc', 'Google Search Console', 'candidate', 'measurement', 'https://search.google.com/search-console', 'https://support.google.com/webmasters/answer/9128668', true, true, 'Gratis mätverktyg. Befintlig verifierad domän och officiell CSV-export; ingen extra publiceringsplattform.', 'Exportera Frågor och Diagram för två lika långa perioder. Importera med samma filter.', 'google'),
  p('bwm', 'Bing Webmaster Tools', 'candidate', 'measurement', 'https://www.bing.com/webmasters/', 'https://www.bing.com/webmasters/about', true, true, 'Gratis sökverktyg/API. Befintlig Iboren-anslutning är ännu okänd. Ingen extra företagslistning.', 'Kontrollera befintlig åtkomst. Ny OAuth eller verifiering kräver godkännande.', 'bing'),
  p('linkedin', 'LinkedIn', 'candidate', 'manual', 'https://www.linkedin.com/', 'https://www.linkedin.com/help/linkedin/answer/a540854', true, null, 'Grundläggande företagssida är gratis. Befintligt konto och aktuell behörighet är okända.'),
  p('instagram', 'Instagram', 'candidate', 'manual', 'https://www.instagram.com/', 'https://business.facebook.com/business/small-business', true, true, 'Befintlig connector för ibboren finns. Grundprofil och organiska inlägg är gratis; inga Ads.', 'Granska befintlig profil och förbered utkast. Ny publicering kräver separat godkännande.'),
  p('trustpilot', 'Trustpilot', 'candidate', 'manual', 'https://business.trustpilot.com/', 'https://business.trustpilot.com/pricing', true, null, 'Gratisplan finns utan kreditkort. Svensk Iboren-profil och rättigheter är ännu okända.', 'Kontrollera befintlig profil. Endast äkta kundomdömen; inga automatiska utskick.'),
  p('tomtom', 'TomTom', 'candidate', 'manual', 'https://www.tomtom.com/mapshare/tools/', 'https://help.tomtom.com/hc/en-gb/articles/360013960619-Reporting-map-errors-using-MapShare', null, null, 'Officiell väg att rapportera en plats finns. Kundlokal och svensk serviceområdesbehörighet måste utredas.'),
];
export const keywordTargets = [
  ['hemstädning södertälje', '/hemstadning-sodertalje'], ['städfirma södertälje', '/stadning-sodertalje'],
  ['flyttstädning södertälje', '/flyttstadning-sodertalje'], ['fönsterputs södertälje', '/fonsterputs-sodertalje'],
  ['storstädning södertälje', '/tjanster/storstadning'], ['städhjälp södertälje', '/hemstadning-sodertalje'],
  ['hemstädning priser södertälje', '/hemstadning-sodertalje'], ['fönsterputs priser södertälje', '/fonsterputs-sodertalje'],
  ['flyttstädning stockholm', '/flyttstadning-stockholm'], ['hemstädning stockholm', '/hemstadning-stockholm'],
  ['städfirma stockholm pris', '/stadning-stockholm'], ['fönsterputs stockholm', '/fonsterputs-stockholm'],
  ['storstädning stockholm', '/tjanster/storstadning'], ['hemstädning stockholm priser', '/hemstadning-stockholm'],
  ['flyttstädning pris stockholm', '/flyttstadning-stockholm'],
] as const;
export const companyDefaults = {
  displayName: 'Iboren', legalName: null, publicPhone: '+46760354141', website: 'https://iboren.se/', publicEmail: 'hej@iboren.se',
  descriptionSv: 'Iboren erbjuder hemstädning, flyttstädning, kontorsstädning, fönsterputs och storstädning i Södertälje och Stockholm samt utveckling av webbplatser. Omfattning, tid och slutpris bekräftas innan bokningen blir bindande.',
  descriptionEn: 'Iboren provides home, move-out, office, window and deep cleaning in Södertälje and Stockholm, as well as website development. Scope, timing and final price are agreed before a booking becomes binding.',
  hours: null, serviceArea: 'Södertälje, Stockholm', logoUrl: 'https://iboren.se/brand/iboren-logo-web-black.svg', imageUrls: [], hideHomeAddress: true,
  evidence: 'Webbplats och tidigare godkänd tjänsteomfattning. Juridiskt namn och gemensamma öppettider behöver verifieras; Hitta och Eniro visar olika tider.',
};
