// Filtro de palabras. La misma lista vive en supabase/schema.sql (_bad_text): si cambias una, cambia la otra.
// Normaliza acentos, números usados como letras (p3nd3j0), letras repetidas (puuuta) y letras separadas (p u t a).
const WORDS = 'putas?|putos?|putitas?|putitos?|vergas?|vergota|penes?|vaginas?|culos?|culer[oa]s?|ojete|panochas?|tetas|tetotas'
  + '|coger|cogert[ea]|cogerm[ea]|cogem[oa]s|cogiendo|cojer|cojert[ea]|sexo|sexual|porno|porn|nudes|desnud[oa]s?|encuerad[oa]s?|mamadas?|chupamela|chupala'
  + '|jotos?|maricon|maricones|maricas?|pendej[oa]s?|pendejadas?|idiotas?|estupid[oa]s?|imbeciles?|imbecil|mierdas?'
  + '|chinga|chingas|chingada|chingado|chingadera|chingues|chingate|chingen|chingatumadre|malparid[oa]s?|retrasad[oa]s?|mongol[oa]s?'
  + '|violar|violacion|violador|violad[oa]|suicidate|suicidio|matate|muerete|matarte|pedofil[oa]s?|nazis?';
const RE = new RegExp('\\b(' + WORDS + ')\\b');
const FROM = 'áàäâéèëêíìïîóòöôúùüûñ4@3€1!|05$7', TO = 'aaaaeeeeiiiioooouuuunaaeeiiioosst';

export function badText(s) {
  let t = String(s || '').toLowerCase().replace(/./gu, c => { const i = FROM.indexOf(c); return i < 0 ? c : TO[i] });
  t = ' ' + t.replace(/[^a-z]+/g, ' ') + ' ';
  t = t.replace(/([a-z])\1+/g, '$1');
  t = t.replace(/\b([a-z]) (?=[a-z]\b)/g, '$1');
  return RE.test(t);
}
