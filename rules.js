/*
 * Halal Haram Check - ingredient rules (EDIT THIS FILE to change the list)
 *
 * Each rule:
 *   id      : short name
 *   level   : "haram"    -> result becomes HARAM
 *             "doubtful" -> result becomes DOUBTFUL (if nothing haram found)
 *             "note"     -> shown as a note only, does not change the result
 *             "ok"       -> an exception: this text is safe and blocks other rules
 *                           (e.g. 牛乳 = milk, so the "牛" beef rule must not fire)
 *   terms   : words to look for. Japanese and English can be mixed.
 *             - Japanese: hiragana / katakana / full-width / half-width all match
 *               the same way (みりん = ミリン, ｾﾞﾗﾁﾝ = ゼラチン).
 *             - English: matched as whole words, plural "s" allowed, any case.
 *             - E-numbers: write like "e471" (E 471, E-471 also match).
 *   unless  : optional. If one of these words is within a few characters
 *             before or after the match, the match is cleared
 *             (e.g. 乳化剤(大豆由来) = soy emulsifier, fine).
 *   reason  : why, in English (en) and Bangla (bn).
 *
 * When two terms overlap, the LONGER one wins. So "日本酒" (haram) wins over
 * "酒" (doubtful), and "糖アルコール" (ok) wins over "アルコール" (haram).
 *
 * This list is a guide, not a religious ruling. Scholars differ on several
 * items (gelatin source, meat slaughter, wine vinegar, flavourings, carmine).
 */
