/**
 * Which larger family each subgroup belongs to, so /family/* hubs can show the
 * examples of their branches: entries name the narrowest group ("Goidelic"),
 * while a shift may be tagged with a wider one ("Celtic", "Indo-European").
 *
 * Only groups that languageFamily values or family tags in the data use are
 * listed. A subgroup spelled "<something> <family>" ("West Germanic", "Lowland
 * East Cushitic") needs no line unless its parent is another group; see
 * parentFamily(). A group with no line here is a top-level family, or one whose
 * place hasn't been entered.
 *
 * Judgement calls: Romance is under Italic; Omotic is under Afroasiatic; Mon-Khmer
 * is every Austroasiatic branch except Munda. One name per family: Kra-Dai (not
 * Tai-Kadai), Northeast Caucasian (not Nakh-Daghestanian).
 */
const BRANCHES: Record<string, string[]> = {
  Afroasiatic: ['Semitic', 'Cushitic', 'Chadic', 'Omotic', 'Egyptian', 'Eastern Berber', 'Tuareg', 'Zenaga', 'Zenati'],
  Cushitic: ['Agaw'],
  Omotic: ['Maji'],
  Semitic: ['Ethio-Semitic', 'Modern South Arabian'],
  'Central Semitic': ['Northwest Semitic', 'Arabic'],
  'Northwest Semitic': ['Canaanite'],

  Austroasiatic: ['Mon-Khmer', 'Munda'],
  'Mon-Khmer': ['Bahnaric', 'Katuic', 'Khasic', 'Khmeric', 'Khmuic', 'Monic', 'Pakanic', 'Palaungic', 'Pearic', 'Vietic'],
  Munda: ['Gutob–Remo', 'Kharia–Juang', 'Kherwarian'],
  Palaungic: ['Angkuic'],

  Austronesian: [
    'Malayo-Polynesian', 'Atayalic', 'Bunun', 'East Formosan', 'Northwest Formosan', 'Paiwan', 'Puyuma', 'Rukai',
    'Tsouic', 'Western Plains',
  ],
  'Malayo-Polynesian': [
    'Oceanic', 'Philippine', 'Bali–Sasak–Sumbawa', 'Barito', 'Chamic', 'Javanese', 'Malayic', 'Malayo-Sumbawan',
    'North Sarawakan', 'Northwest Sumatra–Barrier Islands', 'South Sulawesi', 'Timoric',
  ],
  Oceanic: ['Central Pacific', 'Central Papuan Tip', 'Micronesian', 'Southeast Solomonic', 'Temotu'],
  'Central Pacific': ['Polynesian'],
  Philippine: ['Batanic', 'Greater Central Philippine', 'Sangiric'],
  'Greater Central Philippine': ['Central Philippine'],

  'Chukotko-Kamchatkan': ['Chukotkan'],

  'South Dravidian': ['Tamil-Kannada'],
  'Tamil-Kannada': ['Tamil-Malayalam', 'Toda-Kota'],
  'South-Central Dravidian': ['Gondi-Kui'],
  'North Dravidian': ['Kurukh-Malto'],

  'Eskimo-Aleut': ['Inuit', 'Yupik'],

  'Indo-European': [
    'Albanian', 'Anatolian', 'Armenian', 'Balto-Slavic', 'Celtic', 'Germanic', 'Hellenic', 'Indo-Iranian', 'Italic',
    'Tocharian',
  ],
  Anatolian: ['Luwic'],
  'Balto-Slavic': ['Baltic', 'Slavic'],
  'West Slavic': ['Lechitic'],
  Celtic: ['Brythonic', 'Goidelic'],
  'West Germanic': ['Anglo-Frisian', 'High German', 'Low Franconian', 'Low German'],
  'Anglo-Frisian': ['Anglic'],
  'High German': ['Alemannic'],
  Hellenic: ['Attic-Ionic'],
  'Indo-Iranian': ['Indo-Aryan', 'Iranian'],
  'Indo-Aryan': ['Dardic', 'Romani'],
  Italic: ['Osco-Umbrian', 'Romance'],
  Romance: ['Gallo-Romance', 'Ibero-Romance', 'Italo-Dalmatian', 'Occitano-Romance', 'Rhaeto-Romance'],

  Japonic: ['Ryukyuan'],

  Kartvelian: ['Karto-Zan', 'Svan'],
  'Karto-Zan': ['Georgian', 'Zan'],

  'Kra-Dai': ['Hlai', 'Kam-Sui', 'Kra', 'Tai'],

  Mayan: ['Huastecan', 'Kʼicheʼan', 'Mamean', 'Qʼanjobʼalan', 'Tzeltalan', 'Yucatecan'],

  Mongolic: ['Dagur', 'Shirongolic'],

  'Na-Dene': ['Athabaskan'],

  'Niger-Congo': ['Bantu', 'Eastern Oti-Volta', 'Fula-Sereer', 'Gurma', 'Kwa', 'Western Oti-Volta', 'Yom-Nawdm', 'Yoruboid'],
  Bantu: ['Nguni', 'Sotho-Tswana'],

  'Northeast Caucasian': ['Lezgic', 'Nakh'],
  Nakh: ['Vainakh'],
  'Northwest Caucasian': ['Circassian'],

  'Oto-Manguean': ['Mixtecan', 'Otomian', 'Zapotecan'],

  Quechuan: ['Quechua I', 'Quechua II-B', 'Quechua II-C'],

  Salishan: ['Central Salish'],

  'Sino-Tibetan': ['Sinitic', 'Tibeto-Burman'],
  Sinitic: ['Hakka', 'Min', 'Pinghua', 'Wu', 'Yue'],
  'Tibeto-Burman': ['East Bodish', 'Ersuic', 'Karenic', 'Kuki-Chin', 'Lolo-Burmese', 'Tibetic'],

  Totonacan: ['Totonac'],

  Tungusic: ['Jurchenic'],

  Turkic: ['Common Turkic'],
  'Common Turkic': ['Karluk', 'Kipchak', 'Oghuz'],

  Uralic: ['Finnic', 'Permic', 'Samic', 'Samoyedic', 'Ugric'],
  Ugric: ['Ob-Ugric'],
  'Ob-Ugric': ['Khanty'],

  'Uto-Aztecan': ['Nahuan', 'Tarahumaran', 'Tepiman'],
};

