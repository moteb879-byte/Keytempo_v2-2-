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
  const formats = ["readyTexts", "count", "timed", "dailyWarm", "burst", "custom", "targeted", "row", "hand"];
  const durations = ["15", "30", "60", "180", "300", "600"];
  const sources = ["mixed", "words", "daily", "science", "nature", "reading"];
  const options = {
    theme: ["slate", "paper", "terminal"],
    format: formats.filter((f) => !["custom", "targeted"].includes(f)),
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
      clean: accuracy >= 97 && a.clean !== false,
      misses,
      passageId,
      passageTitle,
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
  const speed = (retained, seconds) => (seconds > 0 ? Math.round((retained * 12) / seconds) : 0);
  const accuracy = (correct, incorrect) =>
    correct + incorrect ? Math.round((100 * correct) / (correct + incorrect)) : 0;
  function filter(rows, { query = "", category = "", level = "", length = "" }) {
    const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const term = norm(query.trim());
    return rows.filter(
      (r) =>
        (!category || r.category === category) &&
        (!level || r.difficulty === level) &&
        (!length || length === (r.wordCount < 14 ? "short" : r.wordCount < 45 ? "medium" : "long")) &&
        (!term || norm(r.title + " " + r.text).includes(term)),
    );
  }
  return {
    levels,
    categories,
    formats,
    preferences,
    record,
    bests,
    backup,
    restore,
    speed,
    accuracy,
    filter,
  };
})();
if (typeof module !== "undefined") module.exports = Tempo;
