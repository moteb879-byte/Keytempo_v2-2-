// Shared, DOM-free validation and scoring. Only allow-listed fields cross the storage boundary.
const Tempo = (() => {
  const levels = ["beginner", "intermediate", "advanced", "expert"];
  const categories = [
    "daily",
    "science",
    "technology",
    "culture",
    "nature",
    "business",
    "stories",
    "education",
    "travel",
    "advanced",
  ];
  const formats = [
    "readyTexts",
    "count",
    "timed",
    "dailyWarm",
    "burst",
    "custom",
    "targeted",
    "row",
    "hand",
    "race",
  ];
  const durations = ["15", "30", "60", "180", "300", "600"];
  const sources = ["mixed", "words", "daily", "science", "nature", "reading"];
  const options = {
    theme: ["slate", "paper", "terminal"],
    format: formats.filter((f) => !["custom", "targeted", "race"].includes(f)),
    keyTone: ["classicTone", "softTone", "crispTone"],
    hitColor: ["mintInk", "skyInk", "goldInk", "lilacInk"],
    durationChoice: durations,
    countChoice: ["25", "50", "100"],
    row: ["home", "top", "bottom", "symbols"],
    hand: ["left", "right", "outer"],
    enSource: sources,
    arSource: [...sources, "similar", "shift", "bilingual"],
    marks: ["none", "partial", "full"],
    ghost: ["off", "goal", "best"],
    size: ["small", "medium", "large"],
    lang: ["ar", "en"],
  };
  const ranges = {
    bpm: [20, 240],
    target: [1, 250],
    hideAt: [0, 300],
    goalWpm: [0, 300],
    goalAccuracy: [0, 100],
  };
  const isMap = (obj) => obj !== null && typeof obj === "object" && !Array.isArray(obj);
  const between = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  function preferences(defaults, data, strict = false) {
    const result = { ...defaults };
    if (!isMap(data)) {
      if (strict) throw Error("preferences");
      return result;
    }
    for (const key of Object.keys(defaults)) {
      if (!Object.hasOwn(data, key)) continue;
      const val = data[key];
      let valid = false;
      if (Object.hasOwn(options, key)) valid = options[key].includes(val);
      else if (Object.hasOwn(ranges, key))
        valid = Number.isInteger(val) && between(val, ranges[key][0], ranges[key][1]);
      else if (key.endsWith("Passage")) valid = typeof val === "string" && /^[a-z0-9-]{1,64}$/.test(val);
      else valid = typeof val === "boolean";
      if (valid) result[key] = val;
      else if (strict) throw Error(key);
    }
    return result;
  }
  // Challenge codes are public presets. They never contain a custom prompt or typing events.
  // Language, track, level, seconds and a four-digit edition identify the exact exercise.
  function parseChallenge(input) {
    if (typeof input !== "string" || input.length > 32) return null;
    const code = input
      .trim()
      .toUpperCase()
      .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632));
    const match = /^([AE])([TNCS])([123])-(10|30|60)-(\d{4})(?:-([1-9]\d{0,2}))?$/.exec(code);
    if (!match) return null;
    const [, lang, topic, level, seconds, edition, goal] = match;
    return {
      id: code.split("-").slice(0, 3).join("-"),
      lang: lang === "A" ? "ar" : "en",
      topic,
      level: Number(level),
      seconds: Number(seconds),
      edition: Number(edition),
      goal: Number(goal || 0),
    };
  }
  const spelling = {
    ar: [
      "سار صار سيف صيف سهر شهر حبر خبر جمل حمل علم قلم بيت بنت ثوب توب ظل ضل طين تين ذيل زيد",
      "فتى فتاة حياة مياه هدية هديه مكتبة مرآة نافذة وجه انتباه نجاة منتدى يمشي يرضى يحيي يحيا رجاء بناء",
      "مسؤولية شؤون مئة مروءة مؤسسات مبادئ قراءة بيئة تهيئة إجراءات اطمئنان استئناف إملاء أصدقاء لؤلؤ ضوء عبء دفء مفاجأة",
    ],
    en: [
      "form from left felt quite quiet live life hear here now know there their mail male were where site sight",
      "advice advise affect effect accept except lose loose through though desert dessert weather whether choose chose beside besides",
      "accommodate occurrence conscientious rhythm maintenance independent pronunciation separate necessary privilege definitely parallel recommend successful tomorrow accessible",
    ],
  };
  const snippets = [
    [
      "let x = 4;",
      "const speed = 42;",
      "print(total)",
      "name = 'Nora'",
      "count += 1",
      "return value;",
      "items.push(7);",
      "is_ready = True",
    ],
    [
      "const keys = ['a', 's'];",
      "for n in range(5): print(n)",
      "if (done) { stop(); }",
      "const area = w * h;",
      "labels = text.split(' ')",
      "def add(a, b): return a + b",
      "type Score = number;",
    ],
    [
      "const ids = rows.map(r => r.id);",
      "items = [n**2 for n in nums if n % 2]",
      "const avg = (a, b) => (a + b) / 2;",
      "type Key = 'Enter' | 'Tab';",
      "const limit = opts?.time ?? 30;",
      "function clamp(x: number) { return Math.max(0, x); }",
    ],
  ];
  function* challengeWords(race, rows) {
    let seed = race.edition + 10001 * race.level;
    const next = (n) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed / 4294967296) * n);
    };
    if (race.topic === "N") {
      const pair = (n) => String(next(n)).padStart(2, "0");
      let pos = 0;
      while (true) {
        const kind = pos++ % 4;
        if (race.level === 1) yield String(10 + next(kind % 2 ? 990 : 90));
        else if (race.level === 2)
          yield [
            String(1000 + next(9000)),
            pair(24) + ":" + pair(60),
            next(100) + "." + pair(100),
            pair(100) + "-" + pair(100),
          ][kind];
        else
          yield [
            1 + next(28) + "/" + (1 + next(12)) + "/" + (2020 + next(11)),
            1 + next(9) + "," + (100 + next(900)) + "." + pair(100),
            pair(24) + ":" + pair(60) + ":" + pair(60),
            1 + next(99) + "." + pair(100) + "%",
          ][kind];
      }
    }
    const pool =
      race.topic === "C"
        ? [...snippets[race.level - 1]]
        : race.topic === "S"
          ? spelling[race.lang][race.level - 1].split(" ")
          : rows
              .filter(
                (p) =>
                  // Keep seeded challenges compatible with existing invitations.
                  !p.poetrySource && p.language === race.lang && Math.min(3, 1 + levels.indexOf(p.difficulty)) === race.level,
              )
              .map((p) => (race.level === 1 ? p.text.toLowerCase().replace(/\p{P}/gu, "") : p.text));
    if (pool.length === 0) throw Error("Empty challenge track");
    while (true) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = next(i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (const line of pool) yield* line.split(/\s+/u).filter(Boolean);
    }
  }
  // Compare like with like. The podium spans editions within the same track.
  function podium(rows, race, days, now = Date.now()) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days === 30 ? 29 : 6));
    return rows
      .filter((r) => {
        const date = Date.parse(r.date);
        const item = parseChallenge(r.challengeId);
        return (
          r.format === "race" &&
          item &&
          r.lang === race.lang &&
          item.lang === race.lang &&
          item.level === race.level &&
          item.topic === race.topic &&
          item.seconds === race.seconds &&
          r.duration === race.seconds &&
          date >= start.getTime() &&
          date <= now
        );
      })
      .sort((a, b) => b.wpm - a.wpm || b.accuracy - a.accuracy || Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 3);
  }
  function record(a) {
    if (!isMap(a)) return null;
    const lang = a.lang ?? a.language ?? "en",
      format = a.format ?? "timed";
    const rawDate = a.date ?? a.timestamp ?? a.dateTime ?? a.at ?? a.createdAt ?? a.time;
    const date = rawDate == null ? null : new Date(rawDate);
    const wpm = a.wpm ?? a.netWpm,
      accuracy = a.accuracy ?? 0,
      duration = a.duration ?? a.seconds ?? a.durationSeconds ?? 0;
    if (
      !formats.includes(format) ||
      !options.lang.includes(lang) ||
      !between(wpm, 0, 1e7) ||
      !between(accuracy, 0, 100) ||
      !between(duration, 0, 31536000) ||
      (date && !Number.isFinite(+date))
    )
      return null;
    const race = format === "race" ? parseChallenge(a.challengeId) : null;
    if (
      format === "race" &&
      (!race || race.lang !== lang || race.seconds !== duration || race.id !== a.challengeId)
    )
      return null;
    const weak = a.topWeakKey ?? a.weakKey ?? a.topWeak;
    const counts =
      a.misses ??
      (weak ? { [typeof weak === "string" ? weak : (weak.glyph ?? weak.key)]: weak.count ?? 1 } : {});
    const misses = {};
    if (!["custom", "targeted"].includes(format)) {
      if (!isMap(counts) || Object.keys(counts).length > 512) return null;
      for (const [glyph, n] of Object.entries(counts)) {
        if (
          !/^[\p{L}\p{P}\p{S}\p{N} ]\p{M}{0,5}$/u.test(glyph) ||
          !Number.isInteger(n) ||
          !between(n, 1, 1e7)
        )
          return null;
        misses[glyph] = n;
      }
    }
    const passageId =
      format === "readyTexts" &&
      typeof a.passageId === "string" &&
      /^(ar|en)-[a-z0-9-]{1,64}$/.test(a.passageId)
        ? a.passageId
        : undefined;
    const passageTitle =
      format === "readyTexts" &&
      typeof a.passageTitle === "string" &&
      /^[\p{L}\p{N}\p{M}\p{P} $&]{1,120}$/u.test(a.passageTitle)
        ? a.passageTitle
        : undefined;
    return {
      date: date?.toISOString() ?? null,
      lang,
      format,
      duration,
      wpm,
      accuracy,
      ...(a.speedMeasured === false ? { speedMeasured: false } : {}),
      clean: a.speedMeasured !== false && accuracy >= 97 && a.clean !== false,
      misses,
      passageId,
      passageTitle,
      ...(race ? { challengeId: race.id } : {}),
    };
  }
  function bests(input) {
    if (!isMap(input)) throw Error("records");
    const output = {};
    for (const [key, value] of Object.entries(input)) {
      const [lang, format, duration, ...extra] = key.split("|");
      if (
        extra.length ||
        !options.lang.includes(lang) ||
        format === "race" ||
        !formats.includes(format) ||
        (format === "timed" ? !durations.includes(duration) : duration !== "") ||
        !between(value, 0, 1e7)
      )
        throw Error("record");
      output[key] = value;
    }
    return output;
  }
  function backup(input, appearance, training) {
    if (
      input?.version !== 1 ||
      !Array.isArray(input.history) ||
      input.history.length > 100 ||
      !options.lang.includes(input.language)
    )
      throw Error("backup");
    const history = input.history.map(record);
    if (
      history.some(
        (r, i) =>
          !r ||
          !Object.hasOwn(input.history[i], "accuracy") ||
          !Object.hasOwn(input.history[i], "duration") ||
          !Object.hasOwn(input.history[i], "lang") ||
          !Object.hasOwn(input.history[i], "format"),
      )
    )
      throw Error("history");
    return {
      version: 1,
      language: input.language,
      settings: preferences(appearance, input.settings, true),
      training: preferences(training, input.training, true),
      history,
      bests: bests(input.bests),
    };
  }
  function restore(storage, entries) {
    const previous = entries.map(([key]) => [key, storage.getItem(key)]);
    let written = 0;
    try {
      for (const [key, value] of entries) {
        storage.setItem(key, JSON.stringify(value));
        written++;
      }
    } catch (error) {
      for (const [key, value] of previous.slice(0, written).reverse()) {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      }
      throw error;
    }
  }
  // Equal spans avoid a final millisecond being extrapolated to a full minute.
  // Keep one point per second for timed rounds and bound longer free practice.
  function speedSeries(events, samples, duration) {
    const count = Math.max(1, Math.min(3600, Math.floor(duration)));
    const span = duration / count;
    const bins = Array.from({ length: count }, () => ({ raw: 0, net: 0, errors: 0 }));
    const binAt = (t) => bins[Math.min(count - 1, Math.floor(t / span))];
    for (const event of events) {
      const bin = binAt(event.t);
      bin.raw++;
      if (!event.hit) bin.errors++;
    }
    let previous = 0;
    for (const sample of samples) {
      binAt(sample.t).net += sample.retained - previous;
      previous = sample.retained;
    }
    for (const bin of bins) {
      bin.raw = speed(bin.raw, span);
      bin.net = Math.max(0, speed(bin.net, span));
    }
    return bins;
  }
  const speed = (retained, seconds) => (seconds > 0 ? Math.round((retained * 12) / seconds) : 0);
  function accuracy(correct, incorrect) {
    if (!correct) return 0;
    const value = (100 * correct) / (correct + incorrect);
    // Reserve a perfect score for a run without mistakes, even on long texts.
    if (incorrect && value >= 99.5) return Math.min(99.9, Math.round(value * 10) / 10);
    return Math.round(value);
  }
  // Speed tests draw only from the original themed passages. Keep their order and text intact.
  const speedTopics = ["daily", "science", "nature", "reading"];
  function speedPool(rows) {
    return Object.fromEntries(
      speedTopics.map((topic) => [topic, rows.filter((row) => row.source === topic).map((row) => row.text)]),
    );
  }
  function validSpeedPool(pool) {
    return speedTopics.every((topic) => {
      const texts = pool?.[topic];
      return Array.isArray(texts) && texts.length && texts.every((text) => typeof text === "string" && text.trim());
    });
  }
  const searchable = new WeakMap();
  const normalizeSearch = (s) =>
    s.normalize("NFD").replace(/[\p{M}\u0640]/gu, "").toLowerCase().replace(/\s+/gu, " ").trim();
  function searchText(row) {
    const old = searchable.get(row);
    if (old && old.title === row.title && old.text === row.text) return old.value;
    const value = normalizeSearch(row.title + " " + row.text);
    searchable.set(row, { title: row.title, text: row.text, value });
    return value;
  }
  function poemCredit(row) {
    return row.language === "ar"
      ? "عن مساهمي ويكي مصدر، بتبسيط الضبط والترقيم وجمع الأسطر. CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ · " + row.poetrySource
      : (row.id === "en-poem-blake"
          ? "The Tiger (also known as The Tyger) · Spelling from eBook #1934 · "
          : "") + "Public domain in the US · Lines joined for typing · " + row.poetrySource;
  }

  function filter(rows, { query = "", category = "", level = "", length = "" }) {
    const term = normalizeSearch(query);
    return rows.filter(
      (r) =>
        (!category || (category === "poetry" ? r.poetrySource : r.category === category)) &&
        (!level || r.difficulty === level) &&
        (!length || length === (r.wordCount < 14 ? "short" : r.wordCount < 45 ? "medium" : "long")) &&
        (!term || searchText(r).includes(term)),
    );
  }
  return {
    parseChallenge,
    challengeWords,
    poemCredit,
    podium,
    levels,
    categories,
    formats,
    durations,
    preferences,
    record,
    bests,
    backup,
    restore,
    speed,
    speedSeries,
    accuracy,
    speedPool,
    validSpeedPool,
    filter,
  };
})();
if (typeof module !== "undefined") module.exports = Tempo;