(function (root) {
  var RULES = [
    // ---------------- HARAM ----------------
    { id: 'pork', level: 'haram',
      terms: ['豚', 'ポーク', 'とんこつ', 'トンカツ', 'ベーコン', 'pork', 'pig', 'swine', 'bacon', 'porcine'],
      reason: { en: 'Pork or made from pork', bn: 'শূকরের মাংস বা শূকর থেকে তৈরি' } },

    { id: 'lard', level: 'haram',
      terms: ['ラード', '豚脂', 'lard'],
      reason: { en: 'Lard (pork fat)', bn: 'লার্ড (শূকরের চর্বি)' } },

    { id: 'gelatin', level: 'haram',
      terms: ['ゼラチン', 'gelatin', 'gelatine', 'e441', 'e428'],
      unless: ['魚', 'フィッシュ', 'fish', 'ハラール', 'halal'],
      reason: { en: 'Gelatin. In Japan it is usually from pig or non-halal cattle. Fish or halal-certified gelatin is fine.',
                bn: 'জেলাটিন। জাপানে সাধারণত শূকর বা হালাল নয় এমন গরু থেকে তৈরি। মাছের বা হালাল সার্টিফায়েড জেলাটিন হলে সমস্যা নেই।' } },

    { id: 'alcohol', level: 'haram',
      terms: ['アルコール', '酒精', '洋酒', 'ワイン', 'ラム酒', 'ラムレーズン', 'ブランデー', 'ウイスキー', 'ウィスキー',
              'リキュール', 'ビール', '日本酒', '清酒', '料理酒', '本みりん', '紹興酒', '焼酎', '梅酒', '酒粕',
              'alcohol', 'ethanol', 'wine', 'rum', 'brandy', 'whisky', 'whiskey', 'liqueur', 'beer', 'sake', 'mirin'],
      reason: { en: 'Alcohol or alcoholic drink', bn: 'অ্যালকোহল বা মদ জাতীয় পানীয়' } },

    { id: 'blood', level: 'haram',
      terms: ['血漿', '血液', 'blood', 'plasma'],
      reason: { en: 'Blood or blood product', bn: 'রক্ত বা রক্ত থেকে তৈরি' } },

    // ---------------- DOUBTFUL ----------------
    { id: 'pork-products', level: 'doubtful',
      terms: ['ハム', 'ソーセージ', 'ウインナー', 'ウィンナー', 'サラミ', 'ham', 'sausage', 'salami'],
      reason: { en: 'Ham / sausage: in Japan usually pork. Check the meat type.',
                bn: 'হ্যাম / সসেজ: জাপানে সাধারণত শূকরের মাংস। কোন মাংস তা দেখে নিন।' } },

    { id: 'meat', level: 'doubtful',
      terms: ['牛', 'ビーフ', '鶏', 'チキン', '鴨', '羊', 'マトン', 'ラム肉', '肉エキス', '食肉', 'ブイヨン',
              'beef', 'chicken', 'mutton', 'lamb', 'duck', 'meat', 'bouillon'],
      reason: { en: 'Meat. Halal only if slaughtered the Islamic way, which is rare in Japan unless certified.',
                bn: 'মাংস। ইসলামিক নিয়মে জবাই হলে তবেই হালাল, যা জাপানে সার্টিফিকেট ছাড়া খুব কম।' } },

    { id: 'animal-fat', level: 'doubtful',
      terms: ['動物油脂', '動物性油脂', '牛脂', '獣脂', 'ヘット', 'ショートニング', 'animal fat', 'tallow', 'shortening'],
      reason: { en: 'Animal fat or shortening of unknown source', bn: 'উৎস জানা নেই এমন প্রাণীর চর্বি বা শর্টেনিং' } },

    { id: 'collagen', level: 'doubtful',
      terms: ['コラーゲン', 'collagen'],
      unless: ['魚', 'フィッシュ', 'fish', 'ハラール', 'halal'],
      reason: { en: 'Collagen, often from pig or cattle', bn: 'কোলাজেন, প্রায়ই শূকর বা গরু থেকে' } },

    { id: 'emulsifier', level: 'doubtful',
      terms: ['乳化剤', 'グリセリン脂肪酸エステル', 'グリセリン', 'emulsifier', 'mono- and diglycerides', 'monoglycerides',
              'diglycerides', 'glycerin', 'glycerine', 'glycerol', 'e471', 'e472', 'e422'],
      unless: ['大豆', '植物', 'ひまわり', 'soy', 'soya', 'plant', 'vegetable', 'sunflower'],
      reason: { en: 'Emulsifier / glycerin: can be from animal fat. Fine if from soy or plants.',
                bn: 'ইমালসিফায়ার / গ্লিসারিন: প্রাণীর চর্বি থেকে হতে পারে। সয়াবিন বা উদ্ভিদ থেকে হলে সমস্যা নেই।' } },

    { id: 'alcohol-maybe', level: 'doubtful',
      terms: ['酒', 'みりん', 'みりん風調味料', '発酵調味料', 'ノンアルコール', 'ワインビネガー', 'ビール酵母',
              'wine vinegar', 'non-alcoholic', "brewer's yeast"],
      reason: { en: 'May contain some alcohol (mirin, cooking sake, fermented seasoning, wine vinegar)',
                bn: 'কিছু অ্যালকোহল থাকতে পারে (মিরিন, রান্নার সাকে, ফারমেন্টেড মসলা, ওয়াইন ভিনেগার)' } },

    { id: 'cysteine', level: 'doubtful',
      terms: ['システイン', 'cysteine', 'e920'],
      reason: { en: 'L-cysteine, sometimes made from hair or feathers', bn: 'এল-সিস্টেইন, কখনো চুল বা পালক থেকে তৈরি' } },

    { id: 'carmine', level: 'doubtful',
      terms: ['コチニール', 'カルミン', 'carmine', 'cochineal', 'e120'],
      reason: { en: 'Carmine (insect colour). Scholars differ.', bn: 'কারমাইন (পোকা থেকে রং)। আলেমদের মধ্যে মতভেদ আছে।' } },

    { id: 'enzyme', level: 'doubtful',
      terms: ['レンネット', 'ペプシン', '動物性酵素', 'rennet', 'pepsin'],
      reason: { en: 'Animal enzyme (often in cheese)', bn: 'প্রাণী থেকে এনজাইম (প্রায়ই চিজে থাকে)' } },

    { id: 'bone', level: 'doubtful',
      terms: ['骨', 'ボーン', 'bone', 'e542'],
      reason: { en: 'Bone or bone product of unknown animal', bn: 'অজানা প্রাণীর হাড় বা হাড় থেকে তৈরি' } },

    // ---------------- NOTES (do not change the result) ----------------
    { id: 'flavouring', level: 'note',
      terms: ['香料', 'flavouring', 'flavoring', 'flavour', 'flavor', 'aroma'],
      reason: { en: 'Flavouring: source not shown, sometimes uses alcohol as a solvent. Most people accept it.',
                bn: 'ফ্লেভার: উৎস লেখা থাকে না, কখনো অ্যালকোহলে গোলানো হয়। বেশিরভাগ মানুষ এটা গ্রহণ করেন।' } },

    // ---------------- EXCEPTIONS (safe words that contain the words above) ----------------
    { id: 'safe-words', level: 'ok',
      terms: ['牛乳', '牛蒡', '鶏卵', '果肉', '糖アルコール', '酒石酸', '羊羹', 'ようかん', '魚ゼラチン', 'フィッシュゼラチン',
              'sugar alcohol', 'tartaric', 'fish gelatin', 'fish gelatine', 'pigment', 'blood orange', 'root beer'],
      reason: { en: 'Safe word', bn: 'নিরাপদ শব্দ' } }
  ];

  /*
   * Halal mark check (photo of the logo). The photo is read with OCR, then:
   *   HALAL_WORDS : words that show a halal mark is there. Latin words are matched
   *                 loosely, because OCR often misreads letters (HALAL -> HAL4L, HALAI).
   *   NOT_CERT    : words for marks that look similar but are NOT halal certificates.
   *   CERTIFIERS  : known certifying bodies. names = words printed on their logo.
   *                 Short ASCII names (MUI, JHA) only match as whole words.
   * To add a certifier, add one line to CERTIFIERS.
   */
  var HALAL_MARK = {
    HALAL_WORDS: ['halal', 'halaal', 'حلال', 'ハラール', 'ハラル'],
    NOT_CERT: [
      { words: ['muslim friendly', 'ムスリムフレンドリー', 'ムスリム・フレンドリー'],
        reason: { en: '"Muslim friendly" is not a halal certificate. It usually only means no pork or alcohol in the recipe.',
                  bn: '"Muslim friendly" হালাল সার্টিফিকেট নয়। সাধারণত শুধু বোঝায় রেসিপিতে শূকর বা অ্যালকোহল নেই।' } },
      { words: ['vegan', 'vegetarian', 'ヴィーガン', 'ビーガン', 'ベジタリアン'],
        reason: { en: 'A vegan/vegetarian mark is not a halal certificate, but such products have no meat or gelatin from animals.',
                  bn: 'ভেগান/নিরামিষ চিহ্ন হালাল সার্টিফিকেট নয়, তবে এমন পণ্যে প্রাণীর মাংস বা জেলাটিন থাকে না।' } }
    ],
    CERTIFIERS: [
      { id: 'jma',   country: 'Japan',     names: ['Japan Muslim Association', '日本ムスリム協会'] },
      { id: 'jha',   country: 'Japan',     names: ['Japan Halal Association', '日本ハラール協会', 'JHA'] },
      { id: 'naha',  country: 'Japan',     names: ['Nippon Asia Halal Association', '日本アジアハラール協会', 'NAHA'] },
      { id: 'mpja',  country: 'Japan',     names: ['Muslim Professional Japan', 'MPJA'] },
      { id: 'jit',   country: 'Japan',     names: ['Japan Islamic Trust', 'JIT'] },
      { id: 'jakim', country: 'Malaysia',  names: ['JAKIM', 'Jabatan Kemajuan Islam Malaysia'] },
      { id: 'mui',   country: 'Indonesia', names: ['Majelis Ulama Indonesia', 'LPPOM', 'MUI'] },
      { id: 'bpjph', country: 'Indonesia', names: ['BPJPH', 'Halal Indonesia'] },
      { id: 'muis',  country: 'Singapore', names: ['MUIS', 'Majlis Ugama Islam Singapura'] },
      { id: 'cicot', country: 'Thailand',  names: ['CICOT', 'Central Islamic Committee of Thailand'] },
      { id: 'ifanca', country: 'USA',      names: ['IFANCA'] }
    ]
  };

  root.HHC_RULES = RULES;
  root.HHC_HALAL_MARK = HALAL_MARK;
  if (typeof module !== 'undefined' && module.exports) { module.exports = RULES; module.exports.HALAL_MARK = HALAL_MARK; }
})(typeof window !== 'undefined' ? window : globalThis);
