// Storage and serialization only. Browser access is lazy because it can be denied.
function createHistoryStore(options) {
  "use strict";
  const { storage, locks, normalizeRecord, parseBests, notify } = options;
  const historyKey = "keytempo.history.v3";
  let historyCache = [], writeQueue = Promise.resolve();

  function readHistory() {
    if (memoryOnly) return historyCache;
    try {
      const raw = storage().getItem(historyKey);
      let rows = JSON.parse(raw);
      if (raw !== null && !Array.isArray(rows)) throw Error("Unreadable history");
      if (!Array.isArray(rows)) {
        rows = [];
        for (const k of Object.keys(storage())) {
          if (!/^keytempo.*(?:history|attempt)/i.test(k) || k === historyKey) continue;
          const prior = JSON.parse(storage().getItem(k));
          const list = Array.isArray(prior) ? prior : (prior?.attempts ?? prior?.records);
          if (Array.isArray(list)) rows.push(...list);
        }
      }
      historyCache = rows
        .map(normalizeRecord)
        .filter(Boolean)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-100);
      return historyCache;
    } catch {
      memoryOnly = true;
      return historyCache;
    }
  }
  function locked(fn) {
    const run = async () => {
      let started = false;
      try {
        const manager = locks();
        if (manager?.request)
          return await manager.request(historyKey, () => {
            started = true;
            return fn();
          });
      } catch (error) {
        if (started) throw error;
      }
      return fn();
    };
    writeQueue = writeQueue.then(run, run).catch(() => notify("storageFailed"));
    return writeQueue;
  }
  let memoryOnly = false, bestsUnavailable = false;
  function saveHistory(rows) {
    historyCache = rows;
    if (memoryOnly) {
      notify("sessionOnly");
      return;
    }
    try {
      storage().setItem(historyKey, JSON.stringify(rows));
    } catch {
      memoryOnly = true;
      notify("sessionOnly");
    }
  }
  const bestKey = "keytempo.clean-bests.v3";
  const memoryBests = Object.create(null);
  function bestId(record) {
    return [record.lang, record.format, record.format === "timed" ? record.duration : ""].join("|");
  }
  function storedBests() {
    try {
      const values = parseBests(JSON.parse(storage().getItem(bestKey) || "{}"));
      for (const [id, wpm] of Object.entries(memoryBests)) values[id] = Math.max(values[id] || 0, Number(wpm));
      return values;
    } catch {
      bestsUnavailable = true;
      return { ...memoryBests };
    }
  }
  function rememberBest(record) {
    const id = bestId(record),
      values = storedBests();
    values[id] = Math.max(values[id] || 0, record.wpm);
    if (!bestsUnavailable && !memoryOnly) {
      try {
        storage().setItem(bestKey, JSON.stringify(values));
        return;
      } catch {
        bestsUnavailable = true;
      }
    }
    // Only unsaved values belong in the session overlay. Other tabs can update persisted bests.
    memoryBests[id] = values[id];
    notify("storageFailed");
  }

  function restored(rows) {
    memoryOnly = bestsUnavailable = false;
    historyCache = rows;
    for (const key of Object.keys(memoryBests)) delete memoryBests[key];
  }
  return {
    historyKey, bestKey, readHistory, saveHistory, bestId, storedBests, rememberBest, locked, restored,
    idle: () => writeQueue,
    get memoryOnly() { return memoryOnly; },
    get bestsUnavailable() { return bestsUnavailable; },
  };
}

if (typeof module !== "undefined") module.exports = createHistoryStore;
