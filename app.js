/* Halal Haram Check - page logic (camera scan, lookup, showing the result) */
(function () {
  var API = 'https://world.openfoodfacts.org/api/v2/product/';
  var FIELDS = ['code', 'product_name', 'product_name_ja', 'product_name_en', 'brands', 'image_front_small_url',
    'ingredients_text', 'ingredients_text_ja', 'ingredients_text_en', 'allergens_tags', 'traces_tags',
    'additives_tags', 'labels_tags'].join(',');

  var T = {
    bn: {
      scanTitle: 'বারকোড স্ক্যান করুন', scanStart: 'ক্যামেরা চালু করুন', scanStop: 'বন্ধ করুন',
      scanPhoto: 'অথবা বারকোডের ছবি দিন', manualTitle: 'JAN কোড লিখুন', check: 'যাচাই করুন',
      pasteTitle: 'উপাদান নিজে লিখে যাচাই', pasteHelp: 'ডাটাবেসে উপাদান না থাকলে প্যাকেটের 原材料名 এখানে লিখুন বা পেস্ট করুন।',
      disclaimer: 'এই ফলাফল শুধু একটা গাইড, ধর্মীয় ফতোয়া নয়। ডাটাবেসের তথ্য ভুল বা পুরোনো হতে পারে। সবসময় প্যাকেটের লেবেল নিজে দেখে নিন, আর দরকার হলে আলেমের পরামর্শ নিন।',
      credit: 'পণ্যের তথ্য:', loading: 'খোঁজা হচ্ছে...', notFound: 'এই বারকোডের পণ্য Open Food Facts-এ পাওয়া যায়নি।',
      netError: 'ইন্টারনেট বা সার্ভারে সমস্যা। একটু পরে আবার চেষ্টা করুন।', badCode: 'কোডটা ৮, ১২ বা ১৩ সংখ্যার হতে হবে।',
      badCheck: 'সতর্কতা: কোডের শেষ সংখ্যা মিলছে না, হয়তো ভুল পড়া হয়েছে। তবুও খোঁজা হচ্ছে।',
      camNeedHttps: 'ক্যামেরা চালাতে পেজটা https:// দিয়ে খুলতে হবে। আপাতত ছবি দিন বা কোড লিখুন।',
      camFail: 'ক্যামেরা চালু হয়নি:', libMissing: 'স্ক্যানার লোড হয়নি। ইন্টারনেট দেখে পেজ রিলোড করুন, বা কোড লিখুন।',
      photoFail: 'ছবিতে বারকোড পড়া যায়নি। আরও কাছ থেকে, পরিষ্কার আলোয় ছবি নিন।', scanning: 'বারকোড ক্যামেরার সামনে ধরুন...',
      v_haram: 'হারাম', v_doubtful: 'সন্দেহজনক', v_clear: 'হারাম উপাদান পাওয়া যায়নি', v_unknown: 'জানা যায়নি',
      s_haram: 'নিচের উপাদানের কারণে', s_doubtful: 'উৎস নিশ্চিত নয় এমন উপাদান আছে',
      s_clear: 'তালিকার কোনো হারাম বা সন্দেহজনক উপাদান মেলেনি। এটা হালাল সার্টিফিকেট নয়।',
      s_unknown: 'ডাটাবেসে এই পণ্যের উপাদানের তালিকা নেই। প্যাকেট দেখে নিচে লিখে যাচাই করুন।',
      haram: 'হারাম', doubtful: 'সন্দেহ', note: 'নোট', cleared: 'ঠিক আছে', clearedBy: 'কারণ লেখা আছে:',
      found: 'যা পাওয়া গেছে', ingredients: 'উপাদান (原材料名)', halalLabel: 'Open Food Facts-এ হালাল লেবেল দেওয়া আছে',
      veganLabel: 'ভেগান/নিরামিষ লেবেল', fromAllergens: 'অ্যালার্জি তালিকা থেকে', fromAdditives: 'অ্যাডিটিভ তালিকা থেকে',
      viewOnOff: 'Open Food Facts-এ দেখুন', manualProduct: 'আপনার লেখা উপাদান', times: 'বার'
    },
    en: {
      scanTitle: 'Scan a barcode', scanStart: 'Start camera', scanStop: 'Stop',
      scanPhoto: 'Or use a photo of the barcode', manualTitle: 'Type the JAN code', check: 'Check',
      pasteTitle: 'Check ingredients you type', pasteHelp: 'If the database has no ingredients, type or paste the 原材料名 from the pack here.',
      disclaimer: 'This result is a guide, not a religious ruling. Database data can be wrong or out of date. Always read the label yourself, and ask a scholar when unsure.',
      credit: 'Product data:', loading: 'Looking up...', notFound: 'This barcode is not in Open Food Facts.',
      netError: 'Network or server problem. Please try again shortly.', badCode: 'The code must have 8, 12 or 13 digits.',
      badCheck: 'Warning: the last digit does not match, the code may be misread. Looking it up anyway.',
      camNeedHttps: 'The camera needs the page opened with https://. Use a photo or type the code for now.',
      camFail: 'Camera did not start:', libMissing: 'The scanner did not load. Check the internet and reload, or type the code.',
      photoFail: 'Could not read a barcode in the photo. Try closer, in good light.', scanning: 'Hold the barcode in front of the camera...',
      v_haram: 'Haram', v_doubtful: 'Doubtful', v_clear: 'No haram ingredient found', v_unknown: 'Unknown',
      s_haram: 'Because of the ingredients below', s_doubtful: 'Has ingredients of unclear source',
      s_clear: 'Nothing from the haram or doubtful list matched. This is not a halal certificate.',
      s_unknown: 'The database has no ingredient list for this product. Read the pack and type it below.',
      haram: 'Haram', doubtful: 'Doubtful', note: 'Note', cleared: 'OK', clearedBy: 'because it says:',
      found: 'What was found', ingredients: 'Ingredients (原材料名)', halalLabel: 'Halal label listed on Open Food Facts',
      veganLabel: 'Vegan/vegetarian label', fromAllergens: 'from allergen list', fromAdditives: 'from additives list',
      viewOnOff: 'View on Open Food Facts', manualProduct: 'Ingredients you typed', times: 'times'
    }
  };

  var lang = localStorage.getItem('hhc-lang') || 'bn';
  var last = null; // last result, to redraw when language changes
  var $ = function (id) { return document.getElementById(id); };
  function t(k) { return T[lang][k] || k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function applyLang() {
    document.documentElement.lang = lang;
    $('langBtn').textContent = lang === 'bn' ? 'English' : 'বাংলা';
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    if (last) render(last);
  }
  $('langBtn').onclick = function () { lang = lang === 'bn' ? 'en' : 'bn'; localStorage.setItem('hhc-lang', lang); applyLang(); };

  // ---------- result ----------
  function highlight(text, matches) {
    var shown = text.normalize('NFKC');
    var terms = matches.filter(function (m) { return m.level !== 'cleared'; })
      .map(function (m) { return { s: m.term.normalize('NFKC'), level: m.level }; })
      .sort(function (a, b) { return b.s.length - a.s.length; });
    if (!terms.length) return esc(shown);
    var re = new RegExp(terms.map(function (x) { return x.s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'gi');
    var out = '', i = 0, m;
    while ((m = re.exec(shown)) !== null) {
      var lvl = (terms.filter(function (x) { return x.s.toLowerCase() === m[0].toLowerCase(); })[0] || {}).level || 'note';
      out += esc(shown.slice(i, m.index)) + '<mark class="' + lvl + '">' + esc(m[0]) + '</mark>';
      i = m.index + m[0].length;
      if (!m[0].length) re.lastIndex++;
    }
    return out + esc(shown.slice(i));
  }

  function render(r) {
    var box = $('result'), res = r.result, p = r.product || {};
    var h = '<div class="verdict v-' + res.verdict + '">' + esc(t('v_' + res.verdict)) +
            '<small>' + esc(t('s_' + res.verdict)) + '</small></div>';
    var name = p.product_name_ja || p.product_name || p.product_name_en || (r.manual ? t('manualProduct') : '');
    h += '<div class="product">' + (p.image_front_small_url ? '<img src="' + esc(p.image_front_small_url) + '" alt="">' : '') +
         '<div><strong>' + esc(name) + '</strong>' + (p.brands ? '<br>' + esc(p.brands) : '') +
         (p.code ? '<br><span class="muted">JAN ' + esc(p.code) + '</span>' : '') +
         (res.halalLabel ? '<br><span class="badge">' + esc(t('halalLabel')) + '</span>' : '') +
         (res.veganLabel ? '<span class="badge">' + esc(t('veganLabel')) + '</span>' : '') + '</div></div>';
    if (res.matches.length) {
      h += '<h2>' + esc(t('found')) + '</h2><ul class="matches">';
      res.matches.forEach(function (m) {
        var src = m.source === 'allergens' ? ' (' + t('fromAllergens') + ')' : m.source === 'additives' ? ' (' + t('fromAdditives') + ')' : '';
        h += '<li class="' + m.level + '"><span class="tag">' + esc(t(m.level)) + '</span><strong>' + esc(m.term) + '</strong>' +
             (m.count > 1 ? ' ×' + m.count : '') + esc(src) + '<br>' + esc(m.reason[lang] || m.reason.en) +
             (m.clearedBy ? '<br><em>' + esc(t('clearedBy')) + ' ' + esc(m.clearedBy) + '</em>' : '') + '</li>';
      });
      h += '</ul>';
    }
    var ings = res.ingredients || (r.manual ? [{ text: r.manual }] : []);
    ings.forEach(function (x) { h += '<h2>' + esc(t('ingredients')) + '</h2><div class="ing">' + highlight(x.text, res.matches) + '</div>'; });
    if (p.code) h += '<p class="muted"><a href="https://world.openfoodfacts.org/product/' + encodeURIComponent(p.code) +
                     '" target="_blank" rel="noopener">' + esc(t('viewOnOff')) + '</a></p>';
    box.innerHTML = h; box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function message(html) { var box = $('result'); box.innerHTML = '<p>' + html + '</p>'; box.hidden = false; last = null; }

  // ---------- lookup ----------
  function lookup(raw) {
    var b = HHC.checkBarcode(raw);
    if (!b.ok) { message(esc(t('badCode'))); return; }
    $('codeInput').value = b.code;
    message(esc(t('loading')) + (b.checksumOk ? '' : '<br>' + esc(t('badCheck'))));
    fetch(API + b.code + '.json?fields=' + FIELDS)
      .then(function (res) { return res.json().catch(function () { return { status: 0 }; }); })
      .then(function (data) {
        if (!data || data.status !== 1 || !data.product) { message(esc(t('notFound')) + ' (JAN ' + esc(b.code) + ')'); return; }
        data.product.code = data.product.code || b.code;
        last = { product: data.product, result: HHC.checkProduct(data.product) };
        render(last);
      })
      .catch(function () { message(esc(t('netError'))); });
  }

  $('codeForm').onsubmit = function (e) { e.preventDefault(); lookup($('codeInput').value); };
  $('ingBtn').onclick = function () {
    var text = $('ingInput').value;
    var r = HHC.checkText(text);
    r.ingredients = text.trim() ? [{ text: text }] : [];
    last = { manual: text, result: r };
    render(last);
  };

  // ---------- camera ----------
  var scanner = null;
  function formats() {
    var F = window.Html5QrcodeSupportedFormats;
    return [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E];
  }
  function stopScan() {
    $('stopBtn').hidden = true; $('scanBtn').hidden = false;
    if (scanner) { var s = scanner; scanner = null; s.stop().catch(function () {}).then(function () { s.clear(); }); }
  }
  $('scanBtn').onclick = function () {
    if (!window.Html5Qrcode) { $('scanMsg').textContent = t('libMissing'); return; }
    if (!window.isSecureContext) { $('scanMsg').textContent = t('camNeedHttps'); return; }
    scanner = new Html5Qrcode('reader', { formatsToSupport: formats(), verbose: false,
                                          experimentalFeatures: { useBarCodeDetectorIfSupported: true } });
    $('scanBtn').hidden = true; $('stopBtn').hidden = false; $('scanMsg').textContent = t('scanning');
    scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 280, height: 140 } },
      function (text) { if (navigator.vibrate) navigator.vibrate(80); $('scanMsg').textContent = ''; stopScan(); lookup(text); },
      function () { /* no barcode in this frame yet */ })
      .catch(function (err) { $('scanMsg').textContent = t('camFail') + ' ' + err; stopScan(); });
  };
  $('stopBtn').onclick = stopScan;

  $('photoInput').onchange = function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!window.Html5Qrcode) { $('scanMsg').textContent = t('libMissing'); return; }
    var reader = new Html5Qrcode('reader', { formatsToSupport: formats(), verbose: false });
    reader.scanFile(file, false)
      .then(function (text) { $('scanMsg').textContent = ''; lookup(text); })
      .catch(function () { $('scanMsg').textContent = t('photoFail'); })
      .then(function () { e.target.value = ''; reader.clear(); });
  };

  applyLang();
})();
