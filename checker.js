/*
 * Halal Haram Check - matching logic (no UI here).
 * Works in the browser (window.HHC) and in Node (require('./checker.js')).
 */
(function (root) {
  var LEVEL_RANK = { haram: 3, doubtful: 2, note: 1, ok: 0 };

  // Japanese text: full/half width unified, hiragana -> katakana, lower case, no spaces.
  function normJa(s) {
    s = String(s || '').normalize('NFKC').toLowerCase();
    s = s.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); });
    return s.replace(/\s+/g, '');
  }
  // English text: lower case, E-numbers written as "e471".
  function normEn(s) {
    s = String(s || '').normalize('NFKC').toLowerCase();
    s = s.replace(/\be[\s\-]?(\d{3,4})([a-z])?\b/g, 'e$1');
    return s.replace(/[’`]/g, "'");
  }
  function isAscii(t) { return /^[\x00-\x7f]*$/.test(t); }
  function escRe(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function compile(rules) {
    var ja = [], en = [];
    rules.forEach(function (r) {
      var unlessJa = (r.unless || []).filter(function (u) { return !isAscii(u); }).map(normJa);
      var unlessEn = (r.unless || []).filter(isAscii).map(normEn);
      (r.terms || []).forEach(function (t) {
        if (isAscii(t)) {
          var nt = normEn(t);
          // whole word, optional plural, E-numbers may carry a letter (e472e)
          var tail = /^e\d{3,4}$/.test(nt) ? '[a-z]?' : '(?:e?s)?';
          en.push({ rule: r, term: t, re: new RegExp('(^|[^a-z0-9])(' + escRe(nt) + tail + ')(?![a-z0-9])', 'g'), unless: unlessEn });
        } else {
          ja.push({ rule: r, term: t, nt: normJa(t), unless: unlessJa });
        }
      });
    });
    return { ja: ja, en: en };
  }

  // "unless" words only count inside the same ingredient: from the previous
  // separator (、 , ・ / ;) to the next one, including any (...) right after it.
  // So 乳化剤(大豆由来) is cleared, but ゼラチン、魚肉 is not.
  var SEP = /[、,・\/;。]/;
  function sameItem(text, start, end) {
    var a = start;
    while (a > 0 && !SEP.test(text[a - 1]) && text[a - 1] !== '(') a--;
    var b = end, depth = 0;
    while (b < text.length) {
      var ch = text[b];
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') { if (depth === 0) break; depth--; }
      else if (depth === 0 && SEP.test(ch)) break;
      b++;
    }
    return text.slice(a, start) + '|' + text.slice(end, b);
  }

  function near(text, start, end, words) {
    if (!words.length) return null;
    var around = sameItem(text, start, end);
    for (var i = 0; i < words.length; i++) if (around.indexOf(words[i]) !== -1) return words[i];
    return null;
  }

  // Keep longest matches; overlapping shorter matches are dropped.
  function resolve(cands) {
    cands.sort(function (a, b) {
      return (b.end - b.start) - (a.end - a.start) || LEVEL_RANK[b.rule.level] - LEVEL_RANK[a.rule.level];
    });
    var taken = [];
    return cands.filter(function (c) {
      for (var i = 0; i < taken.length; i++) if (c.start < taken[i].end && taken[i].start < c.end) return false;
      taken.push(c); return true;
    });
  }

  function scan(text, source, compiled) {
    var out = [];
    var tj = normJa(text), te = normEn(text);
    var cj = [], ce = [];
    compiled.ja.forEach(function (p) {
      var i = tj.indexOf(p.nt);
      while (i !== -1) { cj.push({ rule: p.rule, term: p.term, start: i, end: i + p.nt.length, unless: p.unless }); i = tj.indexOf(p.nt, i + 1); }
    });
    compiled.en.forEach(function (p) {
      p.re.lastIndex = 0; var m;
      while ((m = p.re.exec(te)) !== null) {
        var s = m.index + m[1].length;
        ce.push({ rule: p.rule, term: p.term, start: s, end: s + m[2].length, unless: p.unless });
        p.re.lastIndex = s + 1;
      }
    });
    [[resolve(cj), tj], [resolve(ce), te]].forEach(function (pair) {
      var txt = pair[1];
      pair[0].forEach(function (c) {
        if (c.rule.level === 'ok') return;
        var why = near(txt, c.start, c.end, c.unless);
        out.push({
          ruleId: c.rule.id, level: why ? 'cleared' : c.rule.level, term: c.term, reason: c.rule.reason,
          clearedBy: why || null, source: source,
          context: txt.slice(Math.max(0, c.start - 12), c.end + 12)
        });
      });
    });
    return out;
  }

  function verdictOf(matches) {
    if (matches.some(function (m) { return m.level === 'haram'; })) return 'haram';
    if (matches.some(function (m) { return m.level === 'doubtful'; })) return 'doubtful';
    return 'clear';
  }

  // One line per rule + level, so ゼラチン in the ingredients and "gelatin" in the
  // allergen list show as one finding. The line keeps the first term found (the
  // ingredients come first) and lists every other spelling/source in `also`.
  function group(matches) {
    var map = {}, list = [];
    matches.forEach(function (m) {
      var k = m.level + '|' + m.ruleId;
      if (!map[k]) { map[k] = Object.assign({ count: 0, also: [] }, m); list.push(map[k]); }
      var g = map[k];
      if (!g.clearedBy && m.clearedBy) g.clearedBy = m.clearedBy;
      if (m.term === g.term && m.source === g.source) { g.count++; return; }
      var other = g.also.filter(function (a) { return a.term === m.term && a.source === m.source; })[0];
      if (other) other.count++; else g.also.push({ term: m.term, source: m.source, count: 1 });
    });
    list.sort(function (a, b) { return (LEVEL_RANK[b.level] || 0) - (LEVEL_RANK[a.level] || 0); });
    return list;
  }

  // Open Food Facts makes the allergen and additive tags from the ingredient text.
  // If the ingredient text names a rule and every mention there is cleared
  // (乳化剤(大豆由来), ゼラチン(魚由来)), the tags for that rule are cleared too.
  function clearDerived(matches) {
    var byRule = {};
    matches.forEach(function (m) {
      if (m.source !== 'ingredients') return;
      var r = byRule[m.ruleId] || (byRule[m.ruleId] = { all: true, why: null });
      if (m.level === 'cleared') r.why = r.why || m.clearedBy; else r.all = false;
    });
    return matches.map(function (m) {
      var r = byRule[m.ruleId];
      if (m.source === 'ingredients' || !r || !r.all || m.level === 'cleared') return m;
      return Object.assign({}, m, { level: 'cleared', clearedBy: r.why });
    });
  }

  /** Check a plain ingredients text (e.g. typed by the user). */
  function checkText(text, rules) {
    var compiled = compile(rules || root.HHC_RULES);
    var has = String(text || '').trim().length > 0;
    var matches = has ? group(scan(text, 'ingredients', compiled)) : [];
    return { verdict: has ? verdictOf(matches) : 'unknown', matches: matches, hasIngredients: has };
  }

  function stripTag(t) { return String(t).replace(/^[a-z]{2}:/, '').replace(/-/g, ' '); }

  /** Check an Open Food Facts product object. */
  function checkProduct(p, rules) {
    var compiled = compile(rules || root.HHC_RULES);
    var texts = [], seen = {};
    ['ingredients_text_ja', 'ingredients_text', 'ingredients_text_en'].forEach(function (f) {
      var t = (p[f] || '').trim();
      if (t && !seen[normJa(t)]) { seen[normJa(t)] = 1; texts.push({ field: f, text: t }); }
    });
    var matches = [];
    texts.forEach(function (t) { matches = matches.concat(scan(t.text, 'ingredients', compiled)); });
    var extra = [].concat(p.allergens_tags || [], p.traces_tags || []).map(stripTag).join(', ');
    if (extra) matches = matches.concat(scan(extra, 'allergens', compiled));
    var adds = (p.additives_tags || []).map(stripTag).join(', ');
    if (adds) matches = matches.concat(scan(adds, 'additives', compiled));
    matches = group(clearDerived(matches));

    var labels = (p.labels_tags || []).join(' ');
    var verdict = verdictOf(matches);
    if (!texts.length && verdict === 'clear') verdict = 'unknown'; // nothing to judge from
    return {
      verdict: verdict, matches: matches, hasIngredients: texts.length > 0, ingredients: texts,
      halalLabel: /\bhalal\b/.test(labels), veganLabel: /\b(vegan|vegetarian)\b/.test(labels)
    };
  }

  /** JAN / EAN-13 / EAN-8 / UPC-A check. Returns {ok, code, checksumOk}. */
  function checkBarcode(raw) {
    var code = String(raw || '').normalize('NFKC').replace(/\D/g, '');
    if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return { ok: false, code: code, checksumOk: false };
    var digits = code.split('').map(Number), check = digits.pop(), sum = 0;
    digits.reverse().forEach(function (d, i) { sum += d * (i % 2 === 0 ? 3 : 1); });
    return { ok: true, code: code, checksumOk: (10 - (sum % 10)) % 10 === check };
  }

  // ---------- halal mark (text read from a photo of the logo) ----------
  // OCR misreads letters, so each Latin letter also accepts look-alikes, with
  // optional spaces/dots between letters ("H A L A L", "HAL4L", "HALAI").
  var LOOK = { a: 'a4@à-ä', l: 'l1i|!ı', h: 'h', o: 'o0', i: 'i1l|!', s: 's5$', e: 'e3' };
  function looseRe(word) {
    var parts = normEn(word).replace(/\s+/g, '').split('').map(function (ch) {
      return LOOK[ch] ? '[' + LOOK[ch] + ']' : escRe(ch);
    });
    return new RegExp('(^|[^a-z0-9])' + parts.join('[\\s.\\-·]?') + '(?![a-z0-9])', 'i');
  }
  // Does `text` contain `word`? Short ASCII names must be whole words; longer
  // ASCII names ignore spacing; Japanese/Arabic ignore all spaces.
  function hasWord(text, word) {
    if (isAscii(word)) {
      var t = normEn(text);
      if (word.replace(/\s/g, '').length <= 6 && !/\s/.test(word)) {
        return new RegExp('(^|[^a-z0-9])' + escRe(normEn(word)) + '(?![a-z0-9])').test(t);
      }
      return t.replace(/[\s.\-·]+/g, '').indexOf(normEn(word).replace(/\s+/g, '')) !== -1;
    }
    return normJa(text).indexOf(normJa(word)) !== -1;
  }

  /**
   * Look for a halal mark in text read from a photo.
   * Returns { status: 'halal' | 'not_cert' | 'none', words, certifiers, notCert }.
   */
  function findHalalMark(text, cfg) {
    cfg = cfg || root.HHC_HALAL_MARK;
    text = String(text || '');
    var words = cfg.HALAL_WORDS.filter(function (w) { return isAscii(w) ? looseRe(w).test(normEn(text)) : hasWord(text, w); });
    var certifiers = cfg.CERTIFIERS.filter(function (c) { return c.names.some(function (n) { return hasWord(text, n); }); })
      .map(function (c) {
        return { id: c.id, country: c.country, name: c.names[0], seen: c.names.filter(function (n) { return hasWord(text, n); })[0] };
      });
    var notCert = cfg.NOT_CERT.filter(function (g) { return g.words.some(function (w) { return hasWord(text, w); }); });
    var status = words.length || certifiers.length ? 'halal' : notCert.length ? 'not_cert' : 'none';
    return { status: status, words: words, certifiers: certifiers, notCert: notCert };
  }

  var HHC = { checkText: checkText, checkProduct: checkProduct, checkBarcode: checkBarcode, findHalalMark: findHalalMark,
              normJa: normJa, normEn: normEn };
  root.HHC = HHC;
  if (typeof module !== 'undefined' && module.exports) module.exports = HHC;
})(typeof window !== 'undefined' ? window : globalThis);
