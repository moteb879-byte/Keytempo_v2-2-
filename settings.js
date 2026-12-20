"use strict";
// Loaded on first use. Form edits remain local until explicit submission.
window.keytempoSettings = function (
  {
    $,
    tr,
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
  function showPassagePicker(group, draft, selection) {
    const grid = element("div", "filters");
    group.append(grid);
    const select = element("select");
    select.id = "passage-choice";
    select.required = true;
    const label = element("label", "field stacked", tr("passageTitle"));
    label.append(select);
    const summary = element("p", "summary");
    summary.setAttribute("role", "status");
    const preview = element("p", "passage-preview");
    preview.id = "passage-preview";
    select.setAttribute("aria-describedby", preview.id);
    group.append(label, summary, preview);
    let matches = [];
    function show() {
      const passage = matches.find((p) => p.id === select.value);
      draft[language + "Passage"] = select.value;
      preview.textContent = passage?.text || "";
      const wordUnit = language === "ar" && passage?.wordCount <= 10 ? "كلمات" : tr("wordUnit");
      summary.textContent = passage
        ? [
            digits(matches.length) + " " + tr("matches"),
            tr(passage.category === "advanced" ? "advancedTyping" : passage.category),
            tr(passage.difficulty),
            digits(passage.wordCount) + " " + wordUnit,
          ].join(" · ")
        : tr("nothing");
      select.setCustomValidity(passage ? "" : tr("nothing"));
    }
    function update() {
      matches = Tempo.filter(rows, selection);
      const id = selectedPassage(draft).id;
      const options = matches.map((p) => new Option(p.title, p.id, false, id === p.id));
      select.replaceChildren(...options);
      show();
    }
    for (const [key, values] of Object.entries({
      query: null,
      category: Tempo.categories,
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
        selection[key] = control.value;
        update();
      };
      field.append(control);
      grid.append(field);
    }
    select.onchange = show;
    update();
  }
  const form = $("training-form");
  form.replaceChildren();
  const draft = { ...prefs };
  if (draft.format === "race") draft.format = "timed";
  let draftText = pasted ?? customText;
  if (pasted !== undefined) draft.format = "custom";
  if (openLibrary === true) draft.format = "readyTexts";
  const selection = { ...filters[language] };
  function render() {
    form.replaceChildren();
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
    if (draft.format === "timed") field("durationChoice", ["15", "30", "60", "180", "300", "600"]);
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
  drawer.showModal();
  if (pasted !== undefined) form.querySelector("textarea").focus();
};
