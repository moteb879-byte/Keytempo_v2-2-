"use strict";
// Loaded only when a trainee opens the shared board.
window.keytempoLeaders = function ({
  $,
  board,
  element,
  tr,
  digits,
  percent,
  getLanguage,
  compete,
  isCurrent,
}) {
  const rankText = (en, ar) => (getLanguage() === "ar" ? ar : en);
  const localOnly = location.protocol === "file:" || document.documentElement.hasAttribute("data-local-preview");
  const rankKey = "keytempo.rank.v1";
  let boardView = 0;
  function rankTicket(create = false) {
    try {
      let id = localStorage.getItem(rankKey);
      if (!id && create) {
        id = crypto.randomUUID();
        localStorage.setItem(rankKey, id);
      }
      return id;
    } catch {
      return null;
    }
  }
  // A very quick restart reuses the still-open server window. The clock,
  // scoring and input are reset, and a submitted window is never reused.
  let rankWindow;
  const attempts = new WeakMap();
  const submitted = new WeakSet();
  function beginRank(run) {
    const now = performance.now();
    attempts.set(run, { ticket: run.ticket, lang: getLanguage() });
    if (
      rankWindow &&
      rankWindow.ticket === run.ticket &&
      rankWindow.lang === getLanguage() &&
      now - rankWindow.time < 4000
    )
      return rankWindow.accepted;
    const accepted = rankRequest("start", run.ticket).then((ok) => ok === true).catch(() => false);
    rankWindow = {
      ticket: run.ticket,
      lang: getLanguage(),
      time: now,
      accepted,
    };
    // An offline start has no open window. A late failure must not clear a newer attempt.
    accepted.then((ok) => {
      if (!ok && rankWindow?.accepted === accepted) rankWindow = null;
    });
    return accepted;
  }

  async function rankRequest(op, ticket, counts = {}) {
    if (localOnly) throw Error("Offline");
    const requestScores = window.fetch.bind(window);
    const response = await requestScores(
      "https://ixdedhrjwacbongfeqtx.supabase.co/rest/v1/rpc/kt_rank",
      {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000),
        headers: {
          apikey: "sb_publishable_K8vTKMQhceCRkkyJ4WvzAQ_Ru_UkxG1",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ op, locale: getLanguage(), ticket, ...counts }),
      },
    );
    if (!response.ok) throw Error("Ranking unavailable");
    return response.json();
  }
  function checkedRows(rows) {
    if (!Array.isArray(rows) || rows.some((row) =>
      !row || !Number.isSafeInteger(row.rank) || row.rank < 1 ||
      !Number.isSafeInteger(row.tag) || row.tag < 0 ||
      !Number.isSafeInteger(row.wpm) || row.wpm < 0 ||
      !Number.isFinite(row.accuracy) || row.accuracy < 0 || row.accuracy > 100 ||
      (row.mine != null && typeof row.mine !== "boolean")
    )) throw Error("Invalid leaderboard response");
    return rows;
  }
  function drawLeaders(rows) {
    checkedRows(rows);
    const list = $("rank-list");
    list.replaceChildren();
    const me = rows.find((row) => row.mine);
    const visible = rows.filter((row) => row.rank <= 20).sort((a, b) => a.rank - b.rank).slice(0, 20);
    if (me && !visible.includes(me)) visible.push(me);
    const name = (row) => rankText("Trainee ", "متدرّب ") + digits(row.tag);
    $("rank-note").textContent = !visible.length
      ? rankText(
          "No scores yet. Set the first record!",
          "لا توجد نتائج بعد. سجّل أول رقم!",
        )
      : me
        ? rankText("Your best · #", "أفضل نتيجة لك · المركز ") +
          digits(me.rank) +
          " · " +
          digits(me.wpm) +
          " " +
          tr("wpm")
        : rankText("Fastest · ", "الأسرع · ") +
          name(visible[0]) +
          " · " +
          digits(visible[0].wpm) +
          " " +
          tr("wpm");
    if (!visible.length) return;
    const table = element("table", "rank-table");
    const head = table.createTHead().insertRow();
    for (const label of [
      rankText("Rank", "المركز"),
      rankText("Trainee", "المتدرّب"),
      tr("wpm"),
      rankText("Accuracy", "الدقة"),
    ])
      head.append(element("th", "", label));
    const body = table.createTBody();
    for (const row of visible) {
      const line = body.insertRow();
      if (row.mine) line.className = "is-mine";
      line.insertCell().append(element("span", "place", digits(row.rank)));
      line.insertCell().textContent =
        name(row) + (row.mine ? rankText(" · You", " · أنت") : "");
      line.insertCell().textContent = digits(row.wpm);
      line.insertCell().textContent = percent(row.accuracy);
    }
    list.append(table);
  }
  async function openLeaders(saved) {
    const view = ++boardView;
    $("rank-refresh").disabled = true;
    $("rank-title").textContent = rankText(
      "Fastest typists · English",
      "أسرع الكتّاب · العربية",
    );
    if (localOnly) {
      for (const id of ["rank-rules", "rank-go", "rank-refresh", "rank-privacy"]) $(id).hidden = true;
      $("rank-note").textContent = rankText(
        "The public leaderboard is off in this preview. You can still practice and review your history locally.",
        "الصدارة العامة معطّلة في هذه المعاينة. يمكنك التدريب ومراجعة سجلك محليًا.",
      );
      if (!board.open) board.showModal();
      return;
    }
    $("rank-rules").textContent = rankText(
      "Top 20 · Same passage for 60 seconds. Aim for at least 95% accuracy. Ties go to higher accuracy, then the earlier score.",
      "أفضل ٢٠ متدرّبًا · نص موحّد لمدة دقيقة ودقة ٩٥٪ على الأقل. عند تساوي السرعة تتقدم الدقة الأعلى ثم النتيجة الأسبق.",
    );
    $("rank-privacy").textContent = rankText(
      "Optional. Supabase receives a random browser ID, language and totals. Your best speed and accuracy appear under a number. Clearing browser data resets your ID, not the public score.",
      "المشاركة اختيارية. نرسل إلى Supabase معرّفًا عشوائيًا للمتصفح واللغة وإجماليات المحاولة. تظهر أفضل سرعة ودقة برقم مستعار. مسح بيانات المتصفح يفصلك عن النتيجة المنشورة ولا يحذفها.",
    );
    $("rank-list").replaceChildren();
    $("rank-note").textContent = rankText("Loading…", "جارٍ التحميل…");
    if (!board.open) board.showModal();
    board.scrollTop = 0;
    try {
      const rows = saved || (await rankRequest("board", rankTicket()));
      if (view === boardView) drawLeaders(rows);
    } catch {
      if (view === boardView)
        $("rank-note").textContent = rankText(
          "Could not load scores. Refresh to retry.",
          "تعذّر تحميل الترتيب. اضغط تحديث للمحاولة مجددًا.",
        );
    } finally {
      if (view === boardView) $("rank-refresh").disabled = false;
    }
  }
  $("rank-refresh").onclick = () => openLeaders();
  $("rank-close").onclick = () => board.close();
  $("rank-go").onclick = () => {
    if (localOnly) return;
    if (!rankTicket(true)) {
      $("rank-note").textContent = rankText(
        "Allow browser storage to compete.",
        "فعّل التخزين في المتصفح للمشاركة.",
      );
      return;
    }
    board.close();
    compete();
  };
  async function submitRank(run, result) {
    if (submitted.has(run)) return;
    submitted.add(run);
    const attempt = attempts.get(run);
    if (rankWindow?.accepted === run.accepted) rankWindow = null;
    const message = element(
      "p",
      "rank-status",
      rankText("Saving score…", "جارٍ تسجيل النتيجة…"),
    );
    message.setAttribute("role", "status");
    result.prepend(message);
    const { retained: kept, correct: hits, incorrect: misses } = run;
    if (
      ![kept, hits, misses, run.batch].every((n) => Number.isSafeInteger(n) && n >= 0) ||
      kept < 5 || kept > hits ||
      hits * 100 < (hits + misses) * 95 ||
      run.batch < 5 ||
      run.pasted
    ) {
      message.textContent = rankText(
        "Unranked. Type at least five characters without pasting and reach 95% accuracy.",
        "لم تدخل الترتيب. اكتب خمسة أحرف على الأقل دون لصق وبدقة ٩٥٪ أو أكثر.",
      );
      return;
    }
    try {
      if (!attempt || !attempt.ticket || run.duration !== 60 || !(await run.accepted) ||
          !isCurrent(run) || attempt.lang !== getLanguage() || attempt.ticket !== run.ticket ||
          rankTicket() !== attempt.ticket) throw Error("Expired");
      const rows = await rankRequest("finish", run.ticket, {
        kept,
        hits,
        misses,
      });
      const me = checkedRows(rows).find((row) => row.mine);
      message.textContent =
        rankText("Your rank · #", "مركزك · ") +
        digits(me.rank) +
        " · " +
        digits(me.wpm) +
        " " +
        tr("wpm") +
        " · " +
        percent(me.accuracy);
    } catch {
      message.textContent = rankText(
        "Score not confirmed. Try a new ranked round.",
        "تعذّر تأكيد تسجيل النتيجة. جرّب جولة صدارة جديدة.",
      );
    }
  }

  return { openLeaders, submitRank, beginRank, rankTicket };
};
