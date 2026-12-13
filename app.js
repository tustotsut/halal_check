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
      camFail: 'ক্যামেরা চালু হয়নি। নিচের "বারকোডের ছবি দিন" ব্যবহার করুন, বা কোড লিখুন।',
      camDenied: 'ক্যামেরার অনুমতি দেওয়া হয়নি। ব্রাউজারের ঠিকানার পাশের 🔒 চিহ্নে চেপে ক্যামেরা Allow করুন, তারপর পেজ রিলোড করুন।',
      camNone: 'এই ডিভাইসে কোনো ক্যামেরা পাওয়া যায়নি। বারকোডের ছবি দিন বা কোড লিখুন।',
      camBusy: 'ক্যামেরা অন্য কোনো অ্যাপ ব্যবহার করছে। সেই অ্যাপ বন্ধ করে আবার চেষ্টা করুন।', libMissing: 'স্ক্যানার লোড হয়নি। ইন্টারনেট দেখে পেজ রিলোড করুন, বা কোড লিখুন।',
      photoFail: 'ছবিতে বারকোড পড়া যায়নি। আরও কাছ থেকে, পরিষ্কার আলোয় ছবি নিন।', scanning: 'বারকোডটা সাদা ফ্রেমের ভেতরে রাখুন, ফোন ১০-২০ সেমি দূরে ধরে একটু স্থির রাখুন...',
      v_haram: 'হারাম', v_doubtful: 'সন্দেহজনক', v_clear: 'হারাম উপাদান পাওয়া যায়নি', v_unknown: 'জানা যায়নি',
      s_haram: 'নিচের উপাদানের কারণে', s_doubtful: 'উৎস নিশ্চিত নয় এমন উপাদান আছে',
      s_clear: 'তালিকার কোনো হারাম বা সন্দেহজনক উপাদান মেলেনি। এটা হালাল সার্টিফিকেট নয়।',
      s_unknown: 'ডাটাবেসে এই পণ্যের উপাদানের তালিকা নেই। প্যাকেট দেখে নিচে লিখে যাচাই করুন।',
      haram: 'হারাম', doubtful: 'সন্দেহ', note: 'নোট', cleared: 'ঠিক আছে', clearedBy: 'উৎস লেখা আছে:',
      alsoAs: 'অন্যভাবেও লেখা আছে:', clearedTitle: 'সমস্যা নেই (উৎস লেখা আছে)',
      found: 'যা পাওয়া গেছে', ingredients: 'উপাদান (原材料名)', halalLabel: 'Open Food Facts-এ হালাল লেবেল দেওয়া আছে',
      veganLabel: 'ভেগান/নিরামিষ লেবেল', fromAllergens: 'অ্যালার্জি তালিকা থেকে', fromAdditives: 'অ্যাডিটিভ তালিকা থেকে',
      viewOnOff: 'Open Food Facts-এ দেখুন', manualProduct: 'আপনার লেখা উপাদান', times: 'বার',
      c_titleNew: 'এই পণ্যটা যোগ করে সবাইকে সাহায্য করুন', c_titleEdit: 'এই পণ্যের উপাদান যোগ করে সবাইকে সাহায্য করুন',
      c_intro: 'Open Food Facts সবার জন্য ফ্রি, সাধারণ মানুষই তথ্য যোগ করেন। আপনি একবার যোগ করলে, এরপর যে-ই এই বারকোড স্ক্যান করবে, সে-ই ফল দেখতে পাবে। ৩-৪ মিনিট লাগে।',
      c_easyTitle: 'সবচেয়ে সহজ উপায়: Open Food Facts অ্যাপ',
      c_easy1: 'নিচের বোতাম থেকে ফ্রি অ্যাপটা নামান।', c_easy2: 'অ্যাপ খুলে এই পণ্যের বারকোড স্ক্যান করুন।',
      c_easy3: 'অ্যাপ যা ছবি চায় তুলুন। সবচেয়ে জরুরি: সামনের দিকের ছবি আর 原材料名 (উপাদানের তালিকা) লেখা অংশের পরিষ্কার ছবি।',
      c_easy4: 'অ্যাপ নিজেই ছবি থেকে লেখা পড়ে নেয়। ঠিক আছে কি না দেখে Save করুন।',
      c_android: 'Android অ্যাপ', c_ios: 'iPhone অ্যাপ',
      c_webTitle: 'অথবা ওয়েবসাইটে (অ্যাপ ছাড়া)',
      c_web1: 'নিচের বোতাম চাপুন। প্রথমবার ফ্রি অ্যাকাউন্ট খুলতে হবে (ইমেইল দিয়ে)।',
      c_web2: 'বারকোড আগে থেকেই বসানো থাকবে। পণ্যের নাম লিখুন।',
      c_web3: 'ছবি দিন: সামনের দিক, আর 原材料名 অংশ।',
      c_web4: '"Ingredients" ঘরে 原材料名-এর লেখাটা হুবহু লিখুন, তারপর Save।',
      c_webBtnNew: 'ওয়েবসাইটে পণ্য যোগ করুন', c_webBtnEdit: 'ওয়েবসাইটে উপাদান যোগ করুন',
      c_copy: 'বারকোড কপি করুন', c_copied: 'কপি হয়েছে',
      c_tips: 'খেয়াল রাখুন: ছবি সোজা করে, ভালো আলোয় তুলুন। ছবিতে কোনো মানুষের মুখ রাখবেন না। যা যোগ করবেন তা সবার জন্য খোলা থাকবে।',
      c_after: 'যোগ করার পর এখানে আবার এই কোড দিয়ে যাচাই করুন। কখনো কখনো দেখাতে কয়েক মিনিট লাগে।',
      c_now: 'এখনই জানতে চাইলে প্যাকেটের 原材料名 নিচের "উপাদান নিজে লিখে যাচাই" বক্সে লিখুন।',
      h_title: 'আগের স্ক্যান', h_clear: 'সব মুছুন', h_confirm: 'আগের সব স্ক্যান মুছে ফেলবেন?',
      h_help: 'চাপলে আবার নতুন করে যাচাই হবে। এই তালিকা শুধু এই ফোনেই থাকে।', h_noName: 'নাম জানা নেই',
      m_title: 'হালাল লোগো যাচাই (পরীক্ষামূলক)',
      m_beta: 'এই ফিচার এখনো পরীক্ষামূলক। লোগো বাঁকা থাকলে বা লেখা ছোট হলে প্রায়ই পড়তে পারে না। "পাওয়া যায়নি" মানে লোগো নেই এমন নয়, নিজের চোখে দেখে নিন।',
      m_help: 'ফোন সোজা রেখে, হালাল চিহ্নের একদম কাছ থেকে ছবি তুলুন, যাতে লোগোটা ছবির বেশিরভাগ জায়গা জুড়ে থাকে। ছবি ফোনের ভেতরেই পড়া হয়, কোথাও পাঠানো হয় না।',
      m_pick: 'হালাল লোগোর ছবি দিন', m_link: 'প্যাকেটে হালাল লোগো আছে? ছবি দিয়ে যাচাই করুন',
      m_loading: 'লেখা পড়ার টুল লোড হচ্ছে (প্রথমবার ~৩.৫ MB লাগে)...', m_reading: 'ছবি থেকে লেখা পড়া হচ্ছে...',
      m_fail: 'লেখা পড়ার টুল লোড হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।', m_badImg: 'ছবিটা খোলা যায়নি।',
      m_v_halal: 'হালাল চিহ্ন পাওয়া গেছে', m_v_not_cert: 'হালাল সার্টিফিকেট নয়', m_v_none: 'হালাল চিহ্ন পাওয়া যায়নি',
      m_s_halal: 'ছবিতে হালাল চিহ্নের লেখা আছে।',
      m_s_not_cert: 'এমন চিহ্ন পাওয়া গেছে যেটা দেখতে মিল, কিন্তু হালাল সার্টিফিকেট নয়।',
      m_s_none: 'ছবিতে "HALAL", "حلال" বা "ハラール" লেখা পড়া যায়নি। লোগোটা যেন পুরো ছবি জুড়ে থাকে, এমন কাছ থেকে, সোজা করে, ভালো আলোয় আবার ছবি তুলুন।',
      m_cert: 'সার্টিফাই করা সংস্থা', m_certUnknown: 'সংস্থার নাম চেনা যায়নি। লোগোতে যে সংস্থার নাম আছে, সেটা আসল কি না নিজে দেখে নিন।',
      m_words: 'যে লেখা পাওয়া গেছে:',
      m_warn: 'মনে রাখুন: লোগো নকলও হতে পারে, বা মেয়াদ শেষ হয়ে যেতে পারে। নিশ্চিত হতে সংস্থার ওয়েবসাইটে পণ্যটা খুঁজে দেখুন। আর উপাদানের যাচাইয়ে হারাম কিছু পাওয়া গেলে সেটাকে গুরুত্ব দিন।',
      m_ocr: 'ছবি থেকে পড়া পুরো লেখা'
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
      camFail: 'The camera did not start. Use "Or use a photo of the barcode" below, or type the code.',
      camDenied: 'Camera permission was not given. Tap the 🔒 next to the address, allow the camera, then reload the page.',
      camNone: 'No camera was found on this device. Use a photo of the barcode or type the code.',
      camBusy: 'Another app is using the camera. Close it and try again.', libMissing: 'The scanner did not load. Check the internet and reload, or type the code.',
      photoFail: 'Could not read a barcode in the photo. Try closer, in good light.', scanning: 'Keep the barcode inside the white frame, 10-20 cm away, and hold still for a moment...',
      v_haram: 'Haram', v_doubtful: 'Doubtful', v_clear: 'No haram ingredient found', v_unknown: 'Unknown',
      s_haram: 'Because of the ingredients below', s_doubtful: 'Has ingredients of unclear source',
      s_clear: 'Nothing from the haram or doubtful list matched. This is not a halal certificate.',
      s_unknown: 'The database has no ingredient list for this product. Read the pack and type it below.',
      haram: 'Haram', doubtful: 'Doubtful', note: 'Note', cleared: 'OK', clearedBy: 'source given:',
      alsoAs: 'Also written as:', clearedTitle: 'Fine (the source is given)',
      found: 'What was found', ingredients: 'Ingredients (原材料名)', halalLabel: 'Halal label listed on Open Food Facts',
      veganLabel: 'Vegan/vegetarian label', fromAllergens: 'from allergen list', fromAdditives: 'from additives list',
      viewOnOff: 'View on Open Food Facts', manualProduct: 'Ingredients you typed', times: 'times',
      c_titleNew: 'Help everyone: add this product', c_titleEdit: 'Help everyone: add this product\'s ingredients',
      c_intro: 'Open Food Facts is free and filled in by ordinary people. Once you add it, anyone who scans this barcode will get a result. It takes 3-4 minutes.',
      c_easyTitle: 'Easiest way: the Open Food Facts app',
      c_easy1: 'Get the free app with the button below.', c_easy2: 'Open the app and scan this product\'s barcode.',
      c_easy3: 'Take the photos it asks for. Most important: the front, and a clear photo of the 原材料名 (ingredients) panel.',
      c_easy4: 'The app reads the text from the photo itself. Check it, then Save.',
      c_android: 'Android app', c_ios: 'iPhone app',
      c_webTitle: 'Or on the website (no app)',
      c_web1: 'Tap the button below. The first time, make a free account (with email).',
      c_web2: 'The barcode is already filled in. Type the product name.',
      c_web3: 'Add photos: the front, and the 原材料名 panel.',
      c_web4: 'Type the 原材料名 text exactly into "Ingredients", then Save.',
      c_webBtnNew: 'Add the product on the website', c_webBtnEdit: 'Add ingredients on the website',
      c_copy: 'Copy barcode', c_copied: 'Copied',
      c_tips: 'Tips: take photos straight on, in good light. Keep people\'s faces out of photos. What you add is open for everyone.',
      c_after: 'After adding, check this code here again. It can take a few minutes to show.',
      c_now: 'To know right now, type the 原材料名 from the pack into the "Check ingredients you type" box below.',
      h_title: 'Recent scans', h_clear: 'Clear all', h_confirm: 'Delete all recent scans?',
      h_help: 'Tap one to check it again with fresh data. This list stays on this phone only.', h_noName: 'Name unknown',
      m_title: 'Check a halal logo (beta)',
      m_beta: 'This feature is still experimental. It often cannot read a tilted logo or small text. "Not found" does not mean there is no logo: look for yourself.',
      m_help: 'Hold the phone straight and take the photo close up, so the halal logo fills most of the picture. The photo is read on this phone and is not sent anywhere.',
      m_pick: 'Photo of the halal logo', m_link: 'Halal logo on the pack? Check it with a photo',
      m_loading: 'Loading the text reader (about 3.5 MB the first time)...', m_reading: 'Reading text from the photo...',
      m_fail: 'The text reader did not load. Check the internet and try again.', m_badImg: 'Could not open that image.',
      m_v_halal: 'Halal mark found', m_v_not_cert: 'Not a halal certificate', m_v_none: 'No halal mark found',
      m_s_halal: 'The photo has the text of a halal mark.',
      m_s_not_cert: 'Found a mark that looks similar but is not a halal certificate.',
      m_s_none: 'Could not read "HALAL", "حلال" or "ハラール" in the photo. Try again so the logo fills the picture, straight on, in good light.',
      m_cert: 'Certifying body', m_certUnknown: 'The certifier name was not recognised. Check that the body named on the logo is real.',
      m_words: 'Text found:',
      m_warn: 'Remember: logos can be fake or expired. To be sure, look the product up on the certifier\'s website. If the ingredient check found something haram, take that seriously.',
      m_ocr: 'All text read from the photo'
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
    renderHistory();
    if (lastMark) renderMark(lastMark);
    if (last && last.notFound) showNotFound(last.notFound);
    else if (last) render(last);
  }
  $('langBtn').onclick = function () { lang = lang === 'bn' ? 'en' : 'bn'; localStorage.setItem('hhc-lang', lang); applyLang(); };

  // ---------- "add it to Open Food Facts" helper ----------
  var OFF = 'https://world.openfoodfacts.org/cgi/product.pl';
  var APP_ANDROID = 'https://play.google.com/store/apps/details?id=org.openfoodfacts.scanner';
  var APP_IOS = 'https://apps.apple.com/app/open-food-facts/id588797948';

  // isNew: product is not in the database at all; otherwise it exists but has no ingredients
  function contributeBox(code, isNew) {
    var c = encodeURIComponent(code);
    var web = isNew ? OFF + '?type=search_or_add&action=process&code=' + c : OFF + '?type=edit&code=' + c;
    var link = function (href, label, cls) {
      return '<a class="btn' + (cls ? ' ' + cls : '') + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + '</a>';
    };
    var steps = function (keys) { return '<ol>' + keys.map(function (k) { return '<li>' + esc(t(k)) + '</li>'; }).join('') + '</ol>'; };
    return '<div class="contribute">' +
      '<h2>' + esc(t(isNew ? 'c_titleNew' : 'c_titleEdit')) + '</h2>' +
      '<p>' + esc(t('c_intro')) + '</p>' +
      '<p class="code-line">JAN <strong>' + esc(code) + '</strong> ' +
        '<button type="button" class="small-btn" data-copy="' + esc(code) + '">' + esc(t('c_copy')) + '</button></p>' +
      '<h3>' + esc(t('c_easyTitle')) + '</h3>' + steps(['c_easy1', 'c_easy2', 'c_easy3', 'c_easy4']) +
      '<div class="btns">' + link(APP_ANDROID, t('c_android')) + link(APP_IOS, t('c_ios')) + '</div>' +
      '<details><summary>' + esc(t('c_webTitle')) + '</summary>' + steps(['c_web1', 'c_web2', 'c_web3', 'c_web4']) +
        '<div class="btns">' + link(web, t(isNew ? 'c_webBtnNew' : 'c_webBtnEdit'), 'secondary') + '</div></details>' +
      '<p class="muted">' + esc(t('c_tips')) + '</p>' +
      '<p class="muted">' + esc(t('c_after')) + ' ' + esc(t('c_now')) + '</p>' +
      '</div>';
  }

  $('result').addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var done = function () { b.textContent = t('c_copied'); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, function () {});
  });

  // ---------- result ----------
  function highlight(text, matches) {
    var shown = text.normalize('NFKC');
    var terms = [];
    matches.filter(function (m) { return m.level !== 'cleared'; }).forEach(function (m) {
      [m.term].concat((m.also || []).map(function (a) { return a.term; })).forEach(function (w) {
        terms.push({ s: w.normalize('NFKC'), level: m.level });
      });
    });
    terms.sort(function (a, b) { return b.s.length - a.s.length; });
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
    var lines = [];
    if (name) lines.push('<strong>' + esc(name) + '</strong>');
    if (p.brands) lines.push(esc(p.brands));
    if (p.code) lines.push('<span class="muted">JAN ' + esc(p.code) + '</span>');
    var badges = (res.halalLabel ? '<span class="badge">' + esc(t('halalLabel')) + '</span>' : '') +
                 (res.veganLabel ? '<span class="badge">' + esc(t('veganLabel')) + '</span>' : '');
    if (badges) lines.push(badges);
    if (lines.length || p.image_front_small_url) {   // no empty box when there is nothing to show
      h += '<div class="product">' +
           (p.image_front_small_url ? '<img src="' + esc(p.image_front_small_url) + '" alt="" onerror="this.remove()">' : '') +
           '<div>' + lines.join('<br>') + '</div></div>';
    }
    var srcOf = function (s) { return s === 'allergens' ? ' (' + t('fromAllergens') + ')' : s === 'additives' ? ' (' + t('fromAdditives') + ')' : ''; };
    var problems = res.matches.filter(function (m) { return m.level !== 'cleared'; });
    var cleared = res.matches.filter(function (m) { return m.level === 'cleared'; });
    if (problems.length) {
      h += '<h2>' + esc(t('found')) + '</h2><ul class="matches">';
      problems.forEach(function (m) {
        var also = (m.also || []).map(function (a) { return esc(a.term) + (a.count > 1 ? ' ×' + a.count : '') + esc(srcOf(a.source)); });
        h += '<li class="' + m.level + '"><span class="tag">' + esc(t(m.level)) + '</span><strong>' + esc(m.term) + '</strong>' +
             (m.count > 1 ? ' ×' + m.count : '') + esc(srcOf(m.source)) +
             (also.length ? '<br><span class="muted">' + esc(t('alsoAs')) + ' ' + also.join(', ') + '</span>' : '') +
             '<br>' + esc(m.reason[lang] || m.reason.en) + '</li>';
      });
      h += '</ul>';
    }
    if (cleared.length) {   // fine because the source is written; no warning text here
      h += '<h2>' + esc(t('clearedTitle')) + '</h2><ul class="matches">';
      cleared.forEach(function (m) {
        h += '<li class="cleared"><span class="tag">' + esc(t('cleared')) + '</span><strong>' + esc(m.term) + '</strong>' +
             (m.clearedBy ? ' · ' + esc(t('clearedBy')) + ' <strong>' + esc(m.clearedBy) + '</strong>' : '') + '</li>';
      });
      h += '</ul>';
    }
    var ings = res.ingredients || (r.manual ? [{ text: r.manual }] : []);
    ings.forEach(function (x) { h += '<h2>' + esc(t('ingredients')) + '</h2><div class="ing">' + highlight(x.text, res.matches) + '</div>'; });
    if (p.code) h += '<p class="muted"><a href="https://world.openfoodfacts.org/product/' + encodeURIComponent(p.code) +
                     '" target="_blank" rel="noopener">' + esc(t('viewOnOff')) + '</a></p>';
    if (p.code) h += '<p class="muted"><a href="#markCard">' + esc(t('m_link')) + '</a></p>';
    if (p.code && res.verdict === 'unknown') h += contributeBox(p.code, false);
    box.innerHTML = h; box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function message(html) { var box = $('result'); box.innerHTML = '<p>' + html + '</p>'; box.hidden = false; last = null; }
  function showNotFound(code) {
    var box = $('result');
    box.innerHTML = '<div class="verdict v-unknown">' + esc(t('v_unknown')) + '<small>' + esc(t('notFound')) + '</small></div>' +
                    contributeBox(code, true);
    box.hidden = false;
    last = { notFound: code };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- scan history (kept only in this browser) ----------
  var HKEY = 'hhc-history', HMAX = 50;
  function loadHistory() {
    try { var a = JSON.parse(localStorage.getItem(HKEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveHistory(a) { try { localStorage.setItem(HKEY, JSON.stringify(a)); } catch (e) { /* storage full or blocked */ } }

  // one entry per barcode; scanning it again moves it to the top with the new result
  function addHistory(code, product, verdict) {
    var p = product || {};
    var a = loadHistory().filter(function (x) { return x.code !== code; });
    a.unshift({ code: code, name: p.product_name_ja || p.product_name || p.product_name_en || '',
                brand: p.brands || '', img: p.image_front_small_url || '', verdict: verdict, time: Date.now() });
    saveHistory(a.slice(0, HMAX));
    renderHistory();
  }

  function renderHistory() {
    var a = loadHistory();
    $('historyCard').hidden = !a.length;
    var fmt = function (ms) {
      try { return new Date(ms).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); }
      catch (e) { return new Date(ms).toLocaleString(); }
    };
    $('historyList').innerHTML = a.map(function (x) {
      return '<li><button type="button" class="history-item" data-code="' + esc(x.code) + '">' +
        (x.img ? '<img src="' + esc(x.img) + '" alt="" onerror="this.remove()">' : '') +
        '<span class="h-text"><strong>' + esc(x.name || t('h_noName')) + '</strong>' +
        '<span class="muted">' + (x.brand ? esc(x.brand) + ' · ' : '') + 'JAN ' + esc(x.code) + '<br>' + esc(fmt(x.time)) + '</span></span>' +
        '<span class="h-verdict v-' + esc(x.verdict) + '">' + esc(t('v_' + x.verdict)) + '</span></button></li>';
    }).join('');
  }

  $('historyList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-code]');
    if (b) lookup(b.getAttribute('data-code'));
  });
  $('historyClear').onclick = function () {
    if (!confirm(t('h_confirm'))) return;
    saveHistory([]); renderHistory();
  };

  // ---------- lookup ----------
  function lookup(raw) {
    var b = HHC.checkBarcode(raw);
    if (!b.ok) { message(esc(t('badCode'))); return; }
    $('codeInput').value = b.code;
    message(esc(t('loading')) + (b.checksumOk ? '' : '<br>' + esc(t('badCheck'))));
    fetch(API + b.code + '.json?fields=' + FIELDS)
      .then(function (res) { return res.json().catch(function () { return { status: 0 }; }); })
      .then(function (data) {
        if (!data || data.status !== 1 || !data.product) { addHistory(b.code, null, 'unknown'); showNotFound(b.code); return; }
        data.product.code = data.product.code || b.code;
        last = { product: data.product, result: HHC.checkProduct(data.product) };
        addHistory(b.code, data.product, last.result.verdict);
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

  // ---------- halal logo photo (OCR runs in the browser with Tesseract.js) ----------
  var OCR_JS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var OCR_LANGS = 'https://tessdata.projectnaptha.com/4.0.0_fast'; // small "fast" models: eng+jpn ~3.5 MB, cached after first use
  var ocrWorker = null, lastMark = null;

  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s);
    });
  }
  function getOcr() {
    if (ocrWorker) return ocrWorker;
    ocrWorker = (window.Tesseract ? Promise.resolve() : loadScript(OCR_JS)).then(function () {
      // eng+jpn only: adding Arabic made OCR read the Latin "HALAL" as Arabic letters
      return Tesseract.createWorker(['eng', 'jpn'], 1, {
        langPath: OCR_LANGS,
        logger: function (m) {
          if (m && typeof m.progress === 'number' && /load|init/.test(m.status || '')) {
            $('markMsg').textContent = t('m_loading') + ' ' + Math.round(m.progress * 100) + '%';
          }
        }
      });
    });
    ocrWorker.catch(function () { ocrWorker = null; }); // allow a retry later
    return ocrWorker;
  }

  // OCR skips text inside a filled shape (a green circle logo) when the shape is small in
  // the photo, but reads it well once the shape fills the frame. So we read the whole
  // photo, then zoomed-in centre crops, as if the user had zoomed in on the logo.
  var CROPS = [1, 0.6, 0.4];
  function prepareImages(file) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var crops = CROPS.map(function (f) {
          var cw = img.width * f, ch = img.height * f, sc = 1000 / Math.max(cw, ch);
          var c = document.createElement('canvas'); c.width = Math.round(cw * sc); c.height = Math.round(ch * sc);
          var g = c.getContext('2d');
          g.drawImage(img, (img.width - cw) / 2, (img.height - ch) / 2, cw, ch, 0, 0, c.width, c.height);
          var d = g.getImageData(0, 0, c.width, c.height), px = d.data;
          for (var i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          g.putImageData(d, 0, 0);
          return c;
        });
        ok({ url: url, crops: crops });
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(); };
      img.src = url;
    });
  }

  function renderMark(m) {
    var r = m.result;
    var cls = r.status === 'halal' ? 'v-clear' : r.status === 'not_cert' ? 'v-doubtful' : 'v-unknown';
    var h = '<div class="mark-wrap"><img class="mark-photo" src="' + esc(m.url) + '" alt="">' +
            '<div class="verdict ' + cls + '">' + esc(t('m_v_' + r.status)) + '<small>' + esc(t('m_s_' + r.status)) + '</small></div></div>';
    if (r.words.length) h += '<p>' + esc(t('m_words')) + ' <strong>' + r.words.map(esc).join(', ') + '</strong></p>';
    if (r.status === 'halal') {
      if (r.certifiers.length) {
        h += '<ul class="matches">' + r.certifiers.map(function (c) {
          return '<li class="cleared"><span class="tag">' + esc(t('m_cert')) + '</span><strong>' + esc(c.name) + '</strong> (' + esc(c.country) + ')' +
                 (c.seen !== c.name ? '<br><span class="muted">' + esc(c.seen) + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
      } else {
        h += '<p class="muted">' + esc(t('m_certUnknown')) + '</p>';
      }
    }
    r.notCert.forEach(function (n) { h += '<ul class="matches"><li class="doubtful">' + esc(n.reason[lang] || n.reason.en) + '</li></ul>'; });
    if (r.status !== 'none') h += '<p class="muted">' + esc(t('m_warn')) + '</p>';
    if (m.text.trim()) h += '<details><summary class="muted">' + esc(t('m_ocr')) + '</summary><div class="ing">' + esc(m.text.trim()) + '</div></details>';
    $('markResult').innerHTML = h;
  }

  $('markInput').onchange = function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    $('markResult').innerHTML = '';
    $('markMsg').textContent = t('m_loading');
    var pics;
    prepareImages(file)
      .then(function (p) { pics = p; return getOcr().catch(function () { throw 'ocr'; }); })
      .then(function (worker) {
        // read each crop in turn; stop as soon as a halal mark is found
        var text = '';
        var step = function (i) {
          if (i >= pics.crops.length) return text;
          $('markMsg').textContent = t('m_reading') + ' (' + (i + 1) + '/' + pics.crops.length + ')';
          return worker.recognize(pics.crops[i]).then(function (res) {
            text += res.data.text + '\n';
            return HHC.findHalalMark(text).status === 'halal' ? text : step(i + 1);
          });
        };
        return step(0);
      })
      .then(function (text) {
        $('markMsg').textContent = '';
        if (lastMark) URL.revokeObjectURL(lastMark.url);
        lastMark = { url: pics.url, text: text, result: HHC.findHalalMark(text) };
        renderMark(lastMark);
        $('markCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (err) { $('markMsg').textContent = t(err === 'ocr' ? 'm_fail' : 'm_badImg'); });
  };

  // ---------- camera ----------
  // The phone's own BarcodeDetector is used when it can read EAN (Android Chrome).
  // Otherwise (iPhone, desktop) the same API comes from zxing-cpp compiled to wasm,
  // loaded only the first time. It reads the full camera image, so small or
  // slightly blurred barcodes still work.
  var ZXING_JS = ['https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js',
                  'https://unpkg.com/barcode-detector@3.2.6/dist/iife/ponyfill.js']; // second one if the first fails
  var FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  var detectorP = null, stream = null, scanning = false;

  function getDetector() {
    if (detectorP) return detectorP;
    var native = window.BarcodeDetector && BarcodeDetector.getSupportedFormats
      ? BarcodeDetector.getSupportedFormats().then(function (f) { return f.indexOf('ean_13') !== -1; }, function () { return false; })
      : Promise.resolve(false);
    detectorP = native.then(function (ok) {
      if (ok) return new BarcodeDetector({ formats: FORMATS });
      var load = window.BarcodeDetectionAPI ? Promise.resolve()
        : loadScript(ZXING_JS[0]).catch(function () { return loadScript(ZXING_JS[1]); });
      return load.then(function () {
        return new BarcodeDetectionAPI.BarcodeDetector({ formats: FORMATS });
      });
    });
    detectorP.catch(function () { detectorP = null; }); // allow a retry
    return detectorP;
  }

  // Turn the browser's camera error into a plain message (never show the raw English error)
  function camErrorKey(err) {
    var s = String((err && (err.name || err.message)) || err || '');
    if (/NotAllowed|Permission|denied|Security/i.test(s)) return 'camDenied';
    if (/NotFound|DevicesNotFound|Overconstrained|no camera|not found/i.test(s)) return 'camNone';
    if (/NotReadable|TrackStart|in use|Could not start/i.test(s)) return 'camBusy';
    return 'camFail';
  }

  function stopScan() {
    scanning = false;
    $('stopBtn').hidden = true; $('scanBtn').hidden = false; $('reader').hidden = true;
    if (stream) { stream.getTracks().forEach(function (tr) { tr.stop(); }); stream = null; }
    $('camVideo').srcObject = null;
  }

  var detectErrors = 0;
  function scanLoop(det) {
    var v = $('camVideo');
    if (!scanning) return;
    var next = function () { if (scanning) setTimeout(function () { scanLoop(det); }, 120); };
    if (v.readyState < 2) { next(); return; }
    det.detect(v).then(function (codes) {
      detectErrors = 0;
      if (!scanning) return;
      var hit = codes.filter(function (c) { return HHC.checkBarcode(c.rawValue).checksumOk; })[0];
      if (!hit) { next(); return; }
      if (navigator.vibrate) navigator.vibrate(80);
      $('scanMsg').textContent = '';
      stopScan();
      lookup(hit.rawValue);
    }, function () {
      // the decoder itself keeps failing (e.g. its wasm file did not download): say so instead of waiting forever
      if (++detectErrors >= 15) { stopScan(); detectorP = null; $('scanMsg').textContent = t('libMissing'); return; }
      next();
    });
  }

  $('scanBtn').onclick = function () {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('scanMsg').textContent = t('camNeedHttps'); return;
    }
    $('scanBtn').hidden = true; $('stopBtn').hidden = false; $('scanMsg').textContent = t('scanning');
    scanning = true; detectErrors = 0;
    // ask for a sharp picture: high resolution, back camera, continuous autofocus where supported
    var cam = navigator.mediaDevices.getUserMedia({ audio: false, video: {
      facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    Promise.all([cam, getDetector().catch(function () { throw 'lib'; })])
      .then(function (res) {
        stream = res[0];
        if (!scanning) { stopScan(); return; }
        var track = stream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
        if (caps.focusMode && caps.focusMode.indexOf('continuous') !== -1) {
          track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
        }
        var v = $('camVideo');
        v.srcObject = stream; $('reader').hidden = false;
        return v.play().then(function () { scanLoop(res[1]); });
      })
      .catch(function (err) {
        cam.then(function (s) { s.getTracks().forEach(function (tr) { tr.stop(); }); }, function () {});
        $('scanMsg').textContent = t(err === 'lib' ? 'libMissing' : camErrorKey(err));
        stopScan();
      });
  };
  $('stopBtn').onclick = stopScan;
  // free the camera when the user leaves the page or switches app
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && scanning) { stopScan(); $('scanMsg').textContent = ''; }
  });

  $('photoInput').onchange = function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    $('scanMsg').textContent = t('loading');
    var bmp;
    Promise.all([createImageBitmap(file), getDetector().catch(function () { throw 'lib'; })])
      .then(function (res) {
        bmp = res[0];
        var det = res[1];
        return det.detect(bmp).then(function (codes) {
          if (codes.length) return codes;
          // very large photos: try once more at a smaller size
          var sc = 1600 / Math.max(bmp.width, bmp.height);
          if (sc >= 1) return codes;
          var c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
          c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
          return det.detect(c);
        });
      })
      .then(function (codes) {
        var hit = codes.filter(function (c) { return HHC.checkBarcode(c.rawValue).ok; })[0];
        if (!hit) { $('scanMsg').textContent = t('photoFail'); return; }
        $('scanMsg').textContent = '';
        lookup(hit.rawValue);
      })
      .catch(function (err) { $('scanMsg').textContent = t(err === 'lib' ? 'libMissing' : 'photoFail'); })
      .then(function () { if (bmp && bmp.close) bmp.close(); });
  };

  applyLang();
})();
