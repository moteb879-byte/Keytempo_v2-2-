/* global createHistoryStore */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const capture = $("capture");
  const track = $("word-track");
  const viewport = $("viewport");
  const caret = $("caret");
  const dialog = $("guide-dialog");

  // A shuffled deck visits every entry once before refilling. Arabic prompts have no vowel marks.
  const wordBanks = {
    en: [
      "after again air all along also always another answer any apple around ask autumn away back",
      "bag ball bank beach bear beautiful because become bed before begin below best better between big",
      "bird black blue boat body book both box branch bread break bridge bring bright brown build busy",
      "call calm can carry catch chair change chapter check child city clean clear climb close cloud coast",
      "cold color come common corner could country cover create cross cup cycle dance dark date day deep",
      "desk detail different direction door down draw dream drink drive drop each early earth east easy",
      "edge end enough enter even evening ever every example eye face fact fall family far farm fast feel",
      "field find fine fire first fish five floor flower fly follow food foot forest form four free fresh",
      "friend from front full fun future game garden gentle get gift give glass go gold good grass great",
      "green ground group grow guess guide hand happy hard have head hear heart heat heavy help here high",
      "hill hold home hope hour house idea keep kind know lake land large last late laugh leaf learn leave",
      "left less letter life lift light like line list listen little live local long look lost love low",
      "make many map mark market may mean meet middle might mile mind minute mist moment money month moon",
      "more morning most mother move much music must name near need never new next nice night north note",
      "number ocean often old once one only open order other our out over own page paint pair paper park",
      "part pass path people person pick picture piece place plan plane plant plate play point pool possible",
      "power press price print problem pull push put quiet rain reach read ready real red rest return rich",
      "ride right rise river road rock roll room root round rule run safe sail same sand save say scene",
      "school sea search season seat second see seed seem self sell send sense serve set shade shadow shape",
      "share shell shine ship shirt short show side sight sign simple since sing sit six size skill skin",
      "sky sleep slow small smile snow soft soil some song soon sound soup south space speak speed spell",
      "spend spring square stand star start state stay step still stone stop store story street strong study",
      "such sugar summer sun sure sweet swim table take talk tall task taste teach team tell ten test than",
      "that their them then there these they thick thin thing think third this those though thought thread",
      "three through throw tide time today together tone tool top touch town track trade train travel tree",
      "trip true trust try turn two under unit until use usual valley value very view visit voice wait walk",
      "wall want warm wash watch water wave way weather week weight well went west what wheel when where",
      "which while white whole wide will wind window wing winter wish with within wood word work world",
      "would wrap write year yellow yes yet young your zero",
    ]
      .join(" ")
      .split(" "),
    ar: [
      "أنا نحن أنت هو هي هم هذا هذه ذلك تلك هنا هناك الآن اليوم غدا أمس صباح مساء ليل نهار",
      "وقت ساعة دقيقة يوم أسبوع شهر سنة عام لحظة بداية نهاية مرة دائما أحيانا قريبا بعيدا",
      "بيت باب نافذة سقف حائط غرفة مطبخ مجلس طاولة كرسي سرير رف مفتاح مصباح ضوء ظل لون",
      "مدينة قرية حي شارع طريق جسر سوق متجر مدرسة جامعة مكتبة حديقة ملعب مطار محطة مكتب",
      "أرض سماء شمس قمر نجم سحاب مطر ريح هواء بحر نهر بحيرة شاطئ موج رمل صخر حجر جبل واد",
      "سهل غابة شجرة نخلة غصن ورق زهرة ورد عشب زرع حقل ثمرة بذرة حبة تراب طين ربيع صيف",
      "خريف شتاء برد حر دفء طقس نسيم فجر ظهر عصر غروب فلك وطن بلد مكان جهة شمال جنوب شرق غرب",
      "أب أم أخ أخت جد جدة ابن بنت طفل أسرة عائلة صديق جار ضيف معلم طالب طبيب عامل كاتب قارئ",
      "عين يد رأس وجه قلب عقل صوت قدم اسم عمر حلم أمل فرح حب لطف صبر عمل علم فهم فكر رأي",
      "سؤال جواب خبر قصة شعر لغة كلمة حرف جملة نص صفحة كتاب قلم دفتر ورقة رسم صورة درس فصل",
      "رقم حساب عدد شكل خط نقطة دائرة مربع طول عرض حجم وزن نوع جزء نصف زوج فرق مثال فكرة",
      "طعام خبز ماء حليب تمر عسل ملح سكر أرز فاكهة تفاح موز عنب ليمون زيت كوب صحن طبق",
      "كبير صغير طويل قصير واسع ضيق عال قريب بعيد جديد قديم نادر صعب خفيف ثقيل سريع بطيء",
      "جميل لطيف هادئ سعيد نظيف واضح مفيد مهم بسيط حلو ناعم دافئ بارد كامل أول آخر واحد",
      "قبل بعد عند بين تحت فوق خلف أمام حول داخل خارج مع من إلى عن على في حتى منذ كل بعض",
      "ذهب عاد جاء دخل خرج جلس وقف مشى سار جرى نام قام فتح أغلق أخذ ترك رفع وضع حمل سأل",
      "أجاب كتب قرأ رتب لعب حسب حفظ عرف سمع قال رأى وجد بحث جمع صنع بنى بدأ وصل عبر تعلم",
      "يوميا معا حقا جدا ربما كيف أين متى لماذا كم هل إذا ثم أو لكن مثل أيضا سيارة قطار قارب",
      "سفر رحلة لعبة كرة سباق فريق مهارة تمرين نشاط تجربة نجاح هدف نتيجة فرصة خطوة عادة",
    ]
      .join(" ")
      .split(" "),
  };

  const copy = {
    en: {
      title: "Typing test",
      resultTitle: "Test results",
      ready: "Ready",
      running: "Typing",
      done: "Complete",
      readyHint: "Your first key starts the timer.",
      runningHint: "Press Space for the next word. Backspace to correct.",
      settings: "Test settings",
      language: "Language",
      duration: "Duration",
      restart: "Restart",
      timeLeft: "Time remaining",
      speedName: "Words per minute",
      wpm: "WPM",
      accuracy: "Accuracy",
      inputLabel: "Type the displayed words",
      keyGuide: "Key guide",
      nextKey: "Next key",
      correct: "Correct characters",
      incorrect: "Incorrect characters",
      tryAgain: "Try again",
      toRestart: "to restart",
      guide: "Test guide",
      close: "Close",
      seconds: "seconds",
      shortSec: "s",
      zenMode: "Zen mode",
      keepClock: "Keep the timer visible in Zen mode",
      keySound: "Keyboard sound",
      colorTheme: "Color theme",
      darkSlate: "Dark Slate",
      retroTerminal: "Retro Terminal",
      lightPaper: "Light Paper",
      soundUnavailable: "Keyboard sound is unavailable in this browser",
      weakKeys: "Weakest Keys",
      cleanRun: "No missed keys this round.",
      few: "Fewer",
      many: "More misses",
      spaceKey: "Space",
      missGuide:
        "Each mistype counts against the character the prompt expected, including Space. Correcting it keeps the miss in your heatmap.",
      zenGuide:
        "Use the focus icon to turn Zen mode on or off. Move the pointer, tap the screen, or press Escape to reveal the controls while typing.",
      guideTyping:
        "Type each word and press Space to move on. Use Backspace to fix a mistake, even in the previous word.",
      guideSpeed: "Every five correct characters left in your text count as one word. Spaces count too.",
      guideAccuracy:
        "Accuracy is the percentage of typed characters that were correct. The counts include attempts you later erased.",
    },
    ar: {
      title: "اختبار سرعة الكتابة",
      resultTitle: "نتائج الاختبار",
      ready: "جاهز",
      running: "جارٍ الاختبار",
      done: "اكتمل الاختبار",
      readyHint: "يبدأ الوقت مع أول حرف.",
      runningHint: "اضغط المسافة للكلمة التالية، واستخدم الحذف للتصحيح.",
      settings: "إعدادات الاختبار",
      language: "اللغة",
      duration: "المدة",
      restart: "إعادة البدء",
      timeLeft: "الوقت المتبقي",
      speedName: "كلمة في الدقيقة",
      wpm: "كلمة/د",
      accuracy: "الدقة",
      inputLabel: "اكتب الكلمات المعروضة",
      keyGuide: "دليل المفاتيح",
      nextKey: "المفتاح التالي",
      correct: "الأحرف الصحيحة",
      incorrect: "الأحرف الخاطئة",
      tryAgain: "حاول مجددا",
      toRestart: "لإعادة البدء",
      guide: "دليل الاختبار",
      close: "إغلاق",
      seconds: "ثانية",
      shortSec: "ث",
      zenMode: "وضع التركيز",
      keepClock: "إظهار المؤقت في وضع التركيز",
      keySound: "صوت المفاتيح",
      colorTheme: "مظهر التطبيق",
      darkSlate: "أردوازي داكن",
      retroTerminal: "شاشة طرفية قديمة",
      lightPaper: "ورق فاتح",
      soundUnavailable: "هذا المتصفح لا يدعم صوت المفاتيح",
      weakKeys: "أكثر المفاتيح خطأً",
      cleanRun: "لم تسجّل أي أخطاء في هذه الجولة.",
      few: "أقل",
      many: "أخطاء أكثر",
      spaceKey: "مسافة",
      missGuide: "يُحسب الخطأ على الحرف المطلوب، بما في ذلك المسافة. تحتفظ الخريطة بالخطأ حتى بعد تصحيحه.",
      zenGuide:
        "استخدم زر التركيز لتشغيل الوضع أو إيقافه. حرّك المؤشر أو المس الشاشة أو اضغط مفتاح الهروب لإظهار عناصر التحكم أثناء الكتابة.",
      guideTyping:
        "اكتب كل كلمة ثم اضغط المسافة للانتقال إلى التالية. استخدم مفتاح الحذف لتصحيح أي خطأ، حتى في الكلمة السابقة.",
      guideSpeed: "تحسب كل خمسة أحرف صحيحة باقية في النص كلمة واحدة. تدخل المسافات الصحيحة في الحساب أيضا.",
      guideAccuracy:
        "الدقة هي نسبة الأحرف الصحيحة من جميع الأحرف التي كتبتها. يشمل العدد المحاولات التي صححتها لاحقا.",
    },
  };

  let segmenter;
  function graphemes(text) {
    // Arabic presentation-form ligatures compare as the underlying letters.
    const normalized = text
      .replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/gu, (c) => c.normalize("NFKC"))
      .normalize("NFC");
    // No combining marks, surrogate pairs or joiners in this common path.
    if (/^[\x20-\x7eء-ي٠-٩،؛؟]+$/u.test(normalized)) return normalized.split("");
    if (typeof Intl.Segmenter === "function") {
      segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
      return Array.from(segmenter.segment(normalized), (part) => part.segment);
    }
    const result = [];
    for (const ch of normalized) {
      if (/\p{Mark}/u.test(ch) && result.length) result[result.length - 1] += ch;
      else result.push(ch);
    }
    return result;
  }

  // These rows describe physical ANSI key positions. The Arabic labels follow Arabic 101.
  // Each entry contains a code, English label, Arabic label (if different), and relative width.
  const keyboardRows = [
    [
      ["Backquote", "\u0060", "ذ"],
      ...Array.from("1234567890", (n) => ["Digit" + n, n]),
      ["Minus", "-"],
      ["Equal", "="],
      ["Backspace", "⌫", null, 2.1],
    ],
    [
      ["Tab", "Tab", null, 1.55],
      ["KeyQ", "Q", "ض"],
      ["KeyW", "W", "ص"],
      ["KeyE", "E", "ث"],
      ["KeyR", "R", "ق"],
      ["KeyT", "T", "ف"],
      ["KeyY", "Y", "غ"],
      ["KeyU", "U", "ع"],
      ["KeyI", "I", "ه"],
      ["KeyO", "O", "خ"],
      ["KeyP", "P", "ح"],
      ["BracketLeft", "[", "ج"],
      ["BracketRight", "]", "د"],
      ["Backslash", "\\", null, 1.55],
    ],
    [
      ["CapsLock", "Caps", null, 1.85],
      ["KeyA", "A", "ش"],
      ["KeyS", "S", "س"],
      ["KeyD", "D", "ي"],
      ["KeyF", "F", "ب"],
      ["KeyG", "G", "ل"],
      ["KeyH", "H", "ا"],
      ["KeyJ", "J", "ت"],
      ["KeyK", "K", "ن"],
      ["KeyL", "L", "م"],
      ["Semicolon", ";", "ك"],
      ["Quote", "'", "ط"],
      ["Enter", "Enter", null, 2.3],
    ],
    [
      ["ShiftLeft", "Shift", null, 2.35],
      ["KeyZ", "Z", "ئ"],
      ["KeyX", "X", "ء"],
      ["KeyC", "C", "ؤ"],
      ["KeyV", "V", "ر"],
      ["KeyB", "B", "لا"],
      ["KeyN", "N", "ى"],
      ["KeyM", "M", "ة"],
      ["Comma", ",", "و"],
      ["Period", ".", "ز"],
      ["Slash", "/", "ظ"],
      ["ShiftRight", "Shift", null, 2.85],
    ],
    [
      ["ControlLeft", "Ctrl", null, 1.3],
      ["MetaLeft", "◆", null, 1.2],
      ["AltLeft", "Alt", null, 1.2],
      ["Space", "", null, 6.4],
      ["AltRight", "Alt", null, 1.2],
      ["MetaRight", "◆", null, 1.2],
      ["ContextMenu", "Fn", null, 1.2],
      ["ControlRight", "Ctrl", null, 1.3],
    ],
  ];

  const formatters = {};
  let language = "en";
  let seconds = 30;
  let state;
  let deck = [];
  let words = [];
  let lastDrawnWord = "";
  let passageStream = null;
  let paintedRecords = 0;
  let activeWord = null;
  let nextWordHighlight = null;
  let composing = false;
  let tabHeld = false;
  let timerId = 0;
  let transitionId = 0;
  let blinkId = 0;
  let paintId = 0;
  let jumpCaret = true;
  let nextKeys = [];
  const keyEls = new Map();
  const keyForCharacter = new Map();
  const flashTimers = new Map();
  const digits = (n) => {
    if (language === "en" && Number.isInteger(n) && n >= 0 && n < 1000) return String(n);
    formatters[language] ??= new Intl.NumberFormat(language === "en" ? "en" : "ar-SA-u-nu-arab");
    return formatters[language].format(n);
  };
  const percent = (n) => digits(n) + (language === "ar" ? "٪" : "%");
  const durationText = (n) =>
    n >= 60
      ? digits(Math.floor(n / 60)) + ":" + digits(n % 60).padStart(2, digits(0))
      : digits(n) + (language === "ar" ? " " : "") + copy[language].shortSec;

  // Appearance preferences retain their original storage key.
  const initialSettings = { theme: "slate", zen: true, clock: true, sound: false };
  const settings = { ...initialSettings };
  const storageKey = "keytempo.settings.v2";
  let WebAudio;
  try {
    WebAudio = window.AudioContext || window.webkitAudioContext;
  } catch {}
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    if (["slate", "terminal", "paper"].includes(saved.theme)) settings.theme = saved.theme;
    for (const key of ["zen", "clock", "sound"]) {
      if (typeof saved[key] === "boolean") settings[key] = saved[key];
    }
  } catch {
    /* The test also works when a browser restricts local storage. */
  }
  if (!WebAudio) settings.sound = false;

  function displaySettings() {
    if (document.documentElement.dataset.theme !== settings.theme)
      document.documentElement.dataset.theme = settings.theme;
    $("theme-select").value = settings.theme;
    $("zen-control").setAttribute("aria-pressed", String(settings.zen));
    $("keep-clock").checked = settings.clock;
    document.body.classList.toggle("zen-timer", settings.clock);
    $("sound-control").setAttribute("aria-pressed", String(settings.sound));
    $("sound-control").disabled = !WebAudio;
    $("sound-control").title = copy[language][WebAudio ? "keySound" : "soundUnavailable"];
    $("sound-symbol").setAttribute("href", settings.sound ? "#i-volume" : "#i-mute");
    // Mirror the three --page tokens without forcing style calculation mid-render.
    document.querySelector('meta[name="theme-color"]').content = {
      slate: "#151622",
      paper: "#f5f1e8",
      terminal: "#000000",
    }[settings.theme];
  }
  function saveSettings() {
    displaySettings();
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      /* Keep the setting for this visit. */
    }
  }

  function revealControls() {
    document.body.classList.remove("zen-writing");
  }
  function focusOnText() {
    if (settings.zen && state.phase === "running" && document.activeElement === capture && !dialog.open) {
      document.body.classList.add("zen-writing");
    }
  }

  // Synthesize and cache both samples after a user gesture. Only a short-lived
  // source node is needed per stroke, even on keyboards with a high repeat rate.
  let soundBank = null;
  let resuming = null;
  const ringing = new Set();
  function switchBuffer(context, isError) {
    const rate = context.sampleRate;
    const duration = isError ? 0.085 : 0.045;
    const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const wave = buffer.getChannelData(0);
    let lowPass = 0;
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      lowPass += (isError ? 0.045 : 0.4) * (noise - lowPass);
      const attackRelease = Math.min(1, t / 0.0009, (duration - t) / 0.005);
      if (isError) {
        const body = Math.sin(2 * Math.PI * (142 * t - 270 * t * t));
        wave[i] = attackRelease * (0.74 * body * Math.exp(-53 * t) + 0.45 * lowPass * Math.exp(-78 * t));
      } else {
        const snap = 0.67 * (noise - lowPass) * Math.exp(-520 * t);
        const shell = 0.32 * Math.sin(2 * Math.PI * 1090 * t) * Math.exp(-162 * t);
        const release = t > 0.007 ? 0.22 * lowPass * Math.exp(-220 * (t - 0.007)) : 0;
        wave[i] = attackRelease * (snap + shell + release);
      }
    }
    wave[wave.length - 1] = 0;
    return buffer;
  }
  function wakeSound() {
    if ((!settings.sound && !prefs.metro) || !WebAudio) return;
    try {
      if (!soundBank) {
        const context = new WebAudio();
        const output = context.createGain();
        output.gain.value = 0.18;
        output.connect(context.destination);
        soundBank = {
          context,
          output,
          click: switchBuffer(context, false),
          thud: switchBuffer(context, true),
        };
      }
      if (soundBank.context.state !== "running" && !resuming) {
        resuming = soundBank.context
          .resume()
          .catch(() => {})
          .finally(() => {
            resuming = null;
          });
      }
    } catch {
      /* Audio availability cannot block input or scoring. */
    }
  }
  function soundStroke(isError = false) {
    if (!settings.sound) return;
    wakeSound();
    if (!soundBank || soundBank.context.state === "closed") return;
    if (ringing.size >= 12) {
      const oldest = ringing.values().next().value;
      oldest.stop();
      ringing.delete(oldest);
    }
    const source = soundBank.context.createBufferSource();
    source.buffer = isError ? soundBank.thud : soundBank.click;
    if (!isError && source.playbackRate)
      source.playbackRate.value = { classicTone: 1, softTone: 0.68, crispTone: 1.55 }[prefs.keyTone];
    source.connect(soundBank.output);
    ringing.add(source);
    source.onended = () => {
      source.disconnect();
      ringing.delete(source);
    };
    source.start();
  }

  function shuffledDeck(items, previous) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [result[i], result[other]] = [result[other], result[i]];
    }
    const last = result.length - 1;
    if (last > 0 && result[last] === previous) [result[0], result[last]] = [result[last], result[0]];
    return result;
  }

  function drawWord() {
    if (!deck.length) deck = shuffledDeck(wordBanks[language], lastDrawnWord);
    lastDrawnWord = deck.pop();
    return lastDrawnWord;
  }

  // A phone can show the next key without laying out the full keyboard.
  // Remember each layout separately so rotating a device does not overwrite a preference.
  const compactGuide = matchMedia("(max-width: 600px)");
  const guideButton = $("toggle-guide");
  const guideKeys = $("guide-keys");
  const guidePreference = () => "keytempo.guide." + (compactGuide.matches ? "compact" : "wide");
  function setGuide(open) {
    guideButton.setAttribute("aria-expanded", String(open));
    if (open && state) renderKeyboard();
    guideKeys.hidden = !open;
    guideButton.closest("section").classList.toggle("folded", !open);
  }
  function restoreGuide() {
    let open = !compactGuide.matches;
    try {
      const saved = localStorage.getItem(guidePreference());
      if (saved === "open" || saved === "closed") open = saved === "open";
    } catch {}
    setGuide(open);
  }
  guideButton.onclick = (event) => {
    setGuide(guideKeys.hidden);
    refocusAfterClick(event);
    try {
      localStorage.setItem(guidePreference(), guideKeys.hidden ? "closed" : "open");
    } catch {}
  };
  restoreGuide();
  compactGuide.addEventListener?.("change", restoreGuide);

  let keyboardLanguage;
  function buildKeyboard(layout = state.layout) {
    if (keyboardLanguage === layout) {
      for (const key of keyEls.values()) key.classList.remove("pressed", "bad");
      return;
    }
    keyboardLanguage = layout;
    keyEls.clear();
    keyForCharacter.clear();
    nextKeys = [];
    keyForCharacter.set(" ", ["Space"]);
    keyboardMap();
    if (guideKeys.hidden) $("keyboard").replaceChildren();
    else renderKeyboard();
  }

  // Scoring, drills and the next key use the layout map without needing any visual keys.
  // Create the 61 keycaps only when a guide or an error heatmap actually needs them.
  function renderKeyboard() {
    if (keyEls.size) return;
    const fragment = document.createDocumentFragment();
    for (const row of keyboardRows) {
      const rowEl = document.createElement("div");
      rowEl.className = "key-row";
      for (const [code, en, ar, units = 1] of row) {
        const el = document.createElement("span");
        const label = keyboardLanguage === "ar" && ar ? ar : en;
        el.className = "keycap";
        el.dataset.code = code;
        if (units !== 1) el.classList.add("mod");
        if (code === "Space") el.classList.add("space");
        if (code === "KeyF" || code === "KeyJ") el.classList.add("home");
        if (keyboardLanguage === "ar" && ar) el.classList.add("letter");
        el.style.setProperty("--units", units);
        el.textContent = label;
        rowEl.append(el);
        const key = physical.get(label.toLowerCase());
        if (key) el.style.setProperty("--zone", String(key.zone * 38 + 8));
        if (nextKeys.includes(code)) el.classList.add("next");
        keyEls.set(code, el);
      }
      fragment.append(rowEl);
    }
    $("keyboard").replaceChildren(fragment);
  }

  function showNextKey(glyph) {
    const keys = keyForCharacter.get(glyph) || [];
    for (const code of nextKeys) if (!keys.includes(code)) keyEls.get(code)?.classList.remove("next");
    for (const code of keys) if (!nextKeys.includes(code)) keyEls.get(code)?.classList.add("next");
    nextKeys = keys;
    const label = glyph === " " ? "␣" : glyph.toLocaleUpperCase(language);
    if ($("next-key").textContent !== label) $("next-key").textContent = label;
  }

  function flashKey(code, bad = false) {
    const el = keyEls.get(code);
    if (!el || guideKeys.hidden || state.keyboardHidden) return;
    clearTimeout(flashTimers.get(code));
    el.classList.add("pressed");
    el.classList.toggle("bad", bad);
    flashTimers.set(
      code,
      setTimeout(() => {
        el.classList.remove("pressed", "bad");
        flashTimers.delete(code);
      }, 110),
    );
  }

  function translateControls(root, strings) {
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      if (el.textContent !== strings[el.dataset.i18n]) el.textContent = strings[el.dataset.i18n];
    });
    root.querySelectorAll("[data-aria]").forEach((el) => {
      const label = strings[el.dataset.aria];
      if (el.getAttribute("aria-label") !== label) el.setAttribute("aria-label", label);
    });
    root.querySelectorAll("[data-title]").forEach((el) => {
      const title = strings[el.dataset.title];
      if (el.title !== title) el.title = title;
    });
    root.querySelectorAll("[data-lang]").forEach((el) => {
      const pressed = String(el.dataset.lang === language);
      if (el.getAttribute("aria-pressed") !== pressed) el.setAttribute("aria-pressed", pressed);
    });
  }
  let localized;
  function localize() {
    if (localized === language) {
      displaySettings();
      return;
    }
    localized = language;
    const strings = copy[language];
    if (document.documentElement.lang !== language) {
      document.documentElement.lang = language;
      document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    }
    const title =
      language === "en"
        ? "Typing practice and speed test | Keytempo"
        : "تدريب واختبار سرعة الكتابة | Keytempo";
    if (document.title !== title) document.title = title;
    document.querySelectorAll("[data-page]").forEach((a) => {
      const href = language + "/" + a.dataset.page + "/";
      if (a.getAttribute("href") !== href) a.href = href;
    });
    capture.lang = language;
    capture.dir = document.documentElement.dir;
    translateControls(document, strings);
    displaySettings();
  }

  const durationGroup = $("quick-duration");
  function syncDurations() {
    const timed = prefs.format === "timed";
    durationGroup.hidden = !timed;
    if (!timed) return;
    if (!durationGroup.childElementCount) {
      for (const value of Tempo.durations) {
        const button = document.createElement("button");
        button.type = "button";
        button.value = value;
        button.onclick = () => {
          if (prefs.format !== "timed" || state.phase !== "ready") return;
          // Change only the deadline setting. Keep the exact text the user is looking at.
          if (seconds !== Number(value)) {
            seconds = Number(value);
            prefs.durationChoice = value;
            $("time-progress").max = seconds;
            persistTraining();
            syncDurations();
            updateReadouts();
          }
          capture.focus({ preventScroll: true });
        };
        durationGroup.append(button);
      }
    }
    for (const button of durationGroup.children) {
      const n = Number(button.value);
      button.textContent = n < 60 ? durationText(n) : digits(n / 60) + tr("shortMinute");
      button.setAttribute("aria-pressed", String(n === seconds));
    }
  }
  function setPhase(phase) {
    state.phase = phase;
    document.body.dataset.phase = phase;
    if (prefs.format === "timed") {
      for (const button of durationGroup.children) button.disabled = phase !== "ready";
    }
    const strings = copy[language];
    if ($("status-text").textContent !== strings[phase]) $("status-text").textContent = strings[phase];
    if (phase === "running") {
      focusOnText();
      if (!finePointer() && settings.zen)
        requestAnimationFrame(() => {
          if (document.body.classList.contains("zen-writing") && window.visualViewport) {
            const area = window.visualViewport;
            const box = viewport.getBoundingClientRect();
            const delta = box.top - area.offsetTop - (area.height - box.height) / 2;
            if (delta > 30) window.scrollBy(0, delta);
          }
        });
    } else revealControls();
    const skip = document.querySelector(".skip");
    if (phase === "done") {
      skip.setAttribute("href", "#results");
      skip.textContent = strings.resultTitle;
    } else if (skip.getAttribute("href") !== "#capture") {
      skip.setAttribute("href", "#capture");
      skip.textContent = strings.skip;
    }
    const title = phase === "done" ? strings.resultTitle : strings.title;
    if ($("page-heading").textContent !== title) $("page-heading").textContent = title;

    if (phase === "ready") {
      $("zen-hint").textContent = strings[finePointer() ? "zenHint" : "zenTouchHint"];
    }
    const description =
      phase === "done"
        ? tr(prefs.format)
        : phase === "ready"
          ? prefs.format === "count"
            ? language === "ar"
              ? "ينتهي التمرين عند " + digits(state.limit) + " كلمة، حتى لو لم تكتمل الجملة."
              : "Stops at " + digits(state.limit) + " words, even mid-sentence."
            : strings[finePointer() ? "readyHint" : "touchHint"]
          : strings.runningHint;
    if ($("description").textContent !== description) $("description").textContent = description;
  }

  // Keep words as continuous text. Native text ranges color each glyph without separating
  // Arabic joining forms or positioning the caret with a guessed character width.
  const nativeHighlights = !!(window.CSS?.highlights && typeof window.Highlight === "function");
  const highlights = nativeHighlights ? { correct: new Highlight(), error: new Highlight() } : null;
  if (nativeHighlights) {
    CSS.highlights.set("keytempo-correct", highlights.correct);
    CSS.highlights.set("keytempo-error", highlights.error);
  }

  function ensureWords(count, existing = null) {
    if (words.length >= count) return;
    const fragment = document.createDocumentFragment();
    const wanted = Math.min(state.limit, Math.max(count, words.length + (compactGuide.matches ? 24 : 40)));
    while (words.length < wanted) {
      const { text, startsParagraph } = passageStream ? passageStream.next().value : { text: drawWord() };
      const glyphs = graphemes(text);
      const stops = [0];
      for (const ch of glyphs) stops.push(stops[stops.length - 1] + ch.length);
      const element = existing?.[words.length] || document.createElement("span");
      // Highlights use a Range over the text directly. Only the fallback needs a separate
      // container so replacing colored runs leaves any extra characters intact.
      const node = element.firstChild || document.createTextNode(text);
      const base = nativeHighlights ? element : document.createElement("span");
      if (base !== element) {
        base.append(node);
        element.append(base);
      } else if (!existing) element.append(node);
      if (!existing) {
        element.className = glyphs.length > 12 ? "word long-token" : "word";
        element.dir = "auto";
        if (passageStream && words.length) {
          // A visual paragraph break takes one ordinary Space, just like any word boundary.
          fragment.append(startsParagraph ? document.createElement("br") : document.createTextNode(" "));
        }
        fragment.append(element);
      }
      const previousWord = words.at(-1);
      words.push({
        start: previousWord ? previousWord.start + previousWord.glyphs.length + 1 : 0,
        text,
        glyphs,
        stops,
        element,
        base,
        node,
        prefix: null,
        suffix: null,
        runs: [{ node, end: text.length, start: 0 }],
        ranges: [],
        stamp: "",
        extraStops: [0],
      });
    }
    if (!existing) track.append(fragment);
  }

  function emptyRecord() {
    return { letters: [], straySpaces: 0, submitted: false };
  }

  // Reconcile snapshots of the native input. A fast batch, a selection replacement and an
  // IME commit follow the same scoring path. Deleted attempts remain in the accuracy totals.
  function insertedSlice(previous, current) {
    let start = 0;
    while (start < previous.length && start < current.length && previous[start] === current[start]) start++;
    let oldEnd = previous.length;
    let newEnd = current.length;
    while (oldEnd > start && newEnd > start && previous[oldEnd - 1] === current[newEnd - 1]) {
      oldEnd--;
      newEnd--;
    }
    return { start, end: newEnd };
  }

  function scoreInput(glyphs, inserted, previousLength) {
    // Reuse the scored prefix only for simple appends. Reconcile the full snapshot
    // for replacements, corrections, composition and pending Arabic marks.
    const previous = state.records.at(-1);
    const lastTarget = words[state.records.length - 1]?.glyphs[previous.letters.length - 1];
    const append =
      inserted.start === previousLength &&
      inserted.expected === undefined && // A selection can split the last grapheme.
      glyphs.length > inserted.start &&
      !(previous.letters.length && partialGlyph(previous.letters.at(-1), lastTarget));
    const oldLength = state.records.length;
    const records = append ? state.records : [emptyRecord()];
    let retained = append ? state.retained : 0;
    let lastHit = null;
    let editHadError = false;
    state.batch++;
    let accepted = append ? inserted.start : 0;
    for (let i = append ? inserted.start : 0; i < glyphs.length; i++) {
      const glyph = glyphs[i];
      const index = records.length - 1;
      ensureWords(index + 1);
      if (index >= state.limit) break;
      const entry = records[index];
      const target = words[index].glyphs;
      const offset = entry.letters.length;
      if (index === state.limit - 1 && offset >= target.length) break;
      const expected = target[offset] || " ";
      const fresh = i >= inserted.start && i < inserted.end;
      const partial =
        !equivalent(glyph, expected) && partialGlyph(glyph, expected) && i === glyphs.length - 1;
      const resolving =
        !fresh &&
        i === previousLength - 1 &&
        i < glyphs.length - 1 &&
        state.glyphs[i] === glyph &&
        partialGlyph(glyph, expected);
      const earlySpace = glyph === " " && index === state.limit - 1 && offset > 0;
      if (earlySpace || (prefs.stop && !equivalent(glyph, expected) && !partial)) {
        if (fresh || resolving) {
          state.incorrect++;
          state.misses.set(expected, (state.misses.get(expected) || 0) + 1);
          telemetry(glyph, expected, false, index, offset, performance.now());
          editHadError = true;
        }
        break;
      }

      accepted++;
      let hit;
      if (glyph === " ") {
        hit = offset === target.length;
        if (offset > 0) {
          entry.submitted = true;
          records.push(emptyRecord());
        } else {
          entry.straySpaces++;
        }
      } else {
        hit = equivalent(glyph, target[offset]);
        entry.letters.push(glyph);
      }
      if (hit && !state.autoSpaces.has(i)) retained++;
      if (resolving) {
        state.incorrect++;
        state.misses.set(expected, (state.misses.get(expected) || 0) + 1);
        telemetry(glyph, expected, false, index, offset, performance.now());
      }
      if (fresh && !partial) {
        telemetry(glyph, expected, hit, index, offset, performance.now());
        if (hit) state.correct++;
        else {
          state.incorrect++;
          editHadError = true;
          // Overruns miss a word boundary. An early Space misses the next requested letter.
          const expected = target[offset] || " ";
          state.misses.set(expected, (state.misses.get(expected) || 0) + 1);
        }
        lastHit = { glyph, hit };
      }
    }
    if (accepted !== glyphs.length) {
      glyphs.length = accepted;
      capture.value = glyphs.join("");
    }
    state.dirtyFrom = Math.min(
      state.dirtyFrom ?? Infinity,
      records.length - 1,
      oldLength - 1,
      state.raw.startsWith(capture.value) || capture.value.startsWith(state.raw) ? Infinity : 0,
    );
    state.records = records;
    state.retained = retained;
    ensureWords(records.length + 32);
    if (lastHit || editHadError) soundStroke(editHadError);
    return lastHit;
  }

  function refreshWord(word, entry) {
    const letters = entry?.letters || [];
    const stray = entry?.straySpaces || 0;
    const submitted = !!entry?.submitted;
    const stamp =
      letters.length || stray || submitted ? Number(submitted) + "|" + stray + "|" + letters.join("") : "";
    if (word.stamp === stamp) return;
    word.stamp = stamp;
    if (stray && !word.prefix) {
      word.prefix = element("span", "suffix");
      word.element.prepend(word.prefix);
    }
    if (word.prefix) word.prefix.textContent = "·".repeat(Math.min(3, stray));
    const extra = letters.slice(word.glyphs.length);
    // Bound the visible overrun so one long typo cannot push the caret off a phone screen.
    const visibleExtra = extra.length > 5 ? ["…", ...extra.slice(-4)] : extra;
    if (visibleExtra.length && !word.suffix) {
      word.suffix = element("span", "suffix");
      word.element.append(word.suffix);
    }
    if (word.suffix) word.suffix.textContent = visibleExtra.join("");
    word.extraStops = [0];
    for (const g of visibleExtra) word.extraStops.push(word.extraStops.at(-1) + g.length);

    const spans = [];
    for (let i = 0; i < word.glyphs.length; i++) {
      let kind = null;
      if (i < letters.length) kind = equivalent(letters[i], word.glyphs[i]) ? "correct" : "error";
      else if (submitted) kind = "error";
      const last = spans[spans.length - 1];
      if (last && last.kind === kind) last.end = word.stops[i + 1];
      else spans.push({ kind, start: word.stops[i], end: word.stops[i + 1] });
    }
    if (nativeHighlights) {
      for (const [kind, range] of word.ranges) highlights[kind].delete(range);
      word.ranges = [];
      // WebKit invalidates a large track even for one live range. Dense
      // alternating errors are costly even in a single word. Switch only
      // the rendering strategy, keeping every run and its UTF-16 offsets.
      const inline = submitted || (letters.length > 0 && (words.length >= 1000 || spans.length >= 200));
      const matched = inline && !state.dict && spans.length === 1 && spans[0].kind === "correct";
      word.element.classList.toggle("matched", matched);
      if (inline && !matched) {
        if (word.base === word.element) {
          word.base = document.createElement("span");
          word.node.replaceWith(word.base);
        }
      } else if (word.base !== word.element) {
        // Restore the original text node and caret offsets, keeping annotations.
        word.base.replaceWith(word.node);
        word.base = word.element;
        word.runs = [{ node: word.node, start: 0, end: word.text.length }];
      }
      if (matched) return;
    }
    if (word.base === word.element) {
      for (const { kind, start, end } of spans) {
        if (!kind) continue;
        const range = new Range();
        range.setStart(word.node, start);
        range.setEnd(word.node, end);
        highlights[kind].add(range);
        word.ranges.push([kind, range]);
      }
    } else {
      // The target text is immutable. Reuse the unchanged leading runs
      // and keep their text nodes available for selection and caret ranges.
      let keep = 0;
      while (keep < spans.length && keep < word.runs.length) {
        const old = word.runs[keep];
        if (old.kind !== spans[keep].kind || old.end !== spans[keep].end) break;
        keep++;
      }
      if (keep === spans.length && keep === word.runs.length) return;
      if (keep) {
        while (word.base.childNodes.length > keep) word.base.lastChild.remove();
      }
      word.runs.length = keep;
      const fragment = document.createDocumentFragment();
      for (let i = keep; i < spans.length; i++) {
        const { kind, start, end } = spans[i];
        const node = document.createTextNode(word.text.slice(start, end));
        if (kind) {
          const span = document.createElement("span");
          span.className = kind === "correct" ? "matched" : "mistyped";
          span.append(node);
          fragment.append(span);
        } else fragment.append(node);
        word.runs.push({ node, start, end, kind });
      }
      if (keep) word.base.append(fragment);
      else word.base.replaceChildren(fragment);
    }
  }

  function cursorLocation() {
    if (state.phase === "ready") return { index: 0, offset: 0 };
    const end = capture.selectionDirection === "backward" ? capture.selectionStart : capture.selectionEnd;
    if (end === capture.value.length || composing) {
      const index = state.records.length - 1;
      return { index, offset: state.records[index].letters.length };
    }
    let index = 0;
    let offset = 0;
    for (const g of graphemes(capture.value.slice(0, end))) {
      if (g === " ") {
        if (offset) {
          index++;
          offset = 0;
        }
      } else offset++;
    }
    return { index, offset };
  }

  function caretBoundary(word, index, offset) {
    // Overruns are annotations. The next expected key and caret both stay at Space.
    const stop = word.stops[Math.min(offset, word.glyphs.length)];
    const run = word.runs.find((item) => stop <= item.end) || word.runs.at(-1);
    const node = run.node;
    const position = stop - run.start;
    const range = document.createRange();
    range.setStart(node, position);
    range.collapse(true);
    const rect = range.getClientRects()[0];
    if (rect) return rect.left;
    const bounds = word.base.getBoundingClientRect();
    const leadingEdge = offset === 0;
    return leadingEdge === (getComputedStyle(word.element).direction === "rtl") ? bounds.right : bounds.left;
  }

  function paint() {
    paintId = 0;
    if (!state || state.phase === "done") return;
    const records = state.records;
    const count = Math.max(paintedRecords, records.length);
    const first = state.dirtyFrom ?? count;
    state.dirtyFrom = null;
    for (let i = first; i < count; i++) refreshWord(words[i], records[i]);
    paintedRecords = records.length;
    const { index, offset } = cursorLocation();
    const word = words[index];
    if (!word) return;
    if (activeWord !== word) {
      activeWord?.element.classList.remove("vanished");
      activeWord?.element.classList.remove("current");
      word.element.classList.add("current");
      activeWord = word;
      if (state.phase === "running" && state.dict) sayWord();
      $("spoken-prompt").textContent = state.dict
        ? tr("speak")
        : words
            .slice(index, index + 8)
            .map((item) => item.text)
            .join(" ");
    }
    const pending =
      offset > 0 && partialGlyph(records[index]?.letters[offset - 1] || " ", word.glyphs[offset - 1]);
    const targetGlyph = word.glyphs[offset];
    const nextGlyph = pending
      ? word.glyphs[offset - 1]
          .normalize("NFD")
          .slice(records[index].letters[offset - 1].normalize("NFD").length)[0]
      : targetGlyph && /^\p{L}\p{M}/u.test(targetGlyph)
        ? String.fromCodePoint(targetGlyph.codePointAt(0))
        : targetGlyph;
    const combo = pending ? "" : word.glyphs.slice(offset, offset + 2).join("");
    if (prefs.format === "custom" && nextGlyph) {
      const layout = promptLayout(nextGlyph, keyboardLanguage);
      if (layout !== keyboardLanguage) buildKeyboard(layout);
    }
    showNextKey(keyForCharacter.has(combo) ? combo : nextGlyph || " ");

    // At rest the caret is anchored by CSS to the first word, including RTL.
    // Measure ranges only when the input actually moves.
    if (state.phase === "ready") {
      paintAids(index, offset, 0);
      return;
    }
    const line = word.element.getBoundingClientRect();
    const rowTop = line.top - track.getBoundingClientRect().top;
    let cursorTop = rowTop;
    let rowHeight = line.height;
    if (word.element.classList.contains("long-token")) {
      const range = document.createRange();
      const marker =
        word.runs.find((r) => word.stops[Math.min(offset, word.glyphs.length)] <= r.end) || word.runs.at(-1);
      range.setStart(marker.node, word.stops[Math.min(offset, word.glyphs.length)] - marker.start);
      range.collapse(true);
      const rect = range.getClientRects()[0];
      if (rect) {
        rowHeight = parseFloat(getComputedStyle(word.element).lineHeight) || line.height;
        // Fractional line heights can put a glyph's top just above the row
        // boundary. Use its center to locate the actual wrapped line.
        cursorTop += Math.floor((rect.top + rect.height / 2 - line.top) / rowHeight) * rowHeight;
      }
    }
    const scroll = Math.max(0, cursorTop - rowHeight);
    const x =
      caretBoundary(word, index, offset) - viewport.getBoundingClientRect().left - caret.offsetWidth / 2;
    const y = cursorTop - scroll + (rowHeight - caret.offsetHeight) / 2;
    track.classList.toggle("show-lookahead", prefs.ahead && !state.dict);
    track.classList.toggle("instant", jumpCaret);
    caret.classList.toggle("instant", jumpCaret);
    track.style.transform = "translateY(" + -scroll + "px)";
    caret.style.transform = "translate(" + x + "px," + y + "px)";
    paintAids(index, offset, scroll);
    jumpCaret = false;
  }

  function queuePaint(instant = false) {
    jumpCaret = jumpCaret || instant;
    if (!paintId) paintId = requestAnimationFrame(paint);
  }

  function accuracy() {
    return Tempo.accuracy(state.correct, state.incorrect);
  }
  function hasSpeedSample() {
    return state.timed || state.batch >= 2;
  }
  function wpm(elapsedSeconds) {
    return !hasSpeedSample() ? 0 : Tempo.speed(state.retained, elapsedSeconds);
  }

  function missCountText(count) {
    if (language === "en") return digits(count) + (count === 1 ? " miss" : " misses");
    if (count === 1) return "خطأ واحد";
    if (count === 2) return "خطآن";
    return digits(count) + (count % 100 >= 3 && count % 100 <= 10 ? " أخطاء" : " خطأ");
  }
  function showWeakKeys() {
    const ranking = $("miss-ranking");
    const board = $("result-keyboard");
    ranking.replaceChildren();
    board.replaceChildren();
    const hasMisses = state.misses.size > 0;
    $("weak-details").hidden = $("heat-scale").hidden = !hasMisses;
    $("no-misses").hidden = hasMisses;
    if (!hasMisses) return;

    // Stable sorting preserves the first miss when counts tie. Arabic variants remain
    // distinct in the ranking, while letters sharing a physical key share its heat level.
    const ranked = [...state.misses].sort((a, b) => b[1] - a[1]);
    const level = (count, max) => String(Math.ceil((4 * count) / max));
    for (const [glyph, count] of ranked.slice(0, 5)) {
      const row = document.createElement("li");
      const cap = document.createElement("kbd");
      const label = document.createElement("span");
      row.dataset.level = level(count, ranked[0][1]);
      cap.textContent = glyph === " " ? copy[language].spaceKey : glyph.toLocaleUpperCase(language);
      label.className = "miss-count";
      label.textContent = missCountText(count);
      row.append(cap, label);
      ranking.append(row);
    }
    const perKey = new Map();
    for (const [glyph, count] of ranked) {
      const code = keyForCharacter.get(glyph)?.at(-1);
      if (code) perKey.set(code, (perKey.get(code) || 0) + count);
    }
    const highest = Math.max(1, ...perKey.values());
    renderKeyboard();
    for (const row of $("keyboard").children) board.append(row.cloneNode(true));
    for (const cap of board.querySelectorAll(".keycap")) {
      cap.classList.remove("next", "pressed", "bad");
      const count = perKey.get(cap.dataset.code);
      if (count) {
        cap.dataset.level = level(count, highest);
        cap.title = missCountText(count);
      }
    }
  }

  const ticks = [];
  function createMeter() {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 16; i++) {
      const tick = document.createElement("span");
      tick.className = "tick";
      ticks.push(tick);
      fragment.append(tick);
    }
    $("meter").append(fragment);
  }

  function updateReadouts(now = performance.now()) {
    const elapsed = elapsedAt(now),
      remaining = state.timed ? Math.max(0, seconds - elapsed) : elapsed;
    if (state.timed) {
      const progress = $("time-progress");
      const value = Math.min(seconds, Math.floor(elapsed * 10) / 10);
      if (progress.value !== value) progress.value = value;
    }
    const stamp =
      state.restStart !== null
        ? tr("rest") + " " + digits(Math.max(0, Math.ceil((2000 - now + state.restStart) / 1000)))
        : durationText(state.timed ? Math.ceil(remaining) : Math.floor(elapsed));
    if (state.lit === -1) {
      if (state.timed && !ticks.length) createMeter();
      $("meter").hidden = !state.timed;
      $("clock").parentElement.setAttribute("aria-label", tr(state.timed ? "timeLeft" : "elapsed"));
    }
    const hideKeyboard = prefs.hideAt > 0 && elapsed >= 1 && wpm(elapsed) > prefs.hideAt;
    if (state.keyboardHidden !== hideKeyboard) {
      $("keyboard").closest("section").hidden = hideKeyboard;
      state.keyboardHidden = hideKeyboard;
    }
    if (state.phase === "running" && state.restStart === null) pace(now, elapsed);
    if (prefs.format === "burst" && state.phase !== "done") {
      const label = tr("round") + " " + digits(state.round) + " / " + digits(5);
      if ($("description").textContent !== label) $("description").textContent = label;
    }
    if ($("clock").textContent !== stamp) $("clock").textContent = stamp;
    const lit = state.timed ? Math.ceil((ticks.length * remaining) / seconds) : 0;
    if (state.lit !== lit) {
      const previous = state.lit < 0 ? (lit ? 0 : ticks.length) : state.lit;
      for (let i = Math.min(previous, lit); i < Math.max(previous, lit); i++)
        ticks[i].classList.toggle("spent", i >= lit);
      state.lit = lit;
    }
    const speed = digits(elapsed >= 1 ? wpm(elapsed) : 0),
      score = state.correct + state.incorrect ? percent(accuracy()) : "—";
    if ($("live-wpm").textContent !== speed) $("live-wpm").textContent = speed;
    if ($("live-accuracy").textContent !== score) $("live-accuracy").textContent = score;
  }

  function prepareResults() {
    const template = $("results-template");
    if (template) {
      template.replaceWith(template.content);
      $("results").tabIndex = -1;
      translateControls($("results"), copy[language]);
      $("try-again").onclick = () => (prefs.format === "readyTexts" ? nextText() : repeatRound());
    }
    $("try-again").querySelector("span").textContent = tr(
      state.passageWords && !$("next-text").hidden ? "nextText" : "tryAgain",
    );
  }

  function finish() {
    if (state.phase !== "running") return;
    // Freeze the score before mounting results, including on slower phones.
    const ended = state.timed ? state.deadline : performance.now(),
      duration = Math.max(!hasSpeedSample() ? 1 : 0.001, elapsedAt(ended));
    const tail = state.records.at(-1),
      expected = words[state.records.length - 1]?.glyphs[tail.letters.length - 1];
    if (tail.letters.length && partialGlyph(tail.letters.at(-1), expected)) {
      state.incorrect++;
      state.misses.set(expected, (state.misses.get(expected) || 0) + 1);
      telemetry(
        tail.letters.at(-1),
        expected,
        false,
        state.records.length - 1,
        tail.letters.length - 1,
        performance.now(),
      );
    }
    clearInterval(timerId);
    if (dialog.open) dialog.close();
    prepareResults();
    setPhase("done");
    updateReadouts(ended);
    stopDictation();
    capture.disabled = true;
    $("result-wpm").textContent = !hasSpeedSample() ? "—" : digits(wpm(duration));
    $("result-accuracy").textContent = percent(accuracy());
    $("result-correct").textContent = digits(state.correct);
    $("result-incorrect").textContent = digits(state.incorrect);
    showWeakKeys();
    showDiagnostics(duration);
    $("description").textContent = tr(prefs.format) + " · " + durationText(Math.round(duration));
    $("copy-race").hidden = true;
    $("announcement").textContent =
      copy[language].resultTitle +
      " · " +
      (hasSpeedSample() ? digits(wpm(duration)) + " " + copy[language].speedName : tr("unmeasured")) +
      " · " +
      percent(accuracy()) +
      " " +
      copy[language].accuracy;
    $("practice").classList.add("exit-stage");
    transitionId = setTimeout(
      () => {
        $("practice").hidden = true;
        $("practice").classList.remove("exit-stage");
        $("results").hidden = false;
        $("results").classList.add("enter-stage");
        const target = state.race ? $("race-outcome").querySelector("button") : $("try-again");
        target.focus({ preventScroll: true });
        if (!finePointer() && $("results").getBoundingClientRect().top < 0)
          $("results").scrollIntoView({ block: "start" });
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 175,
    );
  }

  function timeIsUp() {
    if (!state) return true;
    if (state.phase === "running" && performance.now() >= state.deadline) finish();
    return state.phase === "done";
  }

  function startClock() {
    if (state.phase !== "ready") return;
    state.startedAt = performance.now();
    state.deadline = state.timed ? state.startedAt + seconds * 1000 : Infinity;
    wakeSound();
    if (state.ranked) {
      state.ticket = leaders.rankTicket();
      state.accepted = state.ticket && leaders.beginRank(state);
    }
    setPhase("running");
    // Recompute from a monotonic deadline, including after throttling in a background tab.
    timerId = setInterval(() => {
      if (!timeIsUp()) updateReadouts();
    }, 100);
  }

  let editHint = null;
  // Undo only an exact suffix of standalone keys. Validate the entire change
  // before mutating any record. Complex graphemes and replacements rescore.
  function undoTrailingKeys(value) {
    const count = state.raw.length - value.length;
    if (!value || editHint || count <= 0 || !state.raw.startsWith(value)) return false;
    const first = state.glyphs.length - count;
    if (first < 0 || !/^[\x20-\x7eء-ي٠-٩،؛؟]+$/u.test(state.raw.slice(value.length))) return false;
    for (let i = 0; i < count; i++) {
      if (state.glyphs[first + i] !== state.raw[value.length + i] || state.autoSpaces.has(first + i))
        return false;
    }

    // Historical attempts stay in the accuracy totals. Only retained hits
    // are reversed, including spaces earned at complete word boundaries.
    for (let i = state.glyphs.length - 1; i >= first; i--) {
      const entry = state.records.at(-1);
      if (state.glyphs[i] === " ") {
        if (entry.straySpaces) entry.straySpaces--;
        else {
          state.records.pop();
          const previous = state.records.at(-1);
          previous.submitted = false;
          if (previous.letters.length === words[state.records.length - 1].glyphs.length) state.retained--;
        }
      } else {
        const ch = entry.letters.pop();
        if (equivalent(ch, words[state.records.length - 1].glyphs[entry.letters.length])) state.retained--;
      }
    }
    state.batch++;
    state.glyphs.length = first;
    state.dirtyFrom = Math.min(state.dirtyFrom ?? Infinity, state.records.length - 1);
    return true;
  }

  function reconcileInput(value) {
    if (undoTrailingKeys(value)) return null;
    const tail = value.slice(state.raw.length);
    const simple =
      /^[\x20-\x7eء-ي٠-٩،؛؟]$/u.test(tail) && value.startsWith(state.raw) && !state.raw.endsWith("\u200d");
    const previousLength = state.glyphs.length;
    const glyphs = simple ? state.glyphs : graphemes(value);
    if (simple) glyphs.push(tail);
    // beforeinput disambiguates replacements within runs of identical letters.
    const insertion = editHint && editHint.expected === value
      ? editHint
      : simple
        ? { start: previousLength, end: glyphs.length }
        : insertedSlice(state.glyphs, glyphs);
    editHint = null;
    const last = scoreInput(glyphs, insertion, previousLength);
    state.glyphs = glyphs;
    return last;
  }

  function consumeInput() {
    if (composing || timeIsUp()) return;
    if (
      state.restStart !== null ||
      (state.burstBoundary && !capture.value.startsWith(state.raw.slice(0, state.burstBoundary)))
    ) {
      capture.value = state.raw;
      return;
    }
    if (
      prefs.lockDelete &&
      !editHint &&
      state.raw.startsWith(capture.value) &&
      capture.value.length < state.raw.length
    ) {
      capture.value = state.raw;
      return;
    }
    const value = capture.value.slice(0, 16000).replace(/[\r\n\t]/gu, " ");
    if (value !== capture.value) capture.value = value;
    if (value === state.raw && !editHint) return;
    if (value.length || state.raw.length) startClock();
    focusOnText();
    const last = reconcileInput(value);
    state.raw = capture.value;
    state.samples.push({ t: elapsedAt(performance.now()), retained: state.retained });
    if (state.passageWords) {
      const last = state.records.length - 1;
      $("passage-progress").value =
        words[last].start + Math.min(state.records[last].letters.length, words[last].glyphs.length);
    }
    if (last) {
      const codes = keyForCharacter.get(last.glyph.toLowerCase());
      if (codes) flashKey(codes[codes.length - 1], !last.hit);
    }
    clearTimeout(blinkId);
    caret.classList.add("moving");
    blinkId = setTimeout(() => caret.classList.remove("moving"), 280);
    endSegment();
    queuePaint();
    if (state.phase !== "done") updateReadouts();
  }

  function repeatRound() {
    reset(true, Boolean(state?.ranked && state.race && state.race === activeRace));
  }

  // Ignore punctuation, digits and combining marks when choosing a custom prompt's base layout.
  function promptLayout(text, fallback) {
    const first = text.match(/\p{L}/u)?.[0];
    if (!first) return fallback;
    return /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first) ? "ar" : "en";
  }

  function reset(focus = true, ranked = false) {
    if (!library.has(language) && !starters[language]) return;
    // A synchronous selection must supersede any pending mode, even if cached.
    ++lastRequest;
    $("load-message").hidden = true;
    $("retry").hidden = true;
    $("retry").onclick = null;
    pasteSelection = null;
    // Keep a linked drill reloadable without overwriting the saved practice mode.
    if (!initial && linkedDrill && (prefs.format !== linkedDrill || prefs[linkedDrill] !== linkedRange)) {
      const clean = new URL(location.href);
      clean.searchParams.delete("mode");
      clean.searchParams.delete("row");
      history.replaceState(history.state, "", clean.href);
      linkedDrill = null;
    }
    const race = prefs.format === "race" ? activeRace : null;
    if (!race && prefs.dict && (["custom", "targeted"].includes(prefs.format) || !localVoice()))
      prefs.dict = false;
    $("notice").textContent = "";
    $("history-content").replaceChildren();
    if (!$("results-template")) {
      $("diagnostics").replaceChildren();
      $("miss-ranking").replaceChildren();
      $("result-keyboard").replaceChildren();
      const outcome = $("race-outcome");
      outcome.hidden = true;
      if (outcome.contains($("race-invite"))) $("practice").before($("race-invite"));
      outcome.replaceChildren();
    }
    $("training-form").replaceChildren();
    clearInterval(timerId);
    clearTimeout(burstTimer);
    capture.readOnly = false;
    stopDictation();
    clearTimeout(transitionId);
    clearTimeout(blinkId);
    cancelAnimationFrame(paintId);
    paintId = 0;
    for (const id of flashTimers.values()) clearTimeout(id);
    flashTimers.clear();
    if (dialog.open) dialog.close();
    composing = false;
    editHint = null;
    state = {
      race,
      ranked: Boolean(race && ranked),
      layout: prefs.format === "custom"
        ? promptLayout(customText, language)
        : race && ["N", "C"].includes(race.topic) ? "en" : language,
      dict: !race && prefs.dict,
      phase: "ready",
      raw: "",
      glyphs: [],
      records: [emptyRecord()],
      correct: 0,
      incorrect: 0,
      misses: new Map(),
      retained: 0,
      startedAt: null,
      deadline: Infinity,
      lit: -1,
      batch: 0,
      events: [],
      samples: [],
      pairs: new Map(),
      restMs: 0,
      restStart: null,
      round: 1,
      peak: 0,
      burstStart: 0,
      burstRetained: 0,
      nextTick: 0,
      autoSpaces: new Set(),
    };
    deck = [];
    words = [];
    paintedRecords = 0;
    activeWord = null;
    nextWordHighlight = null;
    highlights?.correct.clear();
    highlights?.error.clear();
    // Reuse only the untouched starter. Restarts must clear every previous highlight.
    const starter =
      initial &&
      track.lang === language &&
      prefs.format === "readyTexts" &&
      selectedPassage(prefs);
    const existing =
      starter && track.childElementCount === starter.wordCount && starter.text === track.textContent
        ? Array.from(track.children)
        : null;
    if (!existing) track.replaceChildren();
    track.classList.add("instant");
    track.style.transform = "translateY(0px)";
    capture.disabled = false;
    capture.value = "";
    track.classList.toggle("custom-prompt", prefs.format === "custom");
    track.lang = state.layout;
    track.dir = state.layout === "ar" ? "rtl" : "ltr";
    seconds = race?.seconds ?? (prefs.format === "dailyWarm" ? 60 : Number(prefs.durationChoice));
    state.timed = ["timed", "dailyWarm", "race"].includes(prefs.format);
    $("time-progress").hidden = !state.timed;
    $("time-progress").max = seconds;
    $("time-progress").value = 0;
    $("race-invite").hidden = true;
    $("invite-text").value = "";
    $("copy-race").hidden = !race;
    const activeMode = state.ranked ? "leaders" : prefs.format;
    for (const button of document.querySelectorAll("[data-mode]"))
      button.setAttribute("aria-pressed", String(activeMode === button.dataset.mode));
    state.passageWords = prefs.format === "readyTexts" ? selectedPassage(prefs).text.split(" ") : null;
    state.limit =
      state.passageWords?.length ??
      (prefs.format === "count"
        ? Number(prefs.countChoice)
        : prefs.format === "custom"
          ? customText.split(/\s+/u).length
          : prefs.format === "burst"
            ? 5
            : state.timed
              ? Infinity
              : 25);
    state.pacer =
      race?.goal || (prefs.ghost === "best" ? bestOf(readHistory()) || prefs.target : prefs.target);
    buildKeyboard();
    passageStream = trainingWords();
    track.classList.add("passage");
    document.body.dataset.font = prefs.size;
    document.body.dataset.ink = prefs.hitColor;
    document.body.classList.toggle("instant-motion", prefs.instantMotion);
    document.body.classList.toggle("zones", prefs.zones);
    document.body.classList.toggle("hide-stats", prefs.hideStats);
    document.body.classList.toggle("dictating", state.dict);
    $("listen").hidden = !state.dict;
    if (!state.passageWords) $("mode-name").textContent = tr(prefs.format);
    $("practice").classList.remove("exit-stage");
    $("practice").hidden = false;
    $("results").hidden = true;
    $("results").classList.remove("enter-stage");
    $("announcement").textContent = "";
    caret.classList.remove("moving");
    syncDurations();
    setPhase("ready");
    localize();
    capture.lang = state.layout;
    capture.dir = track.dir;
    $("spoken-prompt").lang = state.layout;
    $("next-text").hidden = !["readyTexts", "dailyWarm"].includes(prefs.format);
    $("passage-info").hidden = !state.passageWords && !race;
    if (race) {
      $("mode-name").textContent = state.ranked ? tr("leaders") : tr("track" + race.topic) + " · " + raceLevel(race.level);
      $("passage-info").textContent = race.goal
        ? tr("raceTarget") + " " + digits(race.goal) + " " + tr("wpm")
        : durationText(seconds) + " · " + race.id;
    }
    $("passage-progress").parentElement.hidden = !state.passageWords;
    if (state.passageWords) {
      const selected = selectedPassage(prefs);
      if ($("mode-name").textContent !== selected.title) $("mode-name").textContent = selected.title;
      const details =
        tr(selected.difficulty) +
        " · " +
        digits(selected.wordCount) +
        " " +
        (language === "ar" && selected.wordCount <= 10 ? "كلمات" : tr("wordUnit"));
      if ($("passage-info").textContent !== details) $("passage-info").textContent = details;
      $("passage-progress").max = graphemes(selected.text).length;
      $("passage-progress").value = 0;
      if (
        Object.keys(filters[language]).length &&
        Tempo.filter(library.get(language), filters[language]).length <= 1
      )
        $("next-text").hidden = true;
    }
    ensureWords(state.passageWords?.length ?? (race && race.topic !== "T" ? 64 : compactGuide.matches ? 36 : 52), existing);
    updateReadouts();
    jumpCaret = true;
    paint();
    if (focus && initial) {
      // Focus flushes layout. Let the first frame lay out the localized keyboard.
      // The document keydown handler can still focus immediately on the first key.
      const round = state;
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (state === round && state.phase === "ready" && document.activeElement === document.body &&
              !$("workspace").inert && !document.querySelector("dialog[open]"))
            capture.focus({ preventScroll: true });
        }, 0);
      });
    } else if (focus) capture.focus({ preventScroll: true });
  }

  const finePointer = () => matchMedia("(pointer: fine)").matches;

  // A pointer change to display settings can be followed immediately by more typing.
  // Keyboard users keep their focus on the settings control they selected.
  function refocusAfterClick(event) {
    if (event.detail && finePointer() && state && state.phase !== "done")
      capture.focus({ preventScroll: true });
  }
  $("zen-control").addEventListener("click", (event) => {
    settings.zen = !settings.zen;
    revealControls();
    saveSettings();
    refocusAfterClick(event);
  });
  $("sound-control").addEventListener("click", (event) => {
    settings.sound = !settings.sound;
    if (settings.sound) wakeSound();
    else {
      for (const source of ringing) source.stop();
      ringing.clear();
    }
    saveSettings();
    refocusAfterClick(event);
  });
  $("keep-clock").addEventListener("change", (event) => {
    settings.clock = event.target.checked;
    saveSettings();
  });
  const themeSelect = $("theme-select");
  let selectByPointer = false;
  themeSelect.addEventListener("pointerdown", () => {
    selectByPointer = true;
  });
  themeSelect.addEventListener("keydown", () => {
    selectByPointer = false;
  });
  themeSelect.addEventListener("change", () => {
    settings.theme = themeSelect.value;
    saveSettings();
    if (selectByPointer && finePointer() && state && state.phase !== "done")
      capture.focus({ preventScroll: true });
    selectByPointer = false;
  });
  // WebKit can emit a stationary mousemove after the prompt scrolls under the pointer.
  document.addEventListener("mousemove", (event) => {
    if (event.movementX || event.movementY) revealControls();
  }, { passive: true });
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "pen") revealControls();
    },
    { passive: true },
  );
  document.addEventListener("pointerdown", revealControls, { capture: true, passive: true });
  document.addEventListener("focusin", (event) => {
    if (event.target !== capture) revealControls();
  });
  window.addEventListener("blur", revealControls);
  $("languages").addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (!button) return;
    if (!state || $("workspace").inert || button.dataset.lang !== language) {
      loadLanguage(button.dataset.lang);
    } else if (finePointer() && state && state.phase !== "done") capture.focus({ preventScroll: true });
  });
  for (const id of ["restart", "shortcut"]) $(id).addEventListener("click", repeatRound);
  $("help").addEventListener("click", () => {
    const template = $("help-template");
    if (template) {
      template.replaceWith(template.content);
      translateControls(dialog, copy[language]);
    }
    dialog.showModal();
  });
  $("close-help").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });

  // Printable keys sound only when their text commits. This avoids double clicks from
  // keydown + input, including mobile IME sequences. Hardware deletions sound once.
  let physicalDelete = false;
  capture.addEventListener("pointerdown", wakeSound, { passive: true });
  capture.addEventListener("keydown", (event) => {
    if (timeIsUp() || composing || event.isComposing) return;
    wakeSound();
    physicalDelete = event.key === "Backspace" || event.key === "Delete";
    if (physicalDelete && prefs.lockDelete) {
      event.preventDefault();
      return;
    }
    if (
      physicalDelete ||
      ["Shift", "CapsLock", "Tab", "Enter", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
    )
      soundStroke();
    if (physicalDelete) focusOnText();
  });
  capture.addEventListener("keyup", () => {
    physicalDelete = false;
  });
  capture.addEventListener("blur", () => {
    physicalDelete = false;
  });
  // Pasting supplies a new practice prompt. It never counts as timed keystrokes.
  let pasteSelection;
  capture.addEventListener("paste", () => {
    if (state.ranked) state.pasted = true;
    pasteSelection = [capture.selectionStart, capture.selectionEnd];
    setTimeout(() => {
      pasteSelection = null;
    }, 0);
  });
  capture.addEventListener("beforeinput", (event) => {
    if (event.inputType.startsWith("insertFromPaste")) {
      pasteSelection = [capture.selectionStart, capture.selectionEnd];
      return;
    }
    if (
      state.restStart !== null ||
      (prefs.lockDelete && event.inputType.startsWith("delete")) ||
      (state.burstBoundary &&
        (capture.selectionStart < state.burstBoundary ||
          (capture.selectionStart === state.burstBoundary &&
            capture.selectionEnd === capture.selectionStart &&
            event.inputType.endsWith("Backward")))) ||
      timeIsUp() ||
      /^(insertFromDrop|insertFromYank|insertLineBreak|insertParagraph)/.test(event.inputType)
    ) {
      event.preventDefault();
      return;
    }
    editHint = null;
    if (composing || event.isComposing) return;
    if (event.inputType.startsWith("delete")) {
      if (!physicalDelete) soundStroke();
      physicalDelete = false;
    }
    if (event.inputType.startsWith("insert")) {
      if (
        typeof event.data === "string" &&
        capture.value === state.raw &&
        capture.selectionStart < state.raw.length
      ) {
        const prefix = state.raw.slice(0, capture.selectionStart);
        const newPrefix = prefix + event.data;
        const before = graphemes(prefix);
        const after = graphemes(newPrefix);
        if (before.every((g, i) => g === after[i])) {
          editHint = {
            expected: newPrefix + state.raw.slice(capture.selectionEnd),
            start: before.length,
            end: after.length,
          };
        }
      }
    }
  });
  capture.addEventListener("input", (event) => {
    if (event.inputType?.startsWith("insertFromPaste") || pasteSelection) {
      // Some input methods report a paste without a separate clipboard event.
      if (state.ranked) state.pasted = true;
      const [from, to] = pasteSelection || [0, state.raw.length];
      const text = event.data ?? capture.value.slice(from, capture.value.length - (state.raw.length - to));
      pasteSelection = null;
      capture.value = state.raw;
      capture.setSelectionRange(from, to);
      editHint = null;
      if (text.trim() && !timeIsUp()) {
        revealControls();
        showSettings(false, text.slice(0, 5000));
      }
      return;
    }
    if (!event.isComposing) consumeInput();
  });
  capture.addEventListener("compositionstart", () => {
    if (timeIsUp()) return;
    composing = true;
    editHint = null;
    focusOnText();
  });
  capture.addEventListener("compositionend", () => {
    composing = false;
    consumeInput();
  });
  capture.addEventListener("drop", (event) => event.preventDefault());
  capture.addEventListener("select", () => queuePaint());
  capture.addEventListener("keyup", (event) => {
    // Input already schedules a paint. Only selection-only movement needs another.
    if (/^(Arrow|Home|End|Page)/.test(event.key)) queuePaint();
  });
  capture.addEventListener("pointerup", () => {
    // The textarea overlays the prompt. A tap resumes at the end of the last typed word.
    if (!capture.value || composing) return;
    capture.setSelectionRange(capture.value.length, capture.value.length);
    queuePaint();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" || event.key === "Escape") revealControls();
    if (
      !state ||
      $("workspace").inert ||
      drawer.open ||
      historyDialog.open ||
      board.open ||
      raceDialog.open ||
      dialog.open ||
      event.isComposing ||
      composing
    )
      return;
    if (event.key === "Tab") {
      tabHeld = !event.shiftKey && !event.ctrlKey && !event.metaKey;
      return;
    }
    if (event.key === "Enter" && tabHeld) {
      event.preventDefault();
      tabHeld = false;
      repeatRound();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || timeIsUp()) return;
    if (event.target === document.body && (event.key.length === 1 || event.key === "Dead")) capture.focus();
    if (document.activeElement !== capture) return;
    if (event.key === "Enter") {
      event.preventDefault();
      return;
    }

    if (event.code === "Backspace" || event.key === "Shift") flashKey(event.code);
  });
  document.addEventListener("keyup", (event) => {
    if (event.key === "Tab") tabHeld = false;
  });
  window.addEventListener("blur", () => {
    tabHeld = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !timeIsUp()) {
      updateReadouts();
      queuePaint(true);
    }
  });
  if ("ResizeObserver" in window) new ResizeObserver(() => queuePaint(true)).observe(viewport);
  window.addEventListener("resize", () => queuePaint(true));
  // Keep the prompt clear of the on-screen keyboard without moving a desktop user's page.
  function revealPrompt() {
    if (!state || state.phase === "done" || document.activeElement !== capture || finePointer()) return;
    const area = window.visualViewport;
    if (!area) return;
    const box = viewport.getBoundingClientRect();
    const top = box.top - area.offsetTop;
    if (top < 0 || top + box.height > area.height)
      window.scrollBy(0, top - Math.max(8, (area.height - box.height) / 2));
  }
  capture.addEventListener("focus", () => requestAnimationFrame(revealPrompt));
  window.visualViewport?.addEventListener("resize", revealPrompt);

  document.fonts?.addEventListener("loadingdone", () => queuePaint(true));

  // Training controls share the same dictionaries as the typing surface.
  const labels = {
    learnNav: ["Learn", "تعلم"],
    siteNav: ["Site links", "روابط المنصة"],
    skip: ["Skip to practice", "انتقل إلى التدريب"],
    quickTest: ["Speed test", "اختبار السرعة"],
    shortMinute: ["m", " د"],
    zenHint: ["Esc · Show controls", "Esc · إظهار الأدوات"],
    zenTouchHint: ["Tap to show controls", "المس لإظهار الأدوات"],
    touchHint: ["Tap the text and type to start.", "المس النص واكتب أول حرف للبدء."],
    challenges: ["Challenges", "التحديات"],
    race: ["Typing challenge", "تحدي الكتابة"],
    raceNew: ["Set up", "تحدٍّ جديد"],
    raceJoin: ["Join by code", "دخول برمز"],
    raceBoard: ["My top 3", "أفضل محاولاتي"],
    raceTrack: ["Challenge topic", "موضوع التحدي"],
    trackT: ["Passages", "نصوص"],
    trackN: ["Numbers", "أرقام"],
    trackC: ["Code", "برمجة"],
    trackS: ["Spelling", "إملاء"],
    topicT: ["From your text library", "من مكتبة النصوص"],
    topicN: ["Digits, times and prices", "أرقام وأوقات وأسعار"],
    topicC: ["Use an English keyboard", "استخدم لوحة المفاتيح الإنجليزية"],
    raceEasy: ["Easy", "سهل"],
    raceMedium: ["Medium", "متوسط"],
    raceHard: ["Hard", "صعب"],
    raceShuffle: ["Change set", "غيّر التمرين"],
    raceStart: ["Start challenge", "ابدأ التحدي"],
    raceNext: ["New set", "تمرين جديد"],
    challengeFriend: ["Challenge a friend", "تحدَّ صديقًا"],
    inviteLabel: ["Challenge code", "رمز التحدي"],
    copyRace: ["Copy challenge", "نسخ التحدي"],
    copied: [
      "Copied. Send it to a friend to try the same exercise.",
      "تم النسخ. أرسل الرمز لصديق ليجرّب التمرين نفسه.",
    ],
    copyManually: ["Select and copy the invitation.", "حدّد الدعوة وانسخها يدويًا."],
    joinInfo: [
      "Paste a Keytempo code to use the same text, time and difficulty. The clock starts on your first key.",
      "أدخل رمز Keytempo لتتحدى صديقك بنفس النص والمدة والمستوى. يبدأ الوقت مع أول حرف.",
    ],
    invalidCode: ["Check the code and try again.", "تأكد من رمز التحدي وحاول مرة أخرى."],
    raceTarget: ["Speed to beat", "السرعة المطلوب تجاوزها"],
    aheadOfGoal: ["You beat the target!", "تجاوزت السرعة المستهدفة!"],
    tiedGoal: ["You matched the target.", "عادلت السرعة المستهدفة."],
    gapGoal: ["To match the target", "المتبقي لمعادلة السرعة"],
    racePractice: [
      "Focus on accuracy. Try the same set slowly before speeding up.",
      "ركّز على الدقة. أعد التمرين بهدوء ثم زد سرعتك.",
    ],
    raceClean: ["Great control. Try a new set at this level.", "دقتك عالية. جرّب تمرينًا آخر في نفس المستوى."],
    raceAgain: ["Repeat this challenge", "أعد التحدي"],
    raceLocal: [
      "Personal scores on this device for these settings. Choose a score to race against it.",
      "أفضل نتائجك على هذا الجهاز بنفس الإعدادات. اضغط على نتيجة لتتحدّاها.",
    ],
    leaders: ["Leaders","الصدارة"],
    rankGo: ["Compete · 60 s","نافس · ٦٠ ثانية"],
    rankRefresh: ["Refresh","تحديث"],
    raceTop: ["My top 3", "أرقامي"],
    numericStarter: ["Two and three digits", "أعداد من خانتين وثلاث"],
    numericExpert: ["Dates, prices and percentages", "تواريخ وأسعار ونسب مئوية"],
    spellingStarter: ["Similar words", "الحروف المتشابهة"],
    spellingMiddle: ["Often confused words", "التاء والهاء والألف اللينة"],
    spellingExpert: ["Tricky spellings", "الهمزة في مواضع مختلفة"],
    raceEmpty: [
      "Complete a challenge with these settings to see your first score.",
      "أكمل تحديًا بهذه الإعدادات لتظهر أول نتيجة هنا.",
    ],
    lastWeek: ["7 days", "٧ أيام"],
    lastMonth: ["30 days", "٣٠ يومًا"],
    period: ["Ranking period", "فترة الترتيب"],
    passageProgress: ["Passage progress", "التقدم في النص"],
    noHistoryErrors: ["No missed keys saved for this language.", "لا توجد أخطاء محفوظة لهذه اللغة."],
    loading: ["Loading passages…", "جار تحميل النصوص…"],
    loadingBoard: ["Opening the leaderboard…", "جارٍ فتح الصدارة…"],
    boardLoadError: ["Could not open the leaderboard. Check your connection and try again.", "تعذّر فتح الصدارة. تحقّق من الاتصال وحاول مجددًا."],
    setupLoadError: ["Could not open training settings. Check your connection and try again.", "تعذّر فتح إعدادات التدريب. تحقّق من الاتصال وحاول مجددًا."],
    loadError: [
      "Could not load the library. Check the connection or use the local server.",
      "تعذر تحميل المكتبة. تحقق من الاتصال أو استخدم الخادم المحلي.",
    ],
    retry: ["Retry", "أعد المحاولة"],
    level: ["Difficulty", "المستوى"],
    wordUnit: ["words", "كلمة"],
    beginner: ["Beginner", "مبتدئ"],
    intermediate: ["Intermediate", "متوسط"],
    advanced: ["Advanced", "متقدم"],
    expert: ["Expert", "خبير"],
    met: ["Goal reached", "حققت الهدف"],
    notYet: ["Keep practicing toward", "واصل التدريب للوصول إلى"],
    levelUp: ["Try the next level", "جرّب المستوى التالي"],
    share: ["Download score card (PNG)", "تنزيل بطاقة النتيجة (PNG)"],
    exportData: ["Export backup", "تصدير نسخة احتياطية"],
    importData: ["Import backup", "استيراد نسخة احتياطية"],
    replace: [
      "Replace history, records and preferences with this backup? Export your current data first if you want to keep it.",
      "هل تستبدل السجل والأرقام الشخصية والتفضيلات بهذه النسخة؟ صدّر بياناتك الحالية أولا للاحتفاظ بها.",
    ],
    exported: ["Backup prepared. Keep it private.", "تم تجهيز النسخة. احتفظ بها في مكان خاص."],
    restored: ["Backup restored", "تم استيراد النسخة"],
    invalid: [
      "Invalid or oversized backup. Select a Keytempo JSON file up to 1 MB.",
      "نسخة غير صالحة أو كبيرة. اختر ملف Keytempo بصيغة JSON حتى 1 ميغابايت.",
    ],
    storageFailed: ["Could not save. Check browser storage.", "تعذر الحفظ. راجع مساحة تخزين المتصفح."],
    sessionOnly: [
      "Storage unavailable. Export to keep this session.",
      "التخزين غير متاح. صدّر نسخة للاحتفاظ بهذه الجلسة.",
    ],
    dailyShort: ["Daily", "تحدي اليوم"],
    today: ["Daily challenge", "تحدي اليوم"],
    library: ["Text library", "مكتبة النصوص"],
    progress: ["Progress", "التقدم"],
    trainer: ["Practice", "تدريب"],
    lessons: ["Lessons", "الدروس"],
    articles: ["Articles", "المقالات"],
    about: ["About", "عن المنصة"],
    privacy: ["Privacy", "الخصوصية"],
    terms: ["Terms", "الشروط"],
    contact: ["Contact", "التواصل"],
    faq: ["FAQ", "الأسئلة الشائعة"],
    localOnly: [
      "Requires a local voice for this language and built-in material.",
      "يتطلب صوتا محليا لهذه اللغة ونصا من المنصة.",
    ],

    nextText: ["Next text", "النص التالي"],
    readyTexts: ["Ready-made texts", "نصوص جاهزة"],
    sessionHelp: [
      "The chart shows speed in five-character words per minute. Consistency falls as your speed varies between seconds. Error patterns are estimates.",
      "يعرض المخطط السرعة بكلمات معيارية من خمسة أحرف. يقل الانتظام كلما تغيّرت سرعتك بين الثواني. أنماط الأخطاء تقديرية.",
    ],
    study: ["Research on typing rhythm and letter pairs", "دراسة عن إيقاع الكتابة وأزواج الحروف"],
    studio: ["Typing studio", "استوديو الكتابة"],
    setup: ["Training settings", "إعدادات التدريب"],
    history: ["History", "السجل"],
    format: ["Training mode", "نمط التدريب"],
    timed: ["Timed test", "اختبار زمني"],
    count: ["Word count", "عدد الكلمات"],
    custom: ["Custom text", "نص خاص"],
    dailyWarm: ["Daily challenge · 60s", "تحدي اليوم · ٦٠ ثانية"],
    burst: ["Burst · 5 rounds", "سرعة قصوى · ٥ جولات"],
    hand: ["Hand & finger drills", "تمارين اليد والأصابع"],
    row: ["Keyboard rows", "صفوف لوحة المفاتيح"],
    targeted: ["Targeted practice", "تدريب موجّه"],
    speak: ["Hear current word", "استمع للكلمة الحالية"],
    best: ["Best speed at 97% accuracy or higher", "أفضل سرعة بدقة ٩٧٪ فأعلى"],
    apply: ["Start Training", "ابدأ التدريب"],
    rest: ["Rest", "استراحة"],
    round: ["Round", "الجولة"],
    peak: ["Peak burst WPM", "أعلى سرعة جولة"],
    raw: ["Raw WPM", "السرعة الخام"],
    net: ["Net WPM", "السرعة الصافية"],
    consistency: ["Consistency", "انتظام الإيقاع"],
    slow: ["Slowest letter pairs", "أبطأ أزواج الحروف"],
    weakDrill: ["Practice weakest keys", "تدرّب على أضعف المفاتيح"],
    pairDrill: ["Practice slow pairs", "تدرّب على الأزواج البطيئة"],
    errors: ["Error patterns", "أنماط الأخطاء"],
    swap: ["Transposition", "تبديل الترتيب"],
    neighbor: ["Adjacent key", "مفتاح مجاور"],
    omit: ["Omission", "حرف متروك"],
    other: ["Other", "أخرى"],
    accurateBest: ["New high-accuracy personal best", "رقم شخصي جديد بدقة عالية"],
    pb: ["New clean personal best · 100% accuracy", "رقم شخصي جديد بدقة ١٠٠٪"],
    trend: ["Session trend · WPM and accuracy (%)", "تطور الجلسات · السرعة والدقة (٪)"],
    heat: ["Missed keys in saved exercises", "أخطاء المفاتيح المحفوظة"],
    privateMisses: [
      "Custom text and targeted practice show missed keys only in the round results. For privacy, these keys are excluded from history and backups.",
      "في النصوص الخاصة والتدريب الموجّه، تظهر أخطاء المفاتيح في نتيجة الجولة فقط. حفاظًا على الخصوصية، لا تُحفظ هذه الأخطاء في السجل أو النسخ الاحتياطية.",
    ],
    olderAttempts: ["Show all older attempts", "عرض جميع المحاولات الأقدم"],
    clear: ["Clear history", "مسح السجل"],
    sharedHistory: [
      "Anyone using this browser profile can see your history. Use a private window on shared devices.",
      "يمكن لمن يستخدم ملف المتصفح نفسه رؤية سجلك. استخدم نافذة خاصة على الأجهزة المشتركة.",
    ],
    historyChanged: [
      "History changed. Nothing was cleared. Refresh history to review the latest attempts.",
      "تغيّر السجل. لم تُمسح أي محاولة. حدّث السجل لمراجعة أحدث المحاولات.",
    ],
    refreshHistory: ["Refresh history", "تحديث السجل"],
    bestsUnavailable: [
      "Personal bests may be incomplete. You can still review your attempts.",
      "قد تكون الأرقام الشخصية غير مكتملة. يمكنك مراجعة المحاولات المتاحة.",
    ],
    partialExport: [
      "Backup prepared from available data only. Check it before replacing another backup.",
      "تضم النسخة البيانات المتاحة فقط. تحقّق منها قبل استبدال نسخة أخرى.",
    ],
    clearedHistory: ["Attempts cleared. Separate personal bests and settings were kept.", "مُسحت المحاولات. بقيت الأرقام الشخصية المستقلة والإعدادات."],
    noBest: ["No qualifying result yet", "لا توجد نتيجة مؤهلة بعد"],
    clearQuestion: [
      "Clear saved attempts and their statistics? Separate personal bests and settings will stay.",
      "هل تريد مسح المحاولات وإحصاءاتها؟ ستبقى الأرقام الشخصية المحفوظة بشكل مستقل والإعدادات.",
    ],
    empty: ["No attempts yet", "لا توجد محاولات بعد"],
    noPairs: ["No measured transitions", "لا توجد انتقالات مقاسة"],
    ms: ["ms", "مللي ثانية"],
    elapsed: ["Elapsed time", "الوقت المنقضي"],
    unmeasured: ["Speed not measured. The whole exercise arrived in one input.", "لم تُقَس السرعة لأن التمرين وصل دفعة واحدة."],
    chart: ["Speed over time (seconds)", "السرعة مع الزمن (بالثواني)"],
    misses: ["Errors", "أخطاء"],
    durationChoice: ["Time limit", "مدة الاختبار"],
    pattern: ["Practice", "تدريب"],
    delta: ["Change from previous attempt", "التغير عن المحاولة السابقة"],
  };
  for (const [key, [en, ar]] of Object.entries(labels)) {
    copy.en[key] = en;
    copy.ar[key] = ar;
  }
  copy.en.title = labels.studio[0];
  copy.ar.title = labels.studio[1];
  copy.en.runningHint = "Press Space between words.";
  copy.ar.runningHint = "اضغط المسافة بين الكلمات.";
  const tr = (k) => copy[language][k];
  const library = new Map();
  const filters = { en: {}, ar: {} };
  const params = new URLSearchParams(location.search);
  const fragmentCode = new URLSearchParams(location.hash.slice(1)).get("challenge");
  const linkedRace = Tempo.parseChallenge(fragmentCode || params.get("challenge"));
  const raceDialog = $("race-dialog");
  let activeRace = null;
  let lastRequest = 0;
  let initial = true;
  let linkedDrill = null;
  let linkedRange;
  const requestLanguage = params.get("lang");
  let preferred = "en";
  try {
    if (JSON.parse(localStorage.getItem("keytempo.language")) === "ar") preferred = "ar";
  } catch {}
  const starters = JSON.parse($("starter-passages")?.textContent || "{}");
  const selectedPassage = (values) => {
    const rows = library.get(language);
    if (!rows) return starters[language];
    const id = values[language + "Passage"];
    return rows.find((p) => p.id === id || p.id === language + "-" + id) || rows[0];
  };
  // Bound each attempt separately so the compact pool can still fall back to the full catalog.
  const catalogTimeoutMs = 15000;
  const catalogOptions = () => ({ signal: window.AbortSignal?.timeout?.(catalogTimeoutMs) });
  const pendingLibraries = new Map();
  async function ensureLibrary(lang) {
    if (library.has(lang)) return;
    if (pendingLibraries.has(lang)) return pendingLibraries.get(lang);
    const pending = (async () => {
      const response = await fetch("library/" + lang + ".json", catalogOptions());
      if (!response.ok) throw Error("library");
      const rows = await response.json();
      if (!rows.length || !rows.every((p) => p.language === lang && p.text && p.id)) throw Error("language");
      library.set(lang, rows);
    })();
    pendingLibraries.set(lang, pending);
    try {
      await pending;
    } finally {
      pendingLibraries.delete(lang);
    }
  }
  const speedPools = new Map();
  const pendingSpeed = new Map();
  async function ensureSpeed(lang) {
    if (speedPools.has(lang) || library.has(lang)) return;
    // Share an in-flight catalog request. Only the newest mode can apply it.
    if (location.protocol === "file:" || pendingLibraries.has(lang)) return ensureLibrary(lang);
    if (pendingSpeed.has(lang)) return pendingSpeed.get(lang);
    const pending = (async () => {
      try {
        const path = "library/" + lang + "-speed.json";
        const response = await fetch(path, catalogOptions());
        const pool = response.ok && (await response.json());
        if (!Tempo.validSpeedPool(pool)) throw Error("Incomplete speed pool");
        speedPools.set(lang, pool);
      } catch {
        // A missing or stale compact file must not block an otherwise usable trainer.
        await ensureLibrary(lang);
      }
    })();
    pendingSpeed.set(lang, pending);
    try {
      await pending;
    } finally {
      pendingSpeed.delete(lang);
    }
  }
  function loadingMessage(lang, key = "loading") {
    const message = $("load-message");
    message.parentElement.lang = lang;
    message.parentElement.dir = lang === "ar" ? "rtl" : "ltr";
    message.textContent = copy[lang][key];
    const retry = $("retry");
    retry.textContent = copy[lang].retry;
    retry.hidden = true;
    return message;
  }
  // Keep normal actions synchronous once loaded. Ignore superseded requests.
  async function withLibrary(action, includeSettings = false, load = ensureLibrary) {
    const current = ++lastRequest;
    const lang = language;
    const boardRequest = load === loadLeaders;
    const message = loadingMessage(lang, boardRequest ? "loadingBoard" : "loading");
    message.hidden = false;
    try {
      await Promise.all([
        load(lang),
        includeSettings && !window.keytempoSettings ? loadSettings() : null,
      ]);
    } catch {
      if (current !== lastRequest) return;
      const errorKey = boardRequest ? "boardLoadError" : includeSettings ? "setupLoadError" : "loadError";
      message.textContent = copy[lang][errorKey];
      $("retry").hidden = false;
      $("retry").onclick = () => withLibrary(action, includeSettings, load);
      return;
    }
    if (current !== lastRequest) return;
    $("retry").onclick = null;
    message.hidden = true;
    action();
  }
  async function loadLanguage(lang, race = null) {
    const request = ++lastRequest;
    const message = loadingMessage(lang);
    $("workspace").inert = true;
    const requestedMode = initial && params.get("mode");
    const mode = ["readyTexts", "timed", "dailyWarm", "row", "hand"].includes(requestedMode) ? requestedMode : null;
    try {
      const requested = (mode === "readyTexts" && params.get("id")) || prefs[lang + "Passage"];
      const starter = starters[lang];
      const format = mode || prefs.format;
      const track = race || (format === "race" && activeRace);
      const picker = initial && params.get("picker") === "1";
      const standalone = track
        ? track.topic !== "T"
        : format === "row" ||
          format === "hand" ||
          (format === "readyTexts" &&
            (requested === starter?.id || lang + "-" + requested === starter?.id) &&
            !Object.keys(filters[lang]).length);
      if (!library.has(lang) && (!starter || picker || !standalone)) {
        const timed = !track && !picker && starter && ["timed", "count", "burst"].includes(format);
        message.hidden = false;
        if (timed) await ensureSpeed(lang);
        else await ensureLibrary(lang);
      }
    } catch {
      if (request !== lastRequest) return;
      message.textContent = copy[lang].loadError;
      $("retry").hidden = false;
      $("retry").onclick = () => loadLanguage(lang, race);
      $("workspace").inert = !state;
      return;
    }
    if (request !== lastRequest) return;
    if (lang !== language && prefs.format === "targeted") prefs.format = "readyTexts";
    if (lang !== language) targets = [];
    if (lang !== language && prefs.format === "race" && !race) {
      race = Tempo.parseChallenge((lang === "ar" ? "A" : "E") + activeRace.id.slice(1));
    }
    language = lang;
    try {
      localStorage.setItem("keytempo.language", JSON.stringify(language));
    } catch {}
    if (mode) prefs.format = mode;
    if (mode === "timed") {
      const seconds = params.get("seconds");
      prefs.durationChoice = Tempo.durations.includes(seconds) ? seconds : "30";
    }
    if (mode === "row" && params.get("row") === "home") prefs.row = "home";
    if (mode === "readyTexts" && params.has("id")) prefs[lang + "Passage"] = params.get("id");
    // A drill that skipped the catalog must not replace a saved choice with the starter.
    if (library.has(lang) || (!race && prefs.format === "readyTexts"))
      prefs[lang + "Passage"] = selectedPassage(prefs).id;
    $("workspace").inert = false;
    message.hidden = true;
    if (race) {
      activeRace = race;
      prefs.format = "race";
    }
    reset(finePointer() || (!initial && Boolean(race)));
    if (initial && (params.has("challenge") || fragmentCode) && !race)
      $("notice").textContent = tr("invalidCode");
    if (!race && initial && params.get("picker") === "1") showSettings(true);
    initial = false;
    if (location.protocol !== "file:" && (location.search || fragmentCode)) {
      const clean = new URL(location.href);
      if (fragmentCode) clean.hash = "";
      clean.search = "";
      if (!race && (mode === "row" || mode === "hand")) {
        linkedDrill = mode;
        linkedRange = prefs[mode];
        clean.searchParams.set("mode", mode);
        if (mode === "row" && params.get("row") === "home") clean.searchParams.set("row", "home");
      }
      history.replaceState(history.state, "", clean.href);
    }
  }
  const defaults = {
    goalWpm: 0,
    goalAccuracy: 0,
    enPassage: "market",
    arPassage: "market",
    format: "readyTexts",
    countChoice: "25",
    durationChoice: "30",
    row: "home",
    hand: "outer",
    enSource: "mixed",
    arSource: "mixed",
    caps: true,
    punct: true,
    nums: false,
    code: false,
    marks: "none",
    strict: true,
    stop: false,
    lockDelete: false,
    vanish: false,
    ahead: false,
    dict: false,
    metro: false,
    bpm: 60,
    ramp: false,
    ghost: "off",
    target: 45,
    zones: false,
    hideAt: 0,
    hideStats: false,
    size: "medium",
    keyTone: "classicTone",
    hitColor: "mintInk",
    instantMotion: false,
  };
  const prefs = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem("keytempo.training.v3"));
    Object.assign(prefs, Tempo.preferences(defaults, saved));
  } catch {}
  let speaking = false;
  let allowedSpeech = false;
  try {
    allowedSpeech = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  } catch {}
  function stopDictation() {
    if (speaking)
      try {
        speaking = false;
        window.speechSynthesis.cancel();
      } catch {}
  }

  if (!allowedSpeech) prefs.dict = false;
  if (!WebAudio) prefs.metro = false;
  let customText = "",
    targets = [],
    burstTimer;
  const historyStore = createHistoryStore({
    storage: () => localStorage,
    locks: () => navigator.locks,
    normalizeRecord,
    parseBests: Tempo.bests,
    notify: (key) => { $("notice").textContent = tr(key); },
  });
  const { historyKey, bestKey, readHistory, saveHistory, bestId, storedBests, rememberBest, locked } = historyStore;
  function element(tag, cls, value) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    return n;
  }
  function action(key, fn) {
    const b = element("button", "studio-button", tr(key));
    b.type = "button";
    b.dataset.i18n = key;
    b.onclick = fn;
    return b;
  }
  const drawer = $("training-dialog"),
    historyDialog = $("history-dialog");
  drawer.addEventListener("close", () => {
    if (drawer.open) return;
    const form = $("training-form");
    form.onsubmit = null;
    form.querySelector("#passage-choice")?.remove();
    form.replaceChildren();
  });
  let settingsRequest;
  function loadSettings() {
    if (!settingsRequest)
      settingsRequest = new Promise((resolve, reject) => {
        const script = element("script");
        script.src = "settings.js";
        script.onload = resolve;
        script.onerror = () => {
          settingsRequest = null;
          script.remove();
          reject(Error("settings"));
        };
        document.head.append(script);
      });
    return settingsRequest;
  }

  function showSettings(openLibrary = false, pasted) {
    if (drawer.open || historyDialog.open) return;
    if (!window.keytempoSettings || !library.has(language)) {
      return withLibrary(() => showSettings(openLibrary, pasted), true);
    }
    window.keytempoSettings(
      {
        $,
        tr,
        language,
        digits,
        element,
        rows: library.get(language),
        selectedPassage,
        filters,
        prefs,
        localVoice,
        WebAudio,
        targets,
        drawer,
        customText,
        apply(draft, selection, draftText) {
          Object.assign(prefs, draft);
          if (draft.format === "readyTexts") filters[language] = selection;
          customText =
            draft.format === "custom" ? draftText.trim().replace(/\s+/gu, " ").normalize("NFC") : "";
          persistTraining();
          reset(true);
          if (prefs.dict) sayWord();
        },
      },
      openLibrary,
      pasted,
    );
  }
  function persistTraining() {
    try {
      localStorage.setItem("keytempo.training.v3", JSON.stringify(trainingSettings()));
    } catch {}
  }

  const vocalized = {
    daily: "فَتَحَ سَامِي بَابَ الْبَيْتِ وَخَرَجَ إِلَى السُّوقِ. حَمَلَ سَلَّةً صَغِيرَةً وَاشْتَرَى خُبْزًا طَازَجًا.",
    science: "وَضَعَ الْبَاحِثُ عَيِّنَةً صَغِيرَةً فِي الْمَاءِ. سَجَّلَ دَرَجَةَ الْحَرَارَةِ ثُمَّ قَارَنَ النَّتَائِجَ.",
    nature: "طَارَ عُصْفُورٌ فَوْقَ الشَّجَرَةِ. هَبَّ نَسِيمٌ خَفِيفٌ فَتَحَرَّكَتِ الْأَوْرَاقُ.",
    reading: "قَرَأَتْ لَيْلَى قِصَّةً قَصِيرَةً ثُمَّ كَتَبَتْ فِكْرَةً فِي دَفْتَرِهَا.",
  };
  const arabicSpecial = {
    bilingual:
      "راجع الفريق ملف JSON قبل إطلاق API الإصدار 2 ثم قارن زمن الاستجابة في Python مع 15 نتيجة سابقة.",
    shift: "أَكَّدَ إِنَّ آثَارًا لِأَنَّ لَأَقْرَأَ لِإِتْمَامِ أَمْرًا إِذًا آلَاءُ",
    similar: "ذيل دليل بذرة بدر ضوء صوت ضيف صيف طين ظن طاهر ظاهر هدية وجه فتى فتي هدى يدي",
  };
  const codeSamples = [
    "const total = prices.reduce((a, b) => a + b, 0);",
    "for item in items: print(item.name)",
    '<button type="button">Run</button>',
    "if (ready) { start(); }",
    "def square(x): return x ** 2",
  ];
  const pick = (items, r = Math.random) => items[Math.floor(r() * items.length)];
  function dailyRandom() {
    const d = new Date();
    let seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const physical = new Map();
  function keyboardMap() {
    const rows = keyboardRows
      .slice(0, 4)
      .map((row) =>
        row.filter(
          ([code]) => !["Tab", "CapsLock", "Backspace", "Enter", "ShiftLeft", "ShiftRight"].includes(code),
        ),
      );
    const shiftedEN = ["~!@#$%^&*()_+", "QWERTYUIOP{}|", 'ASDFGHJKL:"', "ZXCVBNM<>?"];
    const shiftedAR = [
      ["ّ", ..."!@#$%^&*)(_+"],
      ["َ", "ً", "ُ", "ٌ", "لإ", "إ", "‘", "÷", "×", "؛", "<", ">", "|"],
      ["ِ", "ٍ", "]", "[", "لأ", "أ", "ـ", "،", "/", "‌:", '"'],
      ["~", "ْ", "}", "{", "لآ", "آ", "’", ",", ".", "؟"],
    ];
    const zones = [
      [0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7],
      [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7, 7],
      [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7],
      [0, 1, 2, 3, 3, 4, 4, 5, 6, 7],
    ];
    physical.clear();
    rows.forEach((row, y) =>
      row.forEach(([code, en, ar], x) => {
        const zone = zones[y][x],
          base = keyboardLanguage === "ar" && ar ? ar : en.toLowerCase(),
          shift = keyboardLanguage === "ar" ? shiftedAR[y][x]?.replace(/\u200c/g, "") : shiftedEN[y][x];
        const key = { code, base, zone, x: x + [0, 0.5, 0.75, 1.25][y], y };
        physical.set(base, key);
        keyForCharacter.set(base, [code]);
        if (shift) {
          physical.set(shift, key);
          keyForCharacter.set(shift, [zone < 4 ? "ShiftRight" : "ShiftLeft", code]);
        }
      }),
    );
  }
  // Only built-in words and keyboard layouts are cached. Never retain a custom passage.
  const drillPickers = new Map();
  function makeDrillPicker() {
    const group = prefs.format === "hand" ? prefs.hand : prefs.row;
    const key = [language, keyboardLanguage, prefs.format, group].join("/");
    if (drillPickers.has(key)) return drillPickers.get(key);
    let pool = [...new Set(physical.values())].filter((k) =>
      prefs.format === "hand"
        ? prefs.hand === "outer"
          ? [0, 1, 6, 7].includes(k.zone)
          : prefs.hand === "left"
            ? k.zone < 4
            : k.zone >= 4
        : k.y === { symbols: 0, top: 1, home: 2, bottom: 3 }[prefs.row],
    );
    if (prefs.row === "symbols" && prefs.format === "row")
      pool = pool.filter((k) => k.code !== "Backquote" || language === "en");
    const choices = pool.map((k) => k.base);
    if (prefs.row === "symbols" && prefs.format === "row")
      for (const [glyph, k] of physical)
        if (pool.includes(k) && /[^\p{L}\p{M}]/u.test(glyph)) choices.push(glyph);
    const allowed = new Set(choices.filter((g) => g.length === 1));
    const real = wordBanks[language].filter((w) => graphemes(w).every((g) => allowed.has(g)));
    const draw = () =>
      real.length && Math.random() < 0.65
        ? pick(real)
        : Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => pick(choices)).join("");
    drillPickers.set(key, draw);
    return draw;
  }
  function localVoice() {
    try {
      return (
        allowedSpeech &&
        speechSynthesis.getVoices().find((v) => v.localService && v.lang.split("-")[0] === language)
      );
    } catch {
      return null;
    }
  }
  function trainingSettings() {
    return {
      ...prefs,
      format: ["custom", "targeted", "race"].includes(prefs.format) ? "timed" : prefs.format,
    };
  }
  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = element("a");
    link.href = url;
    link.download = "keytempo-" + name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function historyTools(pane, displayedRows) {
    const tools = element("div", "transfer");
    const notice = element("p", "history-status");
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-atomic", "true");
    if (historyStore.memoryOnly) notice.textContent = tr("sessionOnly");
    else if (historyStore.bestsUnavailable) notice.textContent = tr("bestsUnavailable");
    const input = element("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.hidden = true;
    const importButton = action("importData", () => input.click());
    const active = () => historyDialog.open && notice.isConnected;
    input.onchange = async () => {
      if (importButton.disabled || !active()) return;
      importButton.disabled = true;
      try {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 1048576) throw Error("size");
        const data = Tempo.backup(JSON.parse(await file.text()), initialSettings, defaults);
        if (!active() || !confirm(tr("replace"))) return;
        try {
          await ensureLibrary(data.language);
        } catch {
          notice.textContent = tr("loadError");
          return;
        }
        if (!active()) return;
        await locked(() => {
          // Another tab may hold the lock until after this dialog was dismissed.
          if (!active()) return;
          try {
            Tempo.restore(localStorage, [
              [storageKey, data.settings],
              ["keytempo.training.v3", data.training],
              [bestKey, data.bests],
              ["keytempo.language", data.language],
              [historyKey, data.history],
            ]);
          } catch {
            notice.textContent = tr("storageFailed");
            return;
          }
          historyStore.restored(data.history);
          Object.assign(settings, data.settings);
          Object.assign(prefs, data.training);
          if (!WebAudio) {
            settings.sound = false;
            prefs.metro = false;
          }
          filters.en = {};
          filters.ar = {};
          targets = [];
          customText = "";
          historyDialog.close();
          loadLanguage(data.language).then(() => {
            $("notice").textContent = tr("restored");
          });
        });
      } catch {
        notice.textContent = tr("invalid");
      } finally {
        input.value = "";
        importButton.disabled = false;
      }
    };
    tools.append(
      action("exportData", async () => {
        await historyStore.idle();
        if (!active()) return;
        const data = {
          version: 1,
          settings,
          language,
          training: trainingSettings(),
          history: readHistory(),
          bests: storedBests(),
        };
        download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "backup.json");
        notice.textContent = tr(historyStore.memoryOnly || historyStore.bestsUnavailable ? "partialExport" : "exported");
      }),
      importButton,
      input,
    );
    if (displayedRows.length) {
      const clear = action("clear", () => {
        if (!window.confirm(tr("clearQuestion"))) return;
        locked(() => {
          if (!active()) return;
          if (JSON.stringify(readHistory()) !== JSON.stringify(displayedRows)) {
            notice.textContent = tr("historyChanged");
            const refresh = action("refreshHistory", openHistory);
            clear.replaceWith(refresh);
            refresh.focus();
            return;
          }
          saveHistory([]);
          openHistory();
          if (!historyStore.memoryOnly && !historyStore.bestsUnavailable)
            pane.querySelector(".history-status").textContent = tr("clearedHistory");
        });
      });
      tools.append(clear);
    }
    pane.append(tools, notice);
  }
  function resultCard(record) {
    const canvas = element("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#151722";
    ctx.fillRect(0, 0, 1200, 630);
    ctx.fillStyle = "#ffb84d";
    ctx.fillRect(75, 75, 54, 54);
    ctx.fillStyle = "#151722";
    ctx.fillRect(86, 101, 32, 6);
    ctx.font = "bold 52px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText("keytempo", 150, 118);
    ctx.textAlign = "center";
    ctx.direction = language === "ar" ? "rtl" : "ltr";
    for (const [x, value, title] of [
      [330, record.speedMeasured === false ? "—" : digits(record.wpm), "wpm"],
      [870, percent(record.accuracy), "accuracy"],
    ]) {
      ctx.font = "bold 130px sans-serif";
      ctx.fillStyle = "#ffb84d";
      ctx.fillText(value, x, 360, 490);
      ctx.font = "42px sans-serif";
      ctx.fillStyle = "#fff";
      ctx.fillText(tr(title), x, 440);
    }
    ctx.fillStyle = "#bfc5d6";
    ctx.font = "36px sans-serif";
    const caption = record.challengeId
      ? describeRace(state.race) + "  ·  " + invitationCode(state.race, record.wpm)
      : tr(record.format) + "  ·  " + durationText(Math.round(record.duration));
    ctx.fillText(caption, 600, 555, 1080);
    canvas.toBlob((blob) => {
      if (blob) download(blob, "score.png");
    }, "image/png");
  }
  function resultActions(pane, record, exactAccuracy) {
    const tools = element("div", "transfer");
    tools.append(action("share", () => resultCard(record)));
    if (prefs.goalWpm || prefs.goalAccuracy) {
      const met = record.wpm >= prefs.goalWpm && exactAccuracy >= prefs.goalAccuracy;
      const goals = [
        prefs.goalWpm && digits(prefs.goalWpm) + " " + tr("wpm"),
        prefs.goalAccuracy && percent(prefs.goalAccuracy),
      ].filter(Boolean);
      pane.prepend(element("p", "badge", tr(met ? "met" : "notYet") + " · " + goals.join(" / ")));
    }
    if (record.format === "readyTexts" && record.clean) {
      const passage = selectedPassage(prefs);
      const next = Tempo.levels[Tempo.levels.indexOf(passage.difficulty) + 1];
      if (next)
        tools.append(
          action("levelUp", function progressLevel() {
            if (!library.has(language)) return withLibrary(progressLevel);
            const pool = library
              .get(language)
              .filter((p) => p.category === passage.category && p.difficulty === next);
            if (!pool.length) return;
            filters[language] = { category: passage.category, level: next };
            prefs[language + "Passage"] = pick(pool).id;
            persistTraining();
            reset(true);
          }),
        );
    }
    pane.prepend(tools);
  }
  function advancePassage() {
    const key = language + "Passage";
    const entries = Tempo.filter(library.get(language), filters[language]);
    const current = entries.indexOf(selectedPassage(prefs));
    prefs[key] = entries[(current + 1) % entries.length].id;
    persistTraining();
  }

  let warmupOffset = 0;
  function nextText() {
    if (!library.has(language)) return withLibrary(nextText);
    if (prefs.format === "dailyWarm") warmupOffset++;
    else advancePassage();
    reset(true);
  }
  function* connectedDailyPassages(lang, random) {
    const passages = library.get(lang).filter((row) => !row.poetrySource);
    let index = (Math.floor(random() * 4294967296) + warmupOffset) % passages.length;
    while (true) {
      yield* passages[index].text.split(" ");
      index = (index + 1) % passages.length;
    }
  }
  function* trainingWords() {
    if (state.race) {
      for (const text of Tempo.challengeWords(state.race, library.get(language))) yield { text };
      return;
    }
    // Compute eligible keys and words once per exercise, never once per emitted word.
    if (prefs.format === "row" || prefs.format === "hand") {
      const next = makeDrillPicker();
      while (true) yield { text: next() };
    }
    const targetPools = new Map();
    const warmup = connectedDailyPassages(language, dailyRandom());

    let i = 0,
      queue = [],
      topic,
      source = language === "ar" ? prefs.arSource : prefs.enSource;
    const topics = Object.keys(vocalized);
    const theme = () => (topics.includes(source) ? source : pick(topics));
    const topicDecks = {};
    const custom = customText.split(/\s+/u);
    while (true) {
      let text;
      if (state.passageWords) text = state.passageWords[i];
      else if (prefs.format === "custom") text = custom[i] ?? "";
      else if (prefs.format === "dailyWarm") text = warmup.next().value;
      else if (prefs.format === "targeted") {
        const token = targets[i % targets.length];
        if (!targetPools.has(token)) targetPools.set(token, wordBanks[language].filter((w) => w.includes(token)));
        const bank = targetPools.get(token);
        text = bank.length ? pick(bank) : token.trim() || drawWord();
      } else {
        if (!queue.length) {
          topic = theme();
          let material;
          if (language === "en" && prefs.code) material = pick(codeSamples);
          else if (source === "words") material = drawWord();
          else if (language === "ar" && arabicSpecial[source]) material = arabicSpecial[source];
          else if (language === "ar" && prefs.marks !== "none") {
            material = vocalized[topic];
            if (prefs.marks === "partial")
              material = material.replace(/[\u064b-\u0652]/gu, (g, n) => (n % 3 ? "" : g));
          } else {
            if (!speedPools.has(language)) speedPools.set(language, Tempo.speedPool(library.get(language)));
            if (!topicDecks[topic]?.length) topicDecks[topic] = shuffledDeck(speedPools.get(language)[topic]);
            material = topicDecks[topic].pop();
          }
          if (language === "en" && !prefs.code) {
            if (!prefs.caps) material = material.toLowerCase();
            if (!prefs.punct) material = material.replace(/[.,!?;:'"]/g, "");
            if (prefs.nums) material += " " + (10 + Math.floor(Math.random() * 90));
          }
          queue = material.split(/\s+/u);
        }
        text = queue.shift();
      }
      i++;
      yield { text };
    }
  }

  function normalizeRecord(a) {
    if (!a) return null;
    const row = Tempo.record({
      ...a,
      wpm: Number(a.wpm ?? a.netWpm),
      accuracy: Number(a.accuracy ?? 0),
      duration: Number(a.duration ?? a.seconds ?? a.durationSeconds ?? 0),
    });
    if (row?.format === "readyTexts" && !row.passageId && a.passageTitle)
      row.passageId = library.get(row.lang)?.find((p) => p.title === a.passageTitle)?.id;
    return row;
  }
  function matching(a) {
    return (
      a.lang === language &&
      a.format === prefs.format &&
      (prefs.format !== "timed" || a.duration === seconds) &&
      (prefs.format !== "race" || a.challengeId === state.race.id)
    );
  }
  function bestOf(rows) {
    const saved = storedBests()[bestId({ lang: language, format: prefs.format, duration: seconds })];
    const qualifying = rows.filter((a) => matching(a) && (a.clean ?? a.accuracy >= 97)).map((a) => a.wpm);
    if (saved !== undefined) qualifying.push(saved);
    return qualifying.length ? Math.max(...qualifying) : null;
  }
  function elapsedAt(now) {
    return state.startedAt === null
      ? 0
      : Math.max(0, ((state.restStart ?? now) - state.startedAt - state.restMs) / 1000);
  }
  function arabicDigit(c) {
    return /^[٠-٩]$/.test(c) ? String(c.charCodeAt(0) - 1632) : c;
  }
  function equivalent(actual, expected) {
    if (!actual || !expected) return actual === expected;
    return (
      actual === expected ||
      (state.race?.topic === "N" && arabicDigit(actual) === expected) ||
      (!state.race && language === "ar" && !prefs.strict && actual === expected.replace(/^[أإآ]/u, "ا"))
    );
  }
  function partialGlyph(actual, expected) {
    return (
      !!expected &&
      !equivalent(actual, expected) &&
      expected.normalize("NFD").startsWith(actual.normalize("NFD"))
    );
  }
  function telemetry(glyph, expected, hit, index, offset, now) {
    const event = { glyph, expected, hit, index, offset, t: elapsedAt(now), now, batch: state.batch };
    const prev = state.events.at(-1);
    if (
      hit &&
      prev?.hit &&
      prev.batch !== event.batch &&
      index === prev.index &&
      offset === prev.offset + 1 &&
      prev.glyph !== " " &&
      glyph !== " "
    ) {
      const pair = prev.expected + expected,
        sample = state.pairs.get(pair) ?? { sum: 0, n: 0 };
      sample.sum += now - prev.now;
      sample.n++;
      state.pairs.set(pair, sample);
    }
    state.events.push(event);
  }
  function diagnostics() {
    const errors = { swap: 0, neighbor: 0, omit: 0, other: 0 };
    let skipWord = -1,
      shift = 0;
    for (let i = 0; i < state.events.length; i++) {
      const e = state.events[i],
        next = state.events[i + 1],
        target = words[e.index].glyphs;
      if (e.index !== skipWord || e.offset === 0) {
        skipWord = e.index;
        shift = 0;
      }
      if (e.hit) {
        shift = 0;
        continue;
      }
      if (
        next &&
        !next.hit &&
        next.index === e.index &&
        next.offset === e.offset + 1 &&
        e.glyph === next.expected &&
        next.glyph === e.expected
      ) {
        errors.swap++;
        i++;
        continue;
      }
      if (shift && e.glyph === target[e.offset + shift]) continue;
      if (e.glyph === " " && e.offset < target.length) {
        errors.omit += Math.max(0, target.length - e.offset - shift);
        continue;
      }
      if (e.glyph === target[e.offset + 1]) {
        errors.omit++;
        shift = 1;
        continue;
      }
      const a = physical.get(e.expected[0]),
        b = physical.get(e.glyph[0]);
      if (a && b && a !== b && Math.abs(a.y - b.y) <= 1 && Math.abs(a.x - b.x) <= (a.y === b.y ? 1 : 0.85))
        errors.neighbor++;
      else errors.other++;
    }
    return errors;
  }
  function chart(parent, rows, seriesKeys, title, duration = null) {
    const withErrors = duration !== null;
    const ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      axis = document.createElementNS(ns, "svg"),
      ticks = document.createElementNS(ns, "svg"),
      plot = element("div", "plot"),
      W = 640,
      H = 130,
      pad = 8;
    function shape(tag, attrs, value, layer = svg) {
      const n = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (value !== undefined) n.textContent = value;
      layer.append(n);
      return n;
    }
    parent.append(element("h3", "", tr(title)));
    // Scale only the data. Axis labels keep their CSS font size on narrow screens.
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", tr(title));
    plot.append(axis, svg, ticks);
    const max = Math.max(1, ...rows.flatMap((r) => seriesKeys.map((k) => r[k]))),
      x = (i) => pad + (i * (W - 2 * pad)) / Math.max(1, rows.length - 1),
      y = (n) => H - 10 - (n * (H - 24)) / max;
    for (const n of [0, max === 1 ? 0.5 : Math.ceil(max / 2), max]) {
      shape("line", { x1: pad, x2: W - pad, y1: y(n), y2: y(n), class: "gridline" });
      shape("text", { x: "100%", y: (100 * y(n)) / H + "%", dy: "0.32em", "text-anchor": "end" }, digits(n), axis);
    }
    seriesKeys.forEach((k, j) => {
      shape("polyline", { points: rows.map((r, i) => x(i) + "," + y(r[k])).join(" "), class: "line s" + j });
      if (rows.length === 1) shape("circle", { cx: x(0), cy: y(rows[0][k]), r: 3, class: "dot s" + j });
    });
    if (withErrors)
      rows.forEach((b, i) => {
        if (b.errors) shape("circle", { cx: x(i), cy: H - 3, r: 2.5, class: "error-dot" });
      });
    shape("text", { x: 0, y: "1em" }, digits(withErrors ? Math.round(100 * duration / rows.length) / 100 : 1), ticks);
    if (rows.length > 1)
      shape("text", { x: "100%", y: "1em", "text-anchor": "end" }, digits(withErrors ? Math.round(duration * 100) / 100 : rows.length), ticks);
    parent.append(plot);
    const legend = element("div", "legend");
    [...seriesKeys, ...(withErrors ? ["misses"] : [])].forEach((k, i) =>
      legend.append(element("span", "s" + i, tr(k))),
    );
    parent.append(legend);
  }
  function appendAttempts(pane, rows) {
    const list = element("ol", "history-list");
    list.id = "saved-attempts";
    // Keep aggregates and exports complete. Only defer the older list items.
    const recent = 20;
    let cursor = rows.length;
    function appendUntil(limit) {
      while (cursor > limit) {
        const r = rows[--cursor];
        const date = new Date(r.date);
        const weakest = Object.entries(r.misses).sort((a, b) => b[1] - a[1])[0]?.[0];
        list.append(
          element(
            "li",
            "",
            [
              r.date && Number.isFinite(+date) ? date.toLocaleString(language) : "—",
              r.lang === "ar" ? "العربية" : "English",
              library.get(r.lang)?.find((p) => p.id === r.passageId)?.title ??
                r.passageTitle ??
                (r.challengeId ? describeRace(Tempo.parseChallenge(r.challengeId)) : tr(r.format)) ??
                tr("timed"),
              durationText(Math.round(r.duration)),
              (r.speedMeasured === false ? "—" : digits(r.wpm)) + " " + tr("wpm"),
              percent(r.accuracy),
              weakest === " " ? tr("spaceKey") : weakest,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
        );
      }
    }
    appendUntil(Math.max(0, rows.length - recent));
    pane.append(list);
    if (cursor) {
      const more = action("olderAttempts", () => {
        const first = list.children.length;
        appendUntil(0);
        more.remove();
        list.children[first].tabIndex = -1;
        list.children[first].focus();
      });
      more.setAttribute("aria-controls", list.id);
      pane.append(more);
    }
  }
  function openHistory() {
    const pane = $("history-content");
    pane.replaceChildren();
    const rows = readHistory();
    pane.append(element("p", "history-privacy", tr("sharedHistory")));
    const best = bestOf(rows);
    historyTools(pane, rows);
    const latestRace = rows
      .slice()
      .reverse()
      .find((r) => r.challengeId && r.lang === language);
    if (latestRace) {
      const race = state.race || Tempo.parseChallenge(latestRace.challengeId);
      const board = element("section", "history-ranks");
      board.append(element("h3", "", describeRace(race) + " · " + durationText(race.seconds)));
      const ranking = element("div");
      showRanks(ranking, race);
      board.append(ranking);
      pane.append(board);
    }
    pane.append(
      element(
        "h3",
        "",
        tr("best") + " · " + tr(prefs.format) + " · " + (best === null ? tr("noBest") : digits(best) + " " + tr("wpm")),
      ),
    );
    if (!rows.length) pane.append(element("p", "", tr("empty")));
    else {
      const measured = rows.filter((r) => r.speedMeasured !== false);
      if (measured.length) {
        chart(pane, measured.map((r) => ({ net: r.wpm, accuracy: r.accuracy })), ["net", "accuracy"], "trend");
      }
      pane.append(element("h3", "", tr("heat")));
      const counts = new Map();
      const languageRows = rows.filter((r) => r.lang === language);
      const hasPrivateRounds = languageRows.some((r) => r.format === "custom" || r.format === "targeted");
      if (hasPrivateRounds) pane.append(element("p", "", tr("privateMisses")));
      for (const r of languageRows)
        for (const [k, n] of Object.entries(r.misses)) counts.set(k, (counts.get(k) || 0) + Number(n));
      const heat = element("div", "chips");
      const peak = Math.max(1, ...counts.values());
      for (const [k, n] of [...counts].sort((a, b) => b[1] - a[1])) {
        const chip = element("kbd", "", (k === " " ? tr("spaceKey") : k) + " · " + digits(n));
        chip.style.setProperty("--heat", Math.round(15 + (25 * n) / peak) + "%");
        heat.append(chip);
      }
      if (counts.size) pane.append(heat);
      else if (!hasPrivateRounds) pane.append(element("p", "", tr("noHistoryErrors")));
      if (counts.size)
        pane.append(
          action("weakDrill", () => {
            historyDialog.close();
            startTarget(
              [...counts]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([glyph]) => glyph),
            );
          }),
        );
      appendAttempts(pane, rows);
    }
    if (!historyDialog.open) historyDialog.showModal();
    else historyDialog.querySelector(".close").focus({ preventScroll: true });
    historyDialog.scrollTop = 0;
  }
  function startTarget(items) {
    targets = items;
    prefs.format = "targeted";
    reset(true);
  }
  function showSpeedMetrics(pane, duration) {
    const bins = Tempo.speedSeries(state.events, state.samples, duration),
      mean = bins.reduce((a, b) => a + b.raw, 0) / bins.length;
    const sd = Math.sqrt(bins.reduce((a, b) => a + (b.raw - mean) ** 2, 0) / bins.length);
    const metrics = element("div", "metrics");
    function metric(k, v) {
      const box = element("div");
      box.append(element("small", "", tr(k)), element("strong", "", v));
      metrics.append(box);
    }
    metric(
      "raw",
      digits(Math.round((state.events.length * 12) / duration)),
    );
    metric("consistency", percent(mean ? Math.round(Math.max(0, 1 - sd / mean) * 100) : 0));
    if (prefs.format === "burst") metric("peak", digits(state.peak));
    pane.append(metrics);
    chart(pane, bins, ["net", "raw"], "chart", duration);
    return metrics;
  }
  function showDiagnostics(duration) {
    const pane = $("diagnostics");
    pane.replaceChildren();
    const metrics = hasSpeedSample() ? showSpeedMetrics(pane, duration) : null;
    if (!metrics) pane.append(element("p", "", tr("unmeasured")));
    pane.append(element("h3", "", tr("errors")));
    const patterns = element("div", "chips");
    for (const [k, n] of Object.entries(diagnostics()))
      patterns.append(element("span", "", tr(k) + " · " + digits(n)));
    pane.append(patterns, element("h3", "", tr("slow")));
    const pairs = [...state.pairs]
      .map(([key, v]) => [key, Math.round(v.sum / v.n)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const chips = element("div", "chips");
    for (const [p, n] of pairs) chips.append(element("kbd", "", p + " · " + digits(n) + " " + tr("ms")));
    pane.append(pairs.length ? chips : element("p", "", tr("noPairs")));
    if (pairs.length) pane.append(action("pairDrill", () => startTarget(pairs.map((p) => p[0]))));
    if (state.misses.size)
      pane.append(
        action("weakDrill", () =>
          startTarget(
            [...state.misses]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map((p) => p[0]),
          ),
        ),
      );
    const record = {
      ...(state.race ? { challengeId: state.race.id } : {}),
      date: new Date().toISOString(),
      lang: language,
      format: prefs.format,
      passageTitle: state.passageWords ? selectedPassage(prefs).title : undefined,
      passageId: state.passageWords ? selectedPassage(prefs).id : undefined,
      duration: state.timed ? seconds : duration,
      ...(!hasSpeedSample() ? { speedMeasured: false } : {}),
      wpm: wpm(duration),
      accuracy: accuracy(),
      misses: ["custom", "targeted"].includes(prefs.format) ? {} : Object.fromEntries(state.misses),
    };
    const exact = (100 * state.correct) / (state.correct + state.incorrect);
    record.clean = hasSpeedSample() && exact >= 97;
    resultActions(pane, record, exact);
    if (state.race) showRaceOutcome(state.race, record);
    const badge = element("p", "badge");
    pane.prepend(badge);
    locked(() => {
      const rows = readHistory();
      const similar = rows.filter(
        (r) =>
          r.speedMeasured !== false &&
          r.lang === record.lang &&
          r.format === record.format &&
          (r.format !== "timed" || r.duration === record.duration) &&
          (r.format !== "race" || r.challengeId === record.challengeId),
      );
      const best = Math.max(
        storedBests()[bestId(record)] || 0,
        ...similar.filter((r) => r.clean ?? r.accuracy >= 97).map((r) => r.wpm),
      );
      if (record.clean && record.wpm > best) {
        badge.textContent = tr(record.accuracy === 100 ? "pb" : "accurateBest");
        // Challenge IDs are high-cardinality. Keep their bests within the bounded history.
        if (!record.challengeId) rememberBest(record);
      }
      saveHistory([...rows, record].slice(-100));
      if (metrics && similar.length) {
        const d = record.wpm - similar.at(-1).wpm;
        metrics.append(
          element("small", "", tr("delta") + " " + (d > 0 ? "+" : "") + digits(d) + " " + tr("wpm")),
        );
      }
    });
  }
  function sayWord() {
    if (!state.dict || !allowedSpeech || state.phase === "done") return;
    try {
      const word = words[cursorLocation().index];
      if (!word) return;
      const voice = localVoice();
      if (!voice || ["custom", "targeted"].includes(prefs.format)) throw Error("local voice unavailable");
      const u = new SpeechSynthesisUtterance(word.text);
      u.voice = voice;
      u.lang = language === "ar" ? "ar-SA" : "en-US";
      u.onerror = (e) => {
        if (["canceled", "interrupted"].includes(e.error)) return;
        prefs.dict = state.dict = false;
        document.body.classList.remove("dictating");
        $("listen").hidden = true;
        queuePaint();
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      speaking = true;
    } catch {
      prefs.dict = state.dict = false;
      document.body.classList.remove("dictating");
      $("listen").hidden = true;
      queuePaint();
    }
  }
  function pace(now, elapsed) {
    if (prefs.metro && soundBank && now >= state.nextTick) {
      const bpm = prefs.bpm + (prefs.ramp ? 5 * Math.floor(elapsed / 20) : 0);
      state.nextTick = now + 60000 / bpm;
      try {
        const c = soundBank.context,
          o = c.createOscillator(),
          gain = c.createGain();
        o.frequency.value = 670;
        gain.gain.setValueAtTime(0.045, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.04);
        o.connect(gain);
        gain.connect(soundBank.output);
        o.onended = () => {
          o.disconnect();
          gain.disconnect();
        };
        o.start();
        o.stop(c.currentTime + 0.045);
      } catch {}
    }
    if (state.race?.goal || prefs.ghost !== "off") queuePaint();
  }
  function paintAids(index, offset, scroll) {
    const w = words[index];
    const next = prefs.ahead && !state.dict ? words[index + 1] : null;
    if (next !== nextWordHighlight) {
      nextWordHighlight?.element.classList.remove("look");
      next?.element.classList.add("look");
      nextWordHighlight = next;
    }
    w.element.classList.toggle("vanished", Boolean(prefs.vanish && offset));
    const ghost = $("ghost");
    ghost.hidden = true;
    if ((!state.race?.goal && prefs.ghost === "off") || state.phase !== "running") return;
    let pos = Math.floor((elapsedAt(performance.now()) * state.pacer) / 12),
      wi = 0;
    while (wi < words.length && pos > words[wi].glyphs.length) {
      pos -= words[wi++].glyphs.length + 1;
    }
    const g = words[wi];
    if (!g) return;
    const line = g.element.getBoundingClientRect(),
      y = line.top - track.getBoundingClientRect().top - scroll + (line.height - caret.offsetHeight) / 2;
    if (y < 0 || y > viewport.clientHeight) return;
    ghost.hidden = false;
    ghost.style.transform =
      "translate(" + (caretBoundary(g, wi, pos) - viewport.getBoundingClientRect().left) + "px," + y + "px)";
  }
  function endSegment() {
    if (!Number.isFinite(state.limit) || state.phase !== "running") return;
    const idx = state.records.length - 1,
      last = state.records[idx];
    if (
      idx !== state.limit - 1 ||
      last.letters.length < words[idx].glyphs.length ||
      partialGlyph(last.letters.at(-1), words[idx].glyphs.at(-1))
    )
      return;
    if (prefs.format !== "burst") {
      finish();
      return;
    }
    const now = performance.now(),
      span = Math.max(0.001, elapsedAt(now) - state.burstStart);
    state.peak = Math.max(state.peak, Math.round(((state.retained - state.burstRetained) * 12) / span));
    if (state.round === 5) {
      finish();
      return;
    }
    state.restStart = now;
    capture.readOnly = true;
    updateReadouts();
    burstTimer = setTimeout(() => {
      state.restMs += performance.now() - state.restStart;
      state.restStart = null;
      state.round++;
      state.burstStart = elapsedAt(performance.now());
      state.burstRetained = state.retained;
      state.limit += 5;
      capture.value += " ";
      state.burstBoundary = capture.value.length;
      state.raw = capture.value;
      state.glyphs = graphemes(state.raw);
      state.dirtyFrom = state.records.length - 1;
      state.records.at(-1).submitted = true;
      state.records.push(emptyRecord());
      state.autoSpaces.add(state.glyphs.length - 1);
      capture.readOnly = false;
      ensureWords(state.limit);
      queuePaint();
      updateReadouts();
    }, 2000);
  }

  // Use the same generator for the preview, a retry, and the recipient of a challenge.
  const raceLevel = (level) => tr(["", "raceEasy", "raceMedium", "raceHard"][level]);
  const describeRace = (race) => tr("track" + race.topic) + " · " + raceLevel(race.level);
  const invitationCode = (race, goal) =>
    race.id + (Number.isInteger(goal) && goal > 0 && goal < 1000 ? "-" + goal : "");
  function editionCode(topic, level, time, edition) {
    return (
      (language === "ar" ? "A" : "E") + topic + level + "-" + time + "-" + String(edition).padStart(4, "0")
    );
  }
  function nextEdition(race) {
    const edition = (race.edition + 1 + Math.floor(Math.random() * 9999)) % 10000;
    return Tempo.parseChallenge(editionCode(race.topic, race.level, race.seconds, edition));
  }
  function startRace(race, ranked = false) {
    if (raceDialog.open) raceDialog.close();
    if (historyDialog.open) historyDialog.close();
    if (race.lang !== language || (race.topic === "T" && !library.has(race.lang)))
      return loadLanguage(race.lang, race);
    activeRace = race;
    prefs.format = "race";
    reset(true, ranked);
  }

  // A file or local development address cannot be opened on another device. Send a code instead.
  async function copyRace(race, goal) {
    const code = invitationCode(race, goal);
    const link = new URL(location.href);
    link.search = "";
    // The fragment keeps the optional WPM target out of the HTTP request.
    link.hash = "challenge=" + code;
    const local = link.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(link.hostname);
    const value = local ? code : link.href;
    const field = $("invite-text");
    const notice = $("invite-status");
    field.value = value;
    notice.textContent = "";
    $("race-invite").hidden = false;
    if ($("race-invite").getBoundingClientRect().bottom > window.innerHeight)
      $("race-invite").scrollIntoView({ block: "nearest" });
    try {
      await navigator.clipboard.writeText(value);
      if (field.value === value) notice.textContent = tr("copied");
    } catch {
      if (field.value !== value || $("race-invite").hidden) return;
      notice.textContent = tr("copyManually");
      field.focus();
      field.select();
    }
  }
  $("copy-race").onclick = () => copyRace(state.race, state.race.goal);
  $("invite-text").onclick = () => $("invite-text").select();
  function prepareRaceDialog() {
    const template = $("race-template");
    if (!template) return;
    template.replaceWith(template.content);
    translateControls(raceDialog, copy[language]);
    raceDialog.querySelector(".close").onclick = () => raceDialog.close();
    $("join-input").oninput = () => {
      $("join-error").textContent = "";
    };
    $("join-form").onsubmit = (event) => {
      event.preventDefault();
      let code = $("join-input").value.trim();
      if (code.startsWith("https://")) {
        try {
          const link = new URL(code);
          code =
            new URLSearchParams(link.hash.slice(1)).get("challenge") || link.searchParams.get("challenge");
        } catch {
          code = "";
        }
      }
      const race = Tempo.parseChallenge(code);
      if (!race) {
        $("join-error").textContent = tr("invalidCode");
        $("join-input").focus();
        return;
      }
      startRace(race);
    };
  }

  function showRaceOutcome(race, record) {
    const result = $("race-outcome");
    result.hidden = false;
    const gap = race.goal - record.wpm;
    const verdict =
      gap > 0
        ? tr("gapGoal") + " · " + digits(gap) + " " + tr("wpm")
        : tr(gap === 0 ? "tiedGoal" : "aheadOfGoal");
    const title = race.goal ? verdict : tr(record.clean ? "raceClean" : "racePractice");
    const actions = element("div", "transfer");
    const copy = action("challengeFriend", () => copyRace(race, record.wpm));
    copy.classList.add("primary");
    actions.append(
      copy,
      action("raceAgain", repeatRound),
      action("raceNext", () => startRace(nextEdition(race))),
      action("raceBoard", () => openRace("scores", race)),
    );
    result.replaceChildren(element("strong", "", title), actions);
    result.append($("race-invite"));
    actions.append(action("leaders",()=>openLeaders()));
    if (state.ranked) {
      state.duration = record.duration;
      leaders.submitRank(state, result);
    }
  }

  // A ranked run is opt-in. No text, key events, name or practice history leaves the page.
  const board = $("leaders");
  let leaders;
  let leaderRequest;
  async function loadLeaders() {
    if (!window.keytempoLeaders) {
      leaderRequest ??= new Promise((resolve, reject) => {
        const script = element("script");
        script.src = "leaders.js";
        script.onload = resolve;
        script.onerror = () => {
          leaderRequest = null;
          script.remove();
          reject(Error("leaders"));
        };
        document.head.append(script);
      });
      await leaderRequest;
    }
    leaders ??= window.keytempoLeaders({
      $, board, element, tr, digits, percent,
      getLanguage: () => language,
      isCurrent: run => run === state,
      compete: () => withLibrary(() =>
        startRace(Tempo.parseChallenge(editionCode("T", 1, 60, 2026)), true)),
    });
  }
  function openLeaders() {
    if (!leaders) return withLibrary(openLeaders, false, loadLeaders);
    leaders.openLeaders();
  }
  $("open-leaders").onclick = openLeaders;

  let periodDays = 7;
  function showRanks(container, race) {
    const row = element("div", "ranking-head");
    const period = element("div", "rank-switch");
    period.setAttribute("role", "group");
    period.setAttribute("aria-label", tr("period"));
    const podium = element("ol", "podium");
    const empty = element("p", "rank-empty", tr("raceEmpty"));
    function render() {
      const top = Tempo.podium(readHistory(), race, periodDays);
      for (const button of period.children)
        button.setAttribute("aria-pressed", String(button.value === String(periodDays)));
      podium.replaceChildren();
      empty.hidden = top.length > 0;
      podium.hidden = !top.length;
      for (const [i, record] of top.entries()) {
        const item = element("li", "rank-" + (i + 1));
        const again = element("button");
        const date = new Date(record.date).toLocaleDateString(language, { day: "numeric", month: "short" });
        again.append(
          element("span", "place", digits(i + 1)),
          element("strong", "", digits(record.wpm)),
          element("small", "", tr("wpm")),
          element("span", "rank-accuracy", percent(record.accuracy)),
          element("small", "", date),
        );
        again.title = tr("raceAgain");
        again.append(element("span", "sr-only", tr("raceAgain")));
        again.onclick = () =>
          startRace(Tempo.parseChallenge(invitationCode({ id: record.challengeId }, record.wpm)));
        item.append(again);
        podium.append(item);
      }
    }
    for (const [key, days] of [
      ["lastWeek", 7],
      ["lastMonth", 30],
    ]) {
      const button = action(key, () => {
        periodDays = days;
        render();
      });
      button.value = String(days);
      period.append(button);
    }
    row.append(element("strong", "", tr("raceBoard")), period);
    container.replaceChildren(row, element("p", "", tr("raceLocal")), empty, podium);
    render();
  }

  function openRace(view = "configure", chosen = null) {
    if (!library.has(language)) return withLibrary(() => openRace(view, chosen));
    if (raceDialog.open) return;
    prepareRaceDialog();
    const recent = readHistory()
      .slice()
      .reverse()
      .find((r) => r.challengeId && r.lang === language);
    let draft =
      chosen ||
      state.race ||
      Tempo.parseChallenge(recent?.challengeId) ||
      Tempo.parseChallenge(editionCode("T", 1, 30, Math.floor(Date.now() / 86400000) % 10000));
    const tabs = ["configure", "enter", "scores"];
    const controls = raceDialog.querySelectorAll("[data-topic], [data-level], [data-seconds]");
    function render() {
      for (const tab of tabs) $("race-" + tab).setAttribute("aria-pressed", String(tab === view));
      $("join-form").hidden = view !== "enter";
      $("race-options").hidden = view === "enter";
      $("race-preview").hidden = view !== "configure";
      $("race-ranks").hidden = view !== "scores";
      for (const b of controls) {
        const key = ["topic", "level", "seconds"].find((name) => b.hasAttribute("data-" + name));
        if (key === "seconds") b.textContent = digits(+b.dataset.seconds) + (language === "ar" ? " ث" : "s");
        b.setAttribute("aria-pressed", String(b.dataset[key] === String(draft[key])));
      }
      if (view === "scores") showRanks($("race-ranks"), draft);
      if (view !== "configure") return;
      const hint = {
        N: ["numericStarter", "topicN", "numericExpert"],
        S: ["spellingStarter", "spellingMiddle", "spellingExpert"],
      }[draft.topic]?.[draft.level - 1];
      $("race-kind").textContent = tr(hint || "topic" + draft.topic);
      const preview = $("race-sample");
      const generator = Tempo.challengeWords(draft, library.get(language));
      preview.lang = ["N", "C"].includes(draft.topic) ? "en" : language;
      preview.dir = preview.lang === "ar" ? "rtl" : "ltr";
      preview.textContent = Array.from({ length: 16 }, () => generator.next().value).join(" ");
    }
    $("join-input").value = "";
    $("join-error").textContent = "";
    for (const tab of tabs)
      $("race-" + tab).onclick = () => {
        view = tab;
        render();
        if (tab === "enter") $("join-input").focus();
      };
    for (const b of controls)
      b.onclick = () => {
        const { topic, level, seconds } = b.dataset;
        draft = Tempo.parseChallenge(
          editionCode(topic || draft.topic, level || draft.level, seconds || draft.seconds, draft.edition),
        );
        render();
      };
    $("race-shuffle").onclick = () => {
      draft = nextEdition(draft);
      render();
    };
    $("race-start").onclick = () => startRace(draft);
    render();
    raceDialog.showModal();
    raceDialog.scrollTop = 0;
    $("race-" + view).focus({ preventScroll: true });
  }
  $("open-race").onclick = (event) => {
    // A pointer click in WebKit may not focus the opener. Give the native
    // dialog a return target when the user dismisses it with Escape.
    event.currentTarget.focus({ preventScroll: true });
    openRace();
  };

  $("quick-test").onclick = function quickTest() {
    if (!library.has(language) && !speedPools.has(language)) return withLibrary(quickTest, false, ensureSpeed);
    prefs.format = "timed";
    reset(true);
  };
  $("next-text").onclick = nextText;
  $("open-training").onclick = () => showSettings();
  $("open-history").onclick = (event) => {
    event.currentTarget.focus({ preventScroll: true });
    openHistory();
  };
  $("listen").onclick = () => {
    sayWord();
    capture.focus();
  };
  for (const d of [drawer, historyDialog]) d.querySelector(".close").onclick = () => d.close();
  $("library").onclick = () => showSettings(true);
  $("daily").onclick = function daily() {
    if (!library.has(language)) return withLibrary(daily);
    warmupOffset = 0;
    prefs.format = "dailyWarm";
    reset(true);
  };
  loadLanguage(
    linkedRace?.lang || (["ar", "en"].includes(requestLanguage) ? requestLanguage : preferred),
    linkedRace,
  );
})();