const PARENT = new Map(Object.entries(BRANCHES).flatMap(([family, subs]) => subs.map((s) => [s, family] as const)));

/** Every group named in the tree (for tests). */
export const TREE_NAMES: ReadonlySet<string> = new Set([...Object.keys(BRANCHES), ...PARENT.keys()]);

/** [subgroup, family] pairs as entered (for tests). */
export const TREE_LINKS: readonly (readonly [string, string])[] = Object.entries(BRANCHES).flatMap(([family, subs]) =>
  subs.map((s) => [s, family] as const)
);

/**
 * The next wider group: the tree's, else the name without its first word when
 * that is itself a group in the tree ("Lowland East Cushitic" → "East Cushitic").
 */
export function parentFamily(name: string): string | undefined {
  const entered = PARENT.get(name);
  if (entered) return entered;
  const rest = name.replace(/^\S+ /, '');
  if (rest === name) return undefined;
  // "Lowland East Cushitic" passes through "East Cushitic", which has no line of its own.
  return TREE_NAMES.has(rest) || parentFamily(rest) ? rest : undefined;
}

/**
 * Whether a languageFamily value is the family itself or one of its branches.
 * The name test also covers families outside the tree ("Southern Wakashan" is
 * Wakashan); "Greater X" is wider than X, so it is never a branch of it.
 */
export function inFamily(label: string | undefined, family: string): boolean {
  for (let name = label; name; name = parentFamily(name)) {
    if (name === family || (name.endsWith(` ${family}`) && !name.startsWith('Greater '))) return true;
  }
  return false;
}
