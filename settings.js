"use strict";
// These labels are needed only while the training form is open.
const settingsLabels = {
  previousPassage: ["Previous", "السابق"],
  nextPassage: ["Next", "التالي"],
  clearFilters: ["Clear filters", "مسح الفلاتر"],
  filterOptions: ["Filter passages", "تصفية النصوص"],
  passageActions: ["Browse matching passages", "تصفّح النصوص المطابقة"],
  hitColor: ["Correct letter colour", "لون الحروف الصحيحة"],
  mintInk: ["Mint", "نعناعي"],
  skyInk: ["Sky", "سماوي"],
  goldInk: ["Amber", "كهرماني"],
  lilacInk: ["Lilac", "بنفسجي"],
  keyTone: ["Key sound when enabled", "نغمة المفاتيح عند تشغيل الصوت"],
  classicTone: ["Classic", "كلاسيكية"],
  softTone: ["Soft", "هادئة"],
  crispTone: ["Crisp", "حادّة"],
  instantMotion: ["Instant cursor and scrolling", "تحريك المؤشر والنص دون مؤثرات"],
  query: ["Search titles and text", "ابحث في العناوين والنصوص"],
  category: ["Category", "التصنيف"],
  length: ["Length", "الطول"],
  short: ["Short", "قصير"],
  long: ["Long", "طويل"],
  all: ["All", "الكل"],
  matches: ["matches", "نتيجة"],
  nothing: ["No matches. Change the filters.", "لا توجد نتائج. غيّر خيارات البحث."],
  technology: ["Technology", "التقنية"],
  poetry: ["Poetry", "الشعر"],
  culture: ["History & culture", "التاريخ والثقافة"],
  business: ["Business & economics", "الأعمال والاقتصاد"],
  stories: ["Short stories", "قصص قصيرة"],
  education: ["Education & knowledge", "التعليم والمعرفة"],
  travel: ["Travel & geography", "السفر والجغرافيا"],
  advancedTyping: ["Advanced typing", "تدريب متقدم"],
  goals: ["Optional goals · 0 turns a goal off", "أهداف اختيارية · أدخل صفرا للتعطيل"],
  goalWpm: ["Speed (WPM)", "السرعة (كلمة/دقيقة)"],
  goalAccuracy: ["Accuracy (%)", "الدقة (٪)"],
  passageTitle: ["Choose a passage", "اختر نص التدريب"],
  home: ["Home row", "صف الارتكاز"],
  top: ["Top row", "الصف العلوي"],
  bottom: ["Bottom row", "الصف السفلي"],
  symbols: ["Numbers & symbols", "الأرقام والرموز"],
  left: ["Left hand", "اليد اليسرى"],
  right: ["Right hand", "اليد اليمنى"],
  outer: ["Ring & little fingers", "البنصر والخنصر"],
  source: ["Practice material", "مادة التدريب"],
  mixed: ["Mixed passages", "مقاطع متنوعة"],
  words: ["Random words", "كلمات عشوائية"],
  daily: ["Everyday life", "الحياة اليومية"],
  nature: ["Nature & environment", "الطبيعة والبيئة"],
  science: ["Science & chemistry", "العلوم والكيمياء"],
  reading: ["Reading & writing", "القراءة والكتابة"],
  bilingual: ["Arabic + English", "العربية والإنجليزية"],
  shift: ["Shift combinations", "تركيبات مفتاح التبديل"],
  similar: ["Confusable letters", "الحروف المتشابهة"],
  caps: ["Capital letters", "الأحرف الكبيرة"],
  punct: ["Punctuation", "علامات الترقيم"],
  nums: ["Numbers", "الأرقام"],
  code: ["Code snippets", "مقاطع برمجية"],
  marks: ["Arabic vowel marks", "التشكيل"],
  none: ["None", "دون تشكيل"],
  partial: ["Partial", "جزئي"],
  full: ["Full", "كامل"],
  strict: ["Require exact hamza", "مطابقة الهمزة بدقة"],
  discipline: ["Typing discipline", "ضوابط التدريب"],
  stop: ["Stop on error", "التوقف عند الخطأ"],
  lockDelete: ["Disable deletion", "تعطيل الحذف"],
  vanish: ["Hide the current word after starting it", "إخفاء الكلمة بعد بدء كتابتها"],
  ahead: ["Highlight the next word", "تمييز الكلمة التالية"],
  dict: ["Audio dictation", "إملاء صوتي"],
  aids: ["Pacing & display", "الإيقاع والعرض"],
  metro: ["Metronome", "بندول الإيقاع"],
  bpm: ["Beats per minute", "نبضة في الدقيقة"],
  ramp: ["Add 5 BPM every 20 seconds", "زيادة ٥ نبضات كل ٢٠ ثانية"],
  ghost: ["Pacer", "مؤشر الإيقاع"],
  off: ["Off", "متوقف"],
  goal: ["Target speed", "السرعة المستهدفة"],
  target: ["Target WPM", "السرعة المستهدفة (كلمة/دقيقة)"],
  zones: ["Show finger zones", "إظهار مناطق الأصابع"],
  hideAt: ["Hide keyboard above WPM (0 = always show)", "إخفاء اللوحة فوق هذه السرعة (٠ = عرض دائم)"],
  hideStats: ["Hide live scores", "إخفاء النتائج المباشرة"],
  size: ["Prompt size", "حجم نص التدريب"],
  small: ["Small", "صغير"],
  medium: ["Medium", "متوسط"],
  large: ["Large", "كبير"],
  paste: ["Paste your practice text", "الصق نص التدريب"],
  countChoice: ["Target words", "عدد الكلمات المطلوب"],
  rangeChoice: ["Keys to practise", "المفاتيح المستهدفة"],
};
// One reusable list per immutable catalog. No drafts, handlers or search terms are cached.
const passageLists = new WeakMap();
// Loaded on first use. Form edits remain local until explicit submission.
window.keytempoSettings = function (
  {
    $,
    tr: sharedText,
    language,
    digits,
    element,
    rows,
    selectedPassage,
    filters,
    prefs,
    localVoice,
    WebAudio,
    targets,
    drawer,
    customText,
    apply,
  },
  openLibrary,
  pasted,
) {
  const tr = (key) => settingsLabels[key]?.[language === "ar" ? 1 : 0] ?? sharedText(key);
  function showPassagePicker(group, draft, selection) {
    const grid = element("div", "filters");
    const filtersPanel = element("details", "filter-panel");
    const optionsLabel = element("summary");
    filtersPanel.open = !openLibrary || window.matchMedia("(min-width: 580px)").matches;
    filtersPanel.append(optionsLabel, grid);
    let list = passageLists.get(rows);
    if (!list) {
      list = { select: element("select"), options: new Map(), matches: [] };
      passageLists.set(rows, list);
    }
    const { select, options } = list;
    select.id = "passage-choice";
    select.required = true;
    const label = element("label", "field stacked", tr("passageTitle"));
    label.append(select);
    const summary = element("p", "summary");
    summary.setAttribute("role", "status");
    const preview = element("p", "passage-preview");
    preview.id = "passage-preview";
    select.setAttribute("aria-describedby", preview.id);
    const actions = element("div", "browse-passages");
    actions.setAttribute("role", "group");
    actions.setAttribute("aria-label", tr("passageActions"));
    function control(key, id, onClick) {
      const button = element("button", "", tr(key));
      button.id = id;
      button.type = "button";
      button.onclick = onClick;
      button.setAttribute("aria-controls", "passage-choice passage-preview");
      return button;
    }
    const clear = control("clearFilters", "clear-filters", () => {
      for (const field of group.querySelectorAll('[id^="filter-"]')) {
        field.value = "";
        delete selection[field.id.slice(7)];
      }
      update();
      $("filter-query").focus({ preventScroll: true });
    });
    function move(step) {
      if (matches.length < 2) return;
      select.selectedIndex = (select.selectedIndex + step + matches.length) % matches.length;
      show();
    }
    const prev = control("previousPassage", "previous-passage", () => move(-1));
    const next = control("nextPassage", "next-passage", () => move(1));
    actions.append(prev, next, clear);
    const credit = element("small", "poem-credit");
    group.append(filtersPanel, label, summary, actions, preview, credit);
    let matches = list.matches;
    function show() {
      const passage = matches[select.selectedIndex];
      if (passage) draft[language + "Passage"] = passage.id;
      const count = ["category", "level", "length"].filter((key) => selection[key]).length;
      optionsLabel.textContent = tr("filterOptions") + (count ? " (" + digits(count) + ")" : "");
      start.disabled = !passage;
      preview.textContent = passage?.text || "";
      preview.hidden = !passage;
      credit.hidden = !passage?.poetrySource;
      credit.textContent = passage?.poetrySource ? Tempo.poemCredit(passage) : "";
      prev.disabled = next.disabled = matches.length < 2;
      clear.disabled = !Object.values(selection).some(Boolean);
      select.setAttribute("aria-invalid", String(!passage));
      const wordUnit = language === "ar" && passage?.wordCount <= 10 ? "كلمات" : tr("wordUnit");
      summary.textContent = passage
        ? [
            digits(matches.length) + " " + tr("matches"),
            tr(passage.poetrySource ? "poetry" : passage.category === "advanced" ? "advancedTyping" : passage.category),
            tr(passage.difficulty),
            digits(passage.wordCount) + " " + wordUnit,
          ].join(" · ")
        : tr("nothing");
      select.setCustomValidity(passage ? "" : tr("nothing"));
    }
    function update() {
      const results = Tempo.filter(rows, selection);
      const id = selectedPassage(draft).id;
      // Retain the native select and its keyboard behavior. Rebuild only if the list changed.
      if (results.length !== matches.length || results.some((row, i) => row !== matches[i])) {
        select.replaceChildren();
        const fragment = document.createDocumentFragment();
        for (const row of results) {
          if (!options.has(row.id)) options.set(row.id, new Option(row.title, row.id));
          fragment.append(options.get(row.id));
        }
        select.replaceChildren(fragment);
        list.matches = matches = results;
      }
      // A cancelled visit may have selected a different row, even with identical filters.
      select.selectedIndex = results.length ? Math.max(0, results.findIndex((r) => r.id === id)) : -1;
      show();
    }
    for (const [key, values] of Object.entries({
      query: null,
      category: [...Tempo.categories, "poetry"],
      level: Tempo.levels,
      length: ["short", "medium", "long"],
    })) {
      const field = element("label", "stacked", tr(key));
      const control = element(values ? "select" : "input");
      control.id = "filter-" + key;
      if (values) {
        control.add(new Option(tr("all"), ""));
        for (const value of values)
          control.add(
            new Option(tr(key === "category" && value === "advanced" ? "advancedTyping" : value), value),
          );
      } else {
        control.type = "search";
        control.maxLength = 80;
        control.autocomplete = "off";
      }
      control.value = selection[key] || "";
      control.oninput = () => {
        if (control.value) selection[key] = control.value;
        else delete selection[key];
        update();
      };
      field.append(control);
      if (values) grid.append(field);
      else {
        field.classList.add("passage-query");
        group.insertBefore(field, filtersPanel);
      }
    }
    label.addEventListener("change", show, true);
    update();
  }
  const form = $("training-form");
  const start = drawer.querySelector('.training-actions button[type="submit"]');
  const heading = $("training-dialog-title");
  heading.dataset.i18n = openLibrary ? "library" : "setup";
  heading.textContent = tr(heading.dataset.i18n);
  form.classList.toggle("library-browser", openLibrary);
  const draft = { ...prefs };
  if (draft.format === "race") draft.format = "timed";
  let draftText = pasted ?? customText;
  if (pasted !== undefined) draft.format = "custom";
  if (openLibrary === true) draft.format = "readyTexts";
  const selection = { ...filters[language] };
  function render() {
    form.querySelector("#passage-choice")?.remove();
    form.replaceChildren();
    start.disabled = false;
    if (openLibrary) {
      showPassagePicker(form, draft, selection);
      return;
    }
    let group;
    function section(k) {
      group = element("fieldset");
      group.append(element("legend", "", tr(k)));
      form.append(group);
    }
    function field(k, options, label = k, limits) {
      const wrap = element("label", "field"),
        caption = element("span", "", tr(label));
      let input;
      if (options) {
        input = element("select");
        for (const v of options) input.add(new Option(tr(v) ?? digits(Number(v)), v));
        input.value = draft[k];
      } else {
        input = element("input");
        input.type = limits ? "number" : "checkbox";
        if (limits) {
          [input.min, input.max] = limits;
          input.value = draft[k];
        } else input.checked = draft[k];
      }
      input.id = "opt-" + k;
      wrap.append(caption, input);
      group.append(wrap);
      if (k === "dict" && (!localVoice() || ["custom", "targeted"].includes(draft.format))) {
        input.disabled = true;
        input.checked = false;
        draft.dict = false;
        wrap.append(element("small", "", tr("localOnly")));
      }
      if (k === "metro" && !WebAudio) input.disabled = true;
      input.onchange = () => {
        draft[k] = options
          ? input.value
          : limits
            ? Math.min(+input.max, Math.max(+input.min, Number(input.value) || +input.min))
            : input.checked;
        if (["format", "metro", "ghost", "code"].includes(k)) {
          render();
          $("opt-" + k)?.focus();
        }
      };
    }
    section("format");
    field("format", [
      "readyTexts",
      "timed",
      "count",
      "custom",
      "dailyWarm",
      "burst",
      "row",
      "hand",
      ...(targets.length ? ["targeted"] : []),
    ]);
    if (draft.format === "readyTexts") showPassagePicker(group, draft, selection);
    if (draft.format === "timed") field("durationChoice", Tempo.durations);
    if (draft.format === "count") field("countChoice", ["25", "50", "100"]);
    if (draft.format === "row") field("row", ["home", "top", "bottom", "symbols"], "rangeChoice");
    if (draft.format === "hand") field("hand", ["left", "right", "outer"], "rangeChoice");
    if (draft.format === "custom") {
      const label = element("label", "field stacked", tr("paste"));
      const box = element("textarea");
      box.maxLength = 5000;
      box.spellcheck = false;
      box.autocomplete = "off";
      box.value = draftText;
      box.required = true;
      box.dir = "auto";
      box.oninput = () => {
        draftText = box.value;
        box.setCustomValidity("");
      };
      label.append(box);
      group.append(label);
    }
    if (["timed", "burst", "count"].includes(draft.format)) {
      section("source");
      const topics = ["mixed", "words", "daily", "science", "nature", "reading"];
      if (language === "en") {
        field("code");
        if (!draft.code) {
          field("enSource", topics, "source");
          for (const k of ["caps", "punct", "nums"]) field(k);
        }
      } else {
        field("arSource", [...topics, "bilingual", "shift", "similar"], "source");
        field("marks", ["none", "partial", "full"]);
      }
    }
    section("goals");
    field("goalWpm", null, "goalWpm", [0, 300]);
    field("goalAccuracy", null, "goalAccuracy", [0, 100]);
    section("discipline");
    if (language === "ar") field("strict");
    for (const k of ["stop", "lockDelete", "vanish", "ahead", "dict"]) field(k);
    section("aids");
    field("metro");
    if (draft.metro) {
      field("bpm", null, "bpm", [20, 240]);
      field("ramp");
    }
    field("ghost", ["off", "goal", "best"]);
    if (draft.ghost !== "off") field("target", null, "target", [1, 250]);
    field("zones");
    field("hideAt", null, "hideAt", [0, 300]);
    field("hideStats");
    field("size", ["small", "medium", "large"]);
    field("hitColor", ["mintInk", "skyInk", "goldInk", "lilacInk"]);
    if (WebAudio) field("keyTone", ["classicTone", "softTone", "crispTone"]);
    field("instantMotion");
  }
  render();
  form.onsubmit = (e) => {
    e.preventDefault();
    if (draft.format === "custom" && !draftText.trim()) {
      const box = form.querySelector("textarea");
      box.setCustomValidity(tr("paste"));
      box.reportValidity();
      return;
    }
    drawer.close();
    apply(draft, selection, draftText);
  };
  form.scrollTop = 0;
  drawer.showModal();
  if (pasted !== undefined) form.querySelector("textarea").focus();
  else if (openLibrary && window.matchMedia("(pointer: fine)").matches)
    $("filter-query").focus({ preventScroll: true });
};
