// Run:  node tests/test-checker.js
const path = require('path');
require(path.join(__dirname, '..', 'rules.js'));
const HHC = require(path.join(__dirname, '..', 'checker.js'));
const fixtures = require('./fixtures.json');

let pass = 0, fail = 0;
function expect(name, got, want) {
  if (got === want) { pass++; console.log('  ok   ' + name + ' -> ' + got); }
  else { fail++; console.log('  FAIL ' + name + ' -> got ' + got + ', want ' + want); }
}

console.log('Real products (ingredients copied from Open Food Facts):');
fixtures.forEach(p => {
  const r = HHC.checkProduct(p);
  expect(p.code + ' ' + p.product_name, r.verdict, p.expect);
  r.matches.forEach(m => console.log('        ' + m.level.padEnd(9) + m.term + ' (' + m.source + ')' + (m.count > 1 ? ' x' + m.count : '') +
    m.also.map(a => ' + ' + a.term + ' (' + a.source + ')' + (a.count > 1 ? ' x' + a.count : '')).join('')));
});

console.log('\nText cases:');
const cases = [
  ['小麦粉、砂糖、植物油脂、食塩', 'clear'],
  ['豚肉、玉ねぎ、醤油', 'haram'],
  ['ﾗｰﾄﾞ、小麦粉', 'haram'],                         // half-width katakana
  ['砂糖、牛乳、卵', 'clear'],                          // 牛乳 is milk, not beef
  ['ごぼう(牛蒡)、人参', 'clear'],                      // burdock
  ['甘味料(エリスリトール)、糖アルコール', 'clear'],    // sugar alcohol is not alcohol
  ['ぶどう、酒石酸', 'clear'],                          // tartaric acid
  ['羊羹、小豆', 'clear'],                              // yokan sweet
  ['小麦粉、乳化剤(大豆由来)', 'clear'],                // soy emulsifier cleared
  ['小麦粉、乳化剤', 'doubtful'],
  ['本みりん、醤油', 'haram'],
  ['みりん風調味料、醤油', 'doubtful'],
  ['ワインビネガー、塩', 'doubtful'],
  ['チキンエキス、塩', 'doubtful'],
  ['魚ゼラチン、砂糖', 'clear'],
  ['ゼラチン(魚由来)、砂糖', 'clear'],
  ['砂糖、香料', 'clear'],
  ['ゼラチン、魚肉すり身', 'haram'],                     // fish in the next item must not clear gelatin
  ['ゼラチン(豚由来)、砂糖', 'haram'],
  ['Sugar, emulsifier, sunflower oil', 'doubtful'],    // sunflower is a different item                              // flavouring is only a note
  ['Sugar, pork fat, salt', 'haram'],
  ['Sugar, graham flour, champignon', 'clear'],         // "ham" inside words must not match
  ['Sugar, emulsifier (E 471), salt', 'doubtful'],
  ['Sugar, emulsifier (sunflower lecithin)', 'clear'],
  ['Juice of blood orange, sugar', 'clear'],
  ['', 'unknown'],
];
cases.forEach(([t, want]) => expect(JSON.stringify(t), HHC.checkText(t).verdict, want));

console.log('\nProducts where the tags must follow the ingredient text:');
const derived = [
  ['soy emulsifier + e471 tag', { ingredients_text_ja: '小麦粉、乳化剤(大豆由来)', additives_tags: ['en:e471'] }, 'clear'],
  ['fish gelatin + gelatin allergen', { ingredients_text_ja: '砂糖、ゼラチン(魚由来)', allergens_tags: ['en:gelatin'] }, 'clear'],
  ['plain emulsifier + e471 tag', { ingredients_text_ja: '小麦粉、乳化剤', additives_tags: ['en:e471'] }, 'doubtful'],
  ['no emulsifier in text, e471 tag', { ingredients_text_ja: '小麦粉、砂糖', additives_tags: ['en:e471'] }, 'doubtful'],
];
derived.forEach(([n, p, want]) => expect(n, HHC.checkProduct(p).verdict, want));

console.log('\nOne line per finding:');
fixtures.forEach(p => {
  const ids = HHC.checkProduct(p).matches.map(m => m.level + ':' + m.ruleId);
  expect(p.code + ' no repeated lines', ids.length === new Set(ids).size, true);
});
expect('gelatin line keeps the Japanese term first', HHC.checkProduct(fixtures[0]).matches[0].term, 'ゼラチン');

console.log('\nBarcode check:');
expect('4902124072788 valid', HHC.checkBarcode('4902124072788').checksumOk, true);
expect('4902124072789 bad check digit', HHC.checkBarcode('4902124072789').checksumOk, false);
expect('full-width ４９０１００２１３３５１１', HHC.checkBarcode('４９０１００２１３３５１１').code, '4901002133511');
expect('EAN-8 49123456', HHC.checkBarcode('49123456').ok, true);
expect('too short', HHC.checkBarcode('12345').ok, false);

console.log('\nHalal mark (text as OCR might read it from a logo photo):');
const marks = [
  ['HALAL\nJAKIM\nMALAYSIA', 'halal', 'jakim'],
  ['H A L A L  حلال', 'halal', ''],
  ['HAL4L certified', 'halal', ''],                    // OCR misread 4 for A
  ['HALAI MUI', 'halal', 'mui'],                       // OCR misread I for L
  ['ハラール認証 日本アジアハラール協会', 'halal', 'naha'],
  ['حلال', 'halal', ''],
  ['Japan Muslim Association', 'halal', 'jma'],        // certifier name alone still counts
  ['MUSLIM FRIENDLY no pork no alcohol', 'not_cert', ''],
  ['ムスリムフレンドリー', 'not_cert', ''],
  ['Vegan', 'not_cert', ''],
  ['Original flavour, 120g', 'none', ''],
  ['HALLOWEEN special', 'none', ''],                   // "hal" inside another word
  ['COMMUNITY news', 'none', ''],                      // "mui" inside a word must not match
  ['', 'none', ''],
];
marks.forEach(([t, want, cert]) => {
  const r = HHC.findHalalMark(t);
  expect(JSON.stringify(t), r.status + (cert ? ' ' + r.certifiers.map(c => c.id).join(',') : ''), want + (cert ? ' ' + cert : ''));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
