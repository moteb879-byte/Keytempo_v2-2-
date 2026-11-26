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
      "would wrap write year yellow yes yet young your zero"
    ].join(" ").split(" "),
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
      "سفر رحلة لعبة كرة سباق فريق مهارة تمرين نشاط تجربة نجاح هدف نتيجة فرصة خطوة عادة"
    ].join(" ").split(" ")
  };

  // Each entry is one complete paragraph. Selection changes the passage order only.
  const arabicPassages = {
    daily: [
      "عند باب المخبز، تذكرت سلمى أن خالتها ستزورهم على العشاء. طلبت رغيفين إضافيين وحملت الكيس بكلتا يديها. كان الخبز لا يزال دافئا، فاقتطعت من أحد الأرغفة طرفا مقرمشا وأكلته في الطريق. على المائدة، مدت خالتها يدها إلى الرغيف نفسه وقالت ضاحكة إن أحدا سبقها إلى أطيب ما فيه.",
      "كيف نصل إلى الحديقة قبل غروب الشمس؟ بسط أبي خريطة الحي على الطاولة، وتتبعت أختي بإصبعها طريقا يمر بالمدرسة. كان أطول قليلا من الشارع الرئيسي، لكن أرصفته أوسع. سلكناه ونحن نتحدث، ووصلنا وفي الملعب بقعة شمس تتسع لمباراة أخيرة.",
      "اعتادت جدتي أن تعرف نضج البصل من رائحته. في المرة الأولى التي أعددت فيها الغداء معها، سألتها كم دقيقة أنتظر. أشارت إلى المقلاة وطلبت مني أن أراقب لون البصل. بقيت بجوارها حتى صارت أطرافه ذهبية، ثم أضفنا الطماطم وسجلت في دفتري اللون الذي رأيته.",
      "في صباح صاف، أخرج الجيران طاولة صغيرة إلى فناء العمارة لتبادل الأشياء التي لم يعودوا يستخدمونها. وضعت ريم عليها مصباح مكتب، وأخذت أصيصا من الفخار. بعد أيام، لمحت المصباح في بيت جارتها يضيء دفترا مفتوحا قرب النافذة. أما الأصيص فقد زرعت فيه ريم بضعة أغصان من النعناع.",
      "ضاع زر من كم قميصي قبل خروجي بدقائق. فتحت علبة الخياطة فوجدت أزرارا بألوان كثيرة، لكن أيا منها لم يشبه أزرار القميص. قلبت أمي طرفه السفلي وأرتني زرا احتياطيا مخيطا من الداخل. اخترت خيطا بلون القماش، وجلست قرب النافذة لأرى موضع الغرز.",
      "حين وصل عامل التوصيل إلى أول الزقاق، اتصل ليسأل عن البيت. لم يظهر رقم المبنى على اللوحة القديمة، فخرج راشد إلى الباب ووصف له شجرة الليمون عند المدخل. في المساء مسح اللوحة وثبتها في موضع أوضح. هذه المرة استطاع أن يقرأ الرقم من آخر الزقاق."
    ],
    science: [
      "وضع نادر كوبا من الماء البارد على مكتبه، ثم عاد إلى حل مسألة في دفتره. بعد قليل لمح قطرات على الجهة الخارجية من الزجاج. من أين جاء الماء والكوب سليم؟ جفف الزجاج وراقبه من جديد. كان بخار الماء في هواء الغرفة يتكاثف على السطح البارد، فتظهر قطرات أخرى مكان التي مسحها.",
      "على حافة النافذة، وصلت هدى خلية شمسية صغيرة بمروحة خفيفة. ما إن وقع الضوء على الخلية حتى دارت الشفرات. مررت هدى يدها أمامها فتباطأت المروحة، ثم استعادت سرعتها حين أبعدت يدها. رسمت في دفتر التجربة موضع الخلية والنافذة، حتى يستطيع زملاؤها تكرار ما فعلته في الصباح التالي.",
      "لم تعرف مجموعة الصف أي شكل تختار لجسر من الورق. مد باسل ورقة بين كتابين، فوضع زميله قطعة نقدية في وسطها فانحنت. طويا ورقة مماثلة على هيئة مروحة، ثم وضعاها بين الكتابين. حمل الجسر المطوي عدة قطع قبل أن ينحني، فاحتفظا بالنموذجين ليعرضا الفرق على بقية الصف.",
      "أرادت مريم أن تحتفظ بصوت المطر على سقف الشرفة. وضعت الهاتف قرب النافذة وسجلت دقيقة كاملة. حين استمعت إلى التسجيل، سمعت جرس دراجة بين دفعتين من المطر. رأت على شاشة الحاسوب نتوءا صغيرا في الموجة عند تلك اللحظة، وأعادت تشغيل المقطع لتسمع الجرس مرة أخرى.",
      "كان مصباح الممر يضيء كلما فتح سامي الباب في المساء. تساءل إن كان الباب نفسه يشغل المصباح. تركه مفتوحا وانتظر في مكانه حتى انطفأ الضوء، ثم خطا نحو السلم فأضاء من جديد. رفع رأسه عندئذ ورأى الحساس الصغير فوق المدخل.",
      "يصعب على لجين أن تتذكر آخر مرة سقت فيها نبتة الصف. ثبتت مع زميلتها حساسا لرطوبة التربة، وسجلتا قراءته قبل الري وبعده. في نهاية الأسبوع، رسمتا القراءات على ورق بياني. هبط الخط تدريجيا بين سقية وأخرى، وكان كل ارتفاع فيه يوافق يوما أضافتا فيه الماء."
    ],
    nature: [
      "بعد انحسار الموج، بقيت بين الصخور بركة صافية بحجم نافذة صغيرة. انحنى ياسر فوقها فرأى صدفة تتحرك على مهل. هل تحركها المياه الساكنة؟ انتظر حتى خرجت من تحتها أرجل دقيقة، فعرف أن سرطانا صغيرا يحملها معه. ابتعد قليلا عن حافة البركة، وعادت الصدفة إلى سيرها.",
      "في أول الصباح، امتد ظل شجرة السدر حتى لامس مقعد الحديقة. وضعت طفلة حصاة عند طرف الظل وذهبت لتلعب. لما عادت وقت الظهر، كانت الحصاة دافئة تحت الشمس، بينما انكمش الظل حول الجذع. تركت بجواره حصاة ثانية لتقارن بين الموضعين حين تعود عند العصر.",
      "خلف سور البيت بقعة من التراب لم يزرع فيها أحد شيئا. بعد المطر بأيام، ظهرت فيها أوراق صغيرة ظنها عادل في البداية عشبا عاديا. راقبها وهي تطول، حتى تفتح ذات صباح زهر أصفر دقيق. جلس يرسم الزهرة في دفتره، وهبطت على حافتها نحلة قبل أن ينتهي من الرسم.",
      "على الرمل الرطب، ترك طائر صغير سطرا من الآثار الدقيقة. سار حمد بمحاذاتها حتى انتهت عند بقعة ملساء. بحث عن أثر آخر خلفها فلم يجد. وبينما كان يرفع عينيه، حط طائر قرب الماء ثم طار من مكانه. عاد حمد ينظر إلى الأثر الأخير وفهم كيف انقطع السطر.",
      "حملت الريح في الليل شيئا من رمل الكثيب إلى الطريق. عند الفجر بدت على سطحه تموجات رفيعة، كأن أحدا مر بمشط طويل فوق الرمل. جثا عابر عند حافة الطريق ليتأملها. هبت نسمة خفيفة، فتدحرجت بضع حبات وتغير طرف الخط الذي كان يتبعه بعينه.",
      "على الغصن المنخفض من شجرة التوت، بنت عصفورة عشا بين ورقتين عريضتين. كان من الصعب رؤيته من الممر، لكن صوت الفراخ دل عليه. جلست نورة عند طرف الحديقة واكتفت بالمراقبة من بعيد. كلما عادت العصفورة وفي منقارها طعام، ارتفعت من العش أصوات قصيرة ثم ساد الهدوء."
    ],
    reading: [
      "وجدت في كتاب مستعمل ورقة فاصلة رسم عليها قارئ سابق قاربا صغيرا. لم أفهم اختياره حتى وصلت إلى فصل يعبر فيه البطل نهرا للمرة الأولى. عندئذ أعدت الورقة إلى مكانها وواصلت القراءة. وحين أعرت الكتاب لأخي، تركت له متعة اكتشاف القارب بنفسه.",
      "بدأت هناء قصتها بجملة تقول إن السوق كان مزدحما، ثم توقفت. ماذا سمع بطل القصة حين دخل السوق؟ شطبت الجملة وكتبت عن بائع ينادي على البرتقال، وعن طفل يشد يد أبيه كي يسمعه وسط الأصوات. قرأت السطور بصوت مسموع، وبدا لها السوق هذه المرة مكانا يمكن دخوله.",
      "في هامش الدفتر، كتب فارس اسم الشارع الذي نزل فيه من الحافلة. لم يكن ينوي أن يكتب عن الرحلة، لكنه تذكر عند قراءة الاسم رائحة الخبز من الدكان المقابل. أضاف سطرا عن الدكان، ثم سطرا عن الرجل الذي دله على الطريق. وقبل أن يغلق الدفتر كانت أمامه صفحة كاملة.",
      "كانت رنا تقرأ لأخيها الصغير قصة عن قطة تختبئ في قطار. كلما توقفت عند نهاية صفحة، حاول أن يخمن المحطة التي ستنزل فيها القطة. عند الصفحة الأخيرة طلب أن يعودا إلى البداية. كان قد لمح في الرسم الأول سلة مفتوحة، وأراد أن يعرف متى تسللت القطة منها.",
      "كتب شقيقان عن يوم واحد قضياه عند البحر. وصف الأول وشاحا أزرق أفلت من يد صاحبه وطار فوق الرمل، بينما ملأ الثاني صفحته بأسماء القوارب الراسية. عندما تبادلا الدفترين، وجد كل منهما في كلام الآخر شيئا فاته. جمعا الصفحتين في ظرف وأرسلاه إلى جدهما مع صورة للشاطئ.",
      "وضعت ليلى مسودة رسالتها جانبا حتى الصباح. حين قرأتها مرة أخرى، توقفت عند ضمير لم تعرف إلى من يعود. كتبت اسم صديقتها مكانه، ثم قرأت الفقرة من أولها. اتضح المعنى بتغيير كلمة واحدة، وبقي في أسفل الورقة مكان يكفي لإضافة الموعد الذي كادت تنساه."
    ]
  };

  const copy = {
    en: {
      history: "History", attemptHistory: "Attempts history", when: "Date and time", change: "Change",
      historyEmpty: "Your attempts will appear here after you type and finish or restart a test.",
      historyGuide: "Latest 25 attempts. Each badge compares WPM with the previous attempt of the same language, duration and finish status.",
      weakKey: "Weakest key", clearHistory: "Clear history", restarted: "Restarted at", firstRun: "First run",
      title: "Typing test", resultTitle: "Test results", ready: "Ready", running: "Typing", done: "Complete",
      readyHint: "The timer starts with your first keystroke.", runningHint: "Press Space for the next word. Backspace to correct.",
      settings: "Test settings", language: "Language", duration: "Duration", restart: "Restart",
      timeLeft: "Time remaining", speedName: "Words per minute", wpm: "WPM", accuracy: "Accuracy",
      inputLabel: "Type the displayed words", keyGuide: "Key guide", nextKey: "Next key",
      correct: "Correct characters", incorrect: "Incorrect characters", tryAgain: "Try again",
      toRestart: "to restart", guide: "Test guide", close: "Close", seconds: "seconds", shortSec: "s",
      zenMode: "Zen mode", keepClock: "Keep the timer visible in Zen mode", keySound: "Keyboard sound", colorTheme: "Color theme",
      darkSlate: "Dark Slate", retroTerminal: "Retro Terminal", lightPaper: "Light Paper", soundUnavailable: "Keyboard sound is unavailable in this browser",
      weakKeys: "Weakest Keys", cleanRun: "No missed keys this round.", few: "Fewer", many: "More misses", spaceKey: "Space",
      missGuide: "Each mistype counts against the character the prompt expected, including Space. Correcting it keeps the miss in your heatmap.",
      zenGuide: "Use the focus icon to turn Zen mode on or off. Move the pointer, tap the screen, or press Escape to reveal the controls while typing.",
      guideTyping: "Type each word and press Space to move on. Use Backspace to fix a mistake, even in the previous word.",
      guideSpeed: "Every five correct characters left in your text count as one word. Spaces count too.",
      guideAccuracy: "Accuracy is the percentage of typed characters that were correct. The counts include attempts you later erased."
    },
    ar: {
      history: "السجل", attemptHistory: "سجل المحاولات", when: "التاريخ والوقت", change: "الفرق",
      historyEmpty: "تظهر محاولاتك هنا بعد أن تبدأ الكتابة وتنهي الاختبار أو تعيد تشغيله.",
      historyGuide: "يعرض السجل آخر ٢٥ محاولة. تقارن كل شارة سرعة الكتابة بالمحاولة السابقة التي تطابقها في اللغة والمدة وحالة الإكمال.",
      weakKey: "أضعف مفتاح", clearHistory: "مسح السجل", restarted: "أعيد الاختبار عند", firstRun: "أول محاولة",
      title: "اختبار سرعة الكتابة", resultTitle: "نتائج الاختبار", ready: "جاهز", running: "جارٍ الاختبار", done: "اكتمل الاختبار",
      readyHint: "يبدأ المؤقت عند كتابة أول حرف.", runningHint: "اضغط المسافة للكلمة التالية، واستخدم الحذف للتصحيح.",
      settings: "إعدادات الاختبار", language: "اللغة", duration: "المدة", restart: "إعادة البدء",
      timeLeft: "الوقت المتبقي", speedName: "كلمة في الدقيقة", wpm: "كلمة/د", accuracy: "الدقة",
      inputLabel: "اكتب الكلمات المعروضة", keyGuide: "دليل المفاتيح", nextKey: "المفتاح التالي",
      correct: "الأحرف الصحيحة", incorrect: "الأحرف الخاطئة", tryAgain: "حاول مجددا",
      toRestart: "لإعادة البدء", guide: "دليل الاختبار", close: "إغلاق", seconds: "ثانية", shortSec: "ث",
      zenMode: "وضع التركيز", keepClock: "إظهار المؤقت في وضع التركيز", keySound: "صوت المفاتيح", colorTheme: "مظهر التطبيق",
      darkSlate: "أردوازي داكن", retroTerminal: "شاشة طرفية قديمة", lightPaper: "ورق فاتح", soundUnavailable: "هذا المتصفح لا يدعم صوت المفاتيح",
      weakKeys: "أكثر المفاتيح خطأً", cleanRun: "لم تسجّل أي أخطاء في هذه الجولة.", few: "أقل", many: "أخطاء أكثر", spaceKey: "مسافة",
      missGuide: "يُحسب الخطأ على الحرف المطلوب، بما في ذلك المسافة. تحتفظ الخريطة بالخطأ حتى بعد تصحيحه.",
      zenGuide: "استخدم زر التركيز لتشغيل الوضع أو إيقافه. حرّك المؤشر أو المس الشاشة أو اضغط مفتاح الهروب لإظهار عناصر التحكم أثناء الكتابة.",
      guideTyping: "اكتب كل كلمة ثم اضغط المسافة للانتقال إلى التالية. استخدم مفتاح الحذف لتصحيح أي خطأ، حتى في الكلمة السابقة.",
      guideSpeed: "تحسب كل خمسة أحرف صحيحة باقية في النص كلمة واحدة. تدخل المسافات الصحيحة في الحساب أيضا.",
      guideAccuracy: "الدقة هي نسبة الأحرف الصحيحة من جميع الأحرف التي كتبتها. يشمل العدد المحاولات التي صححتها لاحقا."
    }
  };

  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  function graphemes(text) {
    // Arabic presentation-form ligatures compare as the underlying letters.
    const normalized = text.replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/gu, (c) => c.normalize("NFKC")).normalize("NFC");
    if (segmenter) return Array.from(segmenter.segment(normalized), (part) => part.segment);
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
      ["Backquote", "\u0060", "ذ"], ...Array.from("1234567890", (n) => ["Digit" + n, n]),
      ["Minus", "-"], ["Equal", "="], ["Backspace", "⌫", null, 2.1]
    ],
    [
      ["Tab", "Tab", null, 1.55], ["KeyQ","Q","ض"], ["KeyW","W","ص"], ["KeyE","E","ث"], ["KeyR","R","ق"],
      ["KeyT","T","ف"], ["KeyY","Y","غ"], ["KeyU","U","ع"], ["KeyI","I","ه"], ["KeyO","O","خ"],
      ["KeyP","P","ح"], ["BracketLeft","[","ج"], ["BracketRight","]","د"], ["Backslash","\\",null,1.55]
    ],
    [
      ["CapsLock","Caps",null,1.85], ["KeyA","A","ش"], ["KeyS","S","س"], ["KeyD","D","ي"], ["KeyF","F","ب"],
      ["KeyG","G","ل"], ["KeyH","H","ا"], ["KeyJ","J","ت"], ["KeyK","K","ن"], ["KeyL","L","م"],
      ["Semicolon",";","ك"], ["Quote","'","ط"], ["Enter","Enter",null,2.3]
    ],
    [
      ["ShiftLeft","Shift",null,2.35], ["KeyZ","Z","ئ"], ["KeyX","X","ء"], ["KeyC","C","ؤ"], ["KeyV","V","ر"],
      ["KeyB","B","لا"], ["KeyN","N","ى"], ["KeyM","M","ة"], ["Comma",",","و"], ["Period",".","ز"],
      ["Slash","/","ظ"], ["ShiftRight","Shift",null,2.85]
    ],
    [
      ["ControlLeft","Ctrl",null,1.3], ["MetaLeft","◆",null,1.2], ["AltLeft","Alt",null,1.2],
      ["Space","",null,6.4], ["AltRight","Alt",null,1.2], ["MetaRight","◆",null,1.2],
      ["ContextMenu","Fn",null,1.2], ["ControlRight","Ctrl",null,1.3]
    ]
  ];

  const formatters = { en: new Intl.NumberFormat("en"), ar: new Intl.NumberFormat("ar-SA-u-nu-arab") };
  let language = "en";
  let seconds = 30;
  let state;
  let deck = [];
  let words = [];
  let lastDrawnWord = "";
  let passageStream = null;
  let paintedRecords = 0;
  let activeWord = null;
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
  const digits = (n) => formatters[language].format(n);
  const percent = (n) => digits(n) + (language === "ar" ? "٪" : "%");
  function durationText(n, clockFormat = n >= 60) {
    if (!clockFormat) return digits(n) + (language === "ar" ? " " : "") + copy[language].shortSec;
    const pair = value => digits(value).padStart(2, digits(0));
    return pair(Math.floor(n / 60)) + ":" + pair(n % 60);
  }

  // Preferences and attempt summaries use separate storage keys.
  const settings = { theme: "slate", zen: true, clock: false, sound: false };
  const storageKey = "keytempo.settings.v2";
  const WebAudio = window.AudioContext || window.webkitAudioContext;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    if (["slate", "terminal", "paper"].includes(saved.theme)) settings.theme = saved.theme;
    for (const key of ["zen", "clock", "sound"]) {
      if (typeof saved[key] === "boolean") settings[key] = saved[key];
    }
  } catch { /* The test also works when a browser restricts local storage. */ }
  if (!WebAudio) settings.sound = false;

  function displaySettings() {
    document.documentElement.dataset.theme = settings.theme;
    $("theme-select").value = settings.theme;
    $("zen-control").setAttribute("aria-pressed", String(settings.zen));
    $("keep-clock").checked = settings.clock;
    document.body.classList.toggle("zen-timer", settings.clock);
    $("sound-control").setAttribute("aria-pressed", String(settings.sound));
    $("sound-control").disabled = !WebAudio;
    $("sound-control").title = copy[language][WebAudio ? "keySound" : "soundUnavailable"];
    $("sound-symbol").setAttribute("href", settings.sound ? "#i-volume" : "#i-mute");
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
  }
  function saveSettings() {
    displaySettings();
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { /* Keep the setting for this visit. */ }
  }

  function revealControls() { document.body.classList.remove("zen-writing"); }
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
    const duration = isError ? .085 : .045;
    const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const wave = buffer.getChannelData(0);
    let lowPass = 0;
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      lowPass += (isError ? .045 : .4) * (noise - lowPass);
      const attackRelease = Math.min(1, t / .0009, (duration - t) / .005);
      if (isError) {
        const body = Math.sin(2 * Math.PI * (142 * t - 270 * t * t));
        wave[i] = attackRelease * (.74 * body * Math.exp(-53 * t) + .45 * lowPass * Math.exp(-78 * t));
      } else {
        const snap = .67 * (noise - lowPass) * Math.exp(-520 * t);
        const shell = .32 * Math.sin(2 * Math.PI * 1090 * t) * Math.exp(-162 * t);
        const release = t > .007 ? .22 * lowPass * Math.exp(-220 * (t - .007)) : 0;
        wave[i] = attackRelease * (snap + shell + release);
      }
    }
    wave[wave.length - 1] = 0;
    return buffer;
  }
  function wakeSound() {
    if (!settings.sound || !WebAudio) return;
    try {
      if (!soundBank) {
        const context = new WebAudio();
        const output = context.createGain();
        output.gain.value = .18;
        output.connect(context.destination);
        soundBank = { context, output, click: switchBuffer(context, false), thud: switchBuffer(context, true) };
      }
      if (soundBank.context.state !== "running" && !resuming) {
        resuming = soundBank.context.resume().catch(() => {}).finally(() => { resuming = null; });
      }
    } catch { /* Audio availability cannot block input or scoring. */ }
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
    source.connect(soundBank.output);
    ringing.add(source);
    source.onended = () => { source.disconnect(); ringing.delete(source); };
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

  function shuffledCycle(items) {
    let remaining = [];
    let previous;
    return () => {
      if (!remaining.length) remaining = shuffledDeck(items, previous);
      previous = remaining.pop();
      return previous;
    };
  }
  const nextTopic = shuffledCycle(Object.keys(arabicPassages));
  const openingPassage = Object.fromEntries(
    Object.entries(arabicPassages).map(([topic, entries]) => [topic, shuffledCycle(entries)])
  );

  // Only choosing a new round advances its opening deck. Prefetching later words
  // cannot consume the opening passages reserved for subsequent rounds.
  function* passageWords(topic) {
    const bank = arabicPassages[topic];
    let passage = openingPassage[topic]();
    let rest = shuffledDeck(bank.filter((entry) => entry !== passage));
    while (true) {
      const tokens = passage.split(" ");
      for (let i = 0; i < tokens.length; i++) yield { text: tokens[i], startsParagraph: i === 0 };
      if (!rest.length) rest = shuffledDeck(bank, passage);
      passage = rest.pop();
    }
  }

  function buildKeyboard() {
    keyEls.clear();
    keyForCharacter.clear();
    nextKeys = [];
    const fragment = document.createDocumentFragment();
    for (const row of keyboardRows) {
      const rowEl = document.createElement("div");
      rowEl.className = "key-row";
      for (const [code, en, ar, units = 1] of row) {
        const el = document.createElement("span");
        const label = language === "ar" && ar ? ar : en;
        el.className = "keycap";
        el.dataset.code = code;
        if (units !== 1) el.classList.add("mod");
        if (code === "Space") el.classList.add("space");
        if (code === "KeyF" || code === "KeyJ") el.classList.add("home");
        if (language === "ar" && ar) el.classList.add("letter");
        el.style.setProperty("--units", units);
        el.textContent = label;
        rowEl.append(el);
        keyEls.set(code, el);
        if (units === 1) keyForCharacter.set(label.toLowerCase(), [code]);
      }
      fragment.append(rowEl);
    }
    keyForCharacter.set(" ", ["Space"]);
    if (language === "ar") {
      // Arabic 101 shares these physical keys between letters and shifted punctuation.
      for (const [glyph, code] of [["أ","KeyH"], ["إ","KeyY"], ["آ","KeyN"], ["،","KeyK"], ["؟","Slash"], [".","Period"]]) {
        keyForCharacter.set(glyph, ["ShiftLeft", code]);
        keyEls.get(code).dataset.shiftGlyph = glyph;
      }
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
    if (!el) return;
    clearTimeout(flashTimers.get(code));
    el.classList.add("pressed");
    el.classList.toggle("bad", bad);
    flashTimers.set(code, setTimeout(() => {
      el.classList.remove("pressed", "bad");
      flashTimers.delete(code);
    }, 110));
  }

  function localize() {
    const strings = copy[language];
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = "Keytempo · " + strings.title;
    capture.lang = language;
    capture.dir = document.documentElement.dir;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = strings[el.dataset.i18n]; });
    document.querySelectorAll("[data-aria]").forEach((el) => { el.setAttribute("aria-label", strings[el.dataset.aria]); });
    document.querySelectorAll("[data-title]").forEach((el) => { el.title = strings[el.dataset.title]; });
    document.querySelectorAll("[data-lang]").forEach((el) => {
      el.setAttribute("aria-pressed", String(el.dataset.lang === language));
    });
    document.querySelectorAll("[data-seconds]").forEach((el) => {
      const value = Number(el.dataset.seconds);
      el.textContent = durationText(value);
      el.setAttribute("aria-pressed", String(value === seconds));
      el.setAttribute("aria-label", digits(value) + " " + strings.seconds);
    });
    displaySettings();
  }

  function setPhase(phase) {
    state.phase = phase;
    document.body.dataset.phase = phase;
    const strings = copy[language];
    $("status-text").textContent = strings[phase];
    if (phase === "running") focusOnText();
    else revealControls();
    $("page-heading").textContent = phase === "done" ? strings.resultTitle : strings.title;
    const resultLanguage = language === "ar" ? ["العربية", state.topicLabel].filter(Boolean).join(" · ") : "English";
    $("description").textContent = phase === "done"
      ? resultLanguage + " · " + (seconds >= 60 ? durationText(seconds) : digits(seconds) + " " + strings.seconds)
      : strings[phase === "ready" ? "readyHint" : "runningHint"];
  }

  // Keep words as continuous text. Native text ranges color each glyph without separating
  // Arabic joining forms or positioning the caret with a guessed character width.
  const nativeHighlights = !!(window.CSS?.highlights && typeof window.Highlight === "function");
  const highlights = nativeHighlights ? { correct: new Highlight(), error: new Highlight() } : null;
  if (nativeHighlights) {
    CSS.highlights.set("keytempo-correct", highlights.correct);
    CSS.highlights.set("keytempo-error", highlights.error);
  }

  function ensureWords(count) {
    if (words.length >= count) return;
    const fragment = document.createDocumentFragment();
    const wanted = Math.max(count, words.length + 48);
    while (words.length < wanted) {
      const { text, startsParagraph } = passageStream ? passageStream.next().value : { text: drawWord() };
      const glyphs = graphemes(text);
      const stops = [0];
      for (const ch of glyphs) stops.push(stops[stops.length - 1] + ch.length);
      const element = document.createElement("span");
      element.className = "word";
      const base = document.createElement("span");
      const node = document.createTextNode(text);
      base.append(node);
      const prefix = document.createElement("span");
      const suffix = document.createElement("span");
      prefix.className = suffix.className = "suffix";
      element.append(prefix, base, suffix);
      if (passageStream && words.length) {
        // A visual paragraph break takes one ordinary Space, just like any word boundary.
        fragment.append(startsParagraph ? document.createElement("br") : document.createTextNode(" "));
      }
      fragment.append(element);
      words.push({ text, glyphs, stops, element, base, node, prefix, suffix,
        runs: [{ node, end: text.length, start: 0 }], ranges: [], stamp: "", extraStops: [0] });
    }
    track.append(fragment);
  }

  function emptyRecord() { return { letters: [], straySpaces: 0, submitted: false }; }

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

  function scoreInput(glyphs, inserted) {
    const records = [emptyRecord()];
    let retained = 0;
    let lastHit = null;
    let editHadError = false;
    for (let i = 0; i < glyphs.length; i++) {
      const glyph = glyphs[i];
      const index = records.length - 1;
      ensureWords(index + 1);
      const entry = records[index];
      const target = words[index].glyphs;
      const offset = entry.letters.length;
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
        hit = target[offset] === glyph;
        entry.letters.push(glyph);
      }
      if (hit) retained++;
      if (i >= inserted.start && i < inserted.end) {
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
    state.records = records;
    state.retained = retained;
    ensureWords(records.length + 32);
    if (lastHit) soundStroke(editHadError);
    return lastHit;
  }

  function refreshWord(word, entry) {
    const letters = entry?.letters || [];
    const stray = entry?.straySpaces || 0;
    const submitted = !!entry?.submitted;
    const stamp = letters.length || stray || submitted
      ? Number(submitted) + "|" + stray + "|" + letters.join("") : "";
    if (word.stamp === stamp) return;
    word.stamp = stamp;
    word.prefix.textContent = "·".repeat(Math.min(3, stray));
    const extra = letters.slice(word.glyphs.length);
    // Bound the visible overrun so one long typo cannot push the caret off a phone screen.
    const visibleExtra = extra.length > 5 ? ["…", ...extra.slice(-4)] : extra;
    word.suffix.textContent = visibleExtra.join("");
    word.extraStops = [0];
    for (const g of visibleExtra) word.extraStops.push(word.extraStops.at(-1) + g.length);

    const spans = [];
    for (let i = 0; i < word.glyphs.length; i++) {
      let kind = null;
      if (i < letters.length) kind = letters[i] === word.glyphs[i] ? "correct" : "error";
      else if (submitted) kind = "error";
      const last = spans[spans.length - 1];
      if (last && last.kind === kind) last.end = word.stops[i + 1];
      else spans.push({ kind, start: word.stops[i], end: word.stops[i + 1] });
    }
    if (nativeHighlights) {
      for (const [kind, range] of word.ranges) highlights[kind].delete(range);
      word.ranges = [];
      for (const { kind, start, end } of spans) {
        if (!kind) continue;
        const range = new Range();
        range.setStart(word.node, start);
        range.setEnd(word.node, end);
        highlights[kind].add(range);
        word.ranges.push([kind, range]);
      }
    } else {
      // Plain inline runs keep contextual shaping in browsers without CSS Highlights.
      const fragment = document.createDocumentFragment();
      word.runs = [];
      for (const { kind, start, end } of spans) {
        const node = document.createTextNode(word.text.slice(start, end));
        if (kind) {
          const span = document.createElement("span");
          span.className = kind === "correct" ? "matched" : "mistyped";
          span.append(node);
          fragment.append(span);
        } else fragment.append(node);
        word.runs.push({ node, start, end });
      }
      word.base.replaceChildren(fragment);
    }
  }

  function cursorLocation() {
    const end = capture.selectionDirection === "backward" ? capture.selectionStart : capture.selectionEnd;
    if (end === capture.value.length || composing) {
      const index = state.records.length - 1;
      return { index, offset: state.records[index].letters.length };
    }
    let index = 0;
    let offset = 0;
    for (const g of graphemes(capture.value.slice(0, end))) {
      if (g === " ") {
        if (offset) { index++; offset = 0; }
      } else offset++;
    }
    return { index, offset };
  }

  function caretBoundary(word, index, offset) {
    const length = word.glyphs.length;
    let node;
    let position;
    if (offset <= length || !word.suffix.firstChild) {
      const stop = word.stops[Math.min(offset, length)];
      const run = word.runs.find((item) => stop <= item.end) || word.runs[word.runs.length - 1];
      node = run.node;
      position = stop - run.start;
    } else {
      const extraCount = state.records[index].letters.length - length;
      const visibleOffset = extraCount > 5
        ? Math.max(1, offset - length - (extraCount - 5))
        : offset - length;
      node = word.suffix.firstChild;
      position = word.extraStops[Math.min(visibleOffset, word.extraStops.length - 1)];
    }
    const range = document.createRange();
    range.setStart(node, position);
    range.collapse(true);
    const rect = range.getClientRects()[0];
    if (rect) return rect.left;
    const bounds = word.base.getBoundingClientRect();
    const leadingEdge = offset === 0;
    return leadingEdge === (language === "ar") ? bounds.right : bounds.left;
  }

  function paint() {
    paintId = 0;
    if (!state || state.phase === "done") return;
    const records = state.records;
    const count = Math.max(paintedRecords, records.length);
    for (let i = 0; i < count; i++) refreshWord(words[i], records[i]);
    paintedRecords = records.length;
    const { index, offset } = cursorLocation();
    const word = words[index];
    if (activeWord !== word) {
      activeWord?.element.classList.remove("current");
      word.element.classList.add("current");
      activeWord = word;
      $("spoken-prompt").textContent = words.slice(index, index + 8).map((item) => item.text).join(" ");
    }
    showNextKey(word.glyphs[offset] || " ");

    const line = word.element.getBoundingClientRect();
    const rowTop = line.top - track.getBoundingClientRect().top;
    const scroll = Math.max(0, rowTop - line.height);
    const x = caretBoundary(word, index, offset) - viewport.getBoundingClientRect().left - caret.offsetWidth / 2;
    const y = rowTop - scroll + (line.height - caret.offsetHeight) / 2;
    track.classList.toggle("instant", jumpCaret);
    caret.classList.toggle("instant", jumpCaret);
    track.style.transform = "translateY(" + -scroll + "px)";
    caret.style.transform = "translate(" + x + "px," + y + "px)";
    jumpCaret = false;
  }

  function queuePaint(instant = false) {
    jumpCaret = jumpCaret || instant;
    if (!paintId) paintId = requestAnimationFrame(paint);
  }

  function accuracy() {
    const total = state.correct + state.incorrect;
    return total ? Math.round(100 * state.correct / total) : 0;
  }
  function wpm(elapsedSeconds) {
    return elapsedSeconds > 0 ? Math.round(state.retained * 12 / elapsedSeconds) : 0;
  }

  const historyKey = "keytempo.history.v1";
  const historyDialog = $("history-dialog");
  const durations = [...document.querySelectorAll("[data-seconds]")].map(button => Number(button.dataset.seconds));
  const dates = Object.fromEntries(["en", "ar"].map(lang => [lang, new Intl.DateTimeFormat(
    lang === "ar" ? "ar-SA-u-ca-gregory" : "en", { dateStyle: "medium", timeStyle: "short" }
  )]));
  let memoryHistory = [];
  let memoryOnly = false;

  function readHistory() {
    if (memoryOnly) return memoryHistory;
    try {
      const rows = JSON.parse(localStorage.getItem(historyKey) || "[]");
      return Array.isArray(rows) ? rows.filter(row => row && typeof row.id === "string"
        && ["en", "ar"].includes(row.lang) && durations.includes(row.duration)
        && typeof row.completed === "boolean" && Number.isFinite(row.elapsed)
        && row.elapsed >= 0 && row.elapsed <= row.duration
        && Number.isFinite(row.date) && Number.isFinite(new Date(row.date).getTime())
        && Number.isSafeInteger(row.wpm) && row.wpm >= 0
        && Number.isInteger(row.accuracy) && row.accuracy >= 0 && row.accuracy <= 100
        && (row.weak === null || typeof row.weak === "string")
        && (row.delta === null || Number.isSafeInteger(row.delta))).slice(0, 25) : [];
    } catch { return memoryHistory; }
  }

  function comparison(badge, delta) {
    badge.dataset.trend = delta > 0 ? "up" : delta < 0 ? "down" : "neutral";
    if (delta === null) { badge.textContent = copy[language].firstRun; return; }
    const number = document.createElement("bdi");
    number.dir = "ltr";
    number.textContent = (delta > 0 ? "+" : delta < 0 ? "−" : "") + digits(Math.abs(delta));
    badge.replaceChildren(number, " " + copy[language].wpm);
  }

  function renderHistory() {
    const rows = readHistory();
    const strings = copy[language];
    const body = $("history-rows");
    body.replaceChildren();
    $("history-content").hidden = rows.length === 0;
    $("history-empty").hidden = rows.length !== 0;
    for (const run of rows) {
      const tr = body.insertRow();
      tr.insertCell().textContent = dates[language].format(run.date);
      tr.insertCell().textContent = run.lang === "ar" ? "العربية" : "English";
      const duration = tr.insertCell();
      duration.textContent = durationText(run.duration);
      if (!run.completed) {
        const note = document.createElement("small");
        note.className = "history-note";
        note.textContent = strings.restarted + " " + durationText(Math.floor(run.elapsed), true);
        duration.append(note);
      }
      tr.insertCell().textContent = digits(run.wpm);
      tr.insertCell().textContent = percent(run.accuracy);
      tr.insertCell().textContent = run.weak === " " ? strings.spaceKey : run.weak?.toLocaleUpperCase(run.lang) || "—";
      const badge = document.createElement("span");
      badge.className = "comparison";
      comparison(badge, run.delta);
      tr.insertCell().append(badge);
    }
    const result = rows.find(row => row.id === state?.attemptId);
    $("result-comparison").hidden = !result;
    if (result) comparison($("result-comparison"), result.delta);
  }

  function changeHistory(run) {
    const write = () => {
      const rows = readHistory();
      if (run) {
        const previous = rows.find(row => row.lang === run.lang && row.duration === run.duration && row.completed === run.completed);
        run.delta = previous ? run.wpm - previous.wpm : null;
      }
      memoryHistory = run ? [run, ...rows].slice(0, 25) : [];
      try {
        if (run) localStorage.setItem(historyKey, JSON.stringify(memoryHistory));
        else localStorage.removeItem(historyKey);
      } catch { memoryOnly = true; }
      renderHistory();
    };
    // Serialize read-modify-write operations when multiple tabs share this browser's history.
    if (navigator.locks) navigator.locks.request(historyKey, write).catch(write);
    else write();
  }

  function elapsedSeconds(now) {
    if (state.phase === "ready") return 0;
    return Math.max(0, Math.min(state.deadline, now) - state.startedAt) / 1000;
  }

  function recordAttempt(now) {
    if (state?.phase !== "running" || state.attemptId) return;
    const elapsed = elapsedSeconds(now);
    state.attemptId = globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random();
    changeHistory({
      id: state.attemptId, lang: state.lang, duration: state.duration, completed: now >= state.deadline, elapsed,
      date: Date.now() - Math.max(0, now - state.deadline), wpm: wpm(elapsed), accuracy: accuracy(),
      weak: [...state.misses].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    });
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
    const level = (count, max) => String(Math.ceil(4 * count / max));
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

  const ticks = Array.from({ length: 16 }, () => {
    const tick = document.createElement("span");
    tick.className = "tick";
    $("meter").append(tick);
    return tick;
  });

  function updateReadouts(now = performance.now()) {
    const elapsed = elapsedSeconds(now);
    const remaining = Math.max(0, seconds - elapsed);
    const stamp = durationText(Math.ceil(remaining), seconds >= 60);
    if ($("clock").textContent !== stamp) $("clock").textContent = stamp;
    const lit = Math.ceil(ticks.length * remaining / seconds);
    if (state.lit !== lit) {
      ticks.forEach((tick, i) => tick.classList.toggle("spent", i >= lit));
      state.lit = lit;
    }
    $("live-wpm").textContent = digits(elapsed >= 1 ? wpm(elapsed) : 0);
    $("live-accuracy").textContent = state.correct + state.incorrect ? percent(accuracy()) : "—";
  }

  function finish() {
    if (state.phase !== "running") return;
    clearInterval(timerId);
    const now = performance.now();
    const score = wpm(elapsedSeconds(now));
    recordAttempt(now);
    if (historyDialog.open) historyDialog.close();
    if (dialog.open) dialog.close();
    setPhase("done");
    updateReadouts(state.deadline);
    capture.disabled = true;
    $("result-wpm").textContent = digits(score);
    $("result-accuracy").textContent = percent(accuracy());
    $("result-correct").textContent = digits(state.correct);
    $("result-incorrect").textContent = digits(state.incorrect);
    showWeakKeys();
    $("announcement").textContent = copy[language].resultTitle + " · " + digits(score) + " " + copy[language].speedName + " · " + percent(accuracy()) + " " + copy[language].accuracy;
    $("practice").classList.add("exit-stage");
    transitionId = setTimeout(() => {
      $("practice").hidden = true;
      $("practice").classList.remove("exit-stage");
      $("results").hidden = false;
      $("results").classList.add("enter-stage");
      $("try-again").focus({ preventScroll: true });
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 175);
  }

  function timeIsUp() {
    if (state.phase === "running" && performance.now() >= state.deadline) finish();
    return state.phase === "done";
  }

  function startClock() {
    if (state.phase !== "ready") return;
    state.startedAt = performance.now();
    state.deadline = state.startedAt + seconds * 1000;
    setPhase("running");
    // Recompute from a monotonic deadline, including after throttling in a background tab.
    timerId = setInterval(() => { if (!timeIsUp()) updateReadouts(); }, 100);
  }

  let editHint = null;
  function consumeInput() {
    if (composing || timeIsUp()) return;
    const value = capture.value.replace(/[\r\n\t]/gu, " ");
    if (value !== capture.value) capture.value = value;
    if (value === state.raw && !editHint) return;
    if (/\S/u.test(value)) startClock();
    focusOnText();
    const glyphs = graphemes(value);
    let insertion = insertedSlice(state.glyphs, glyphs);
    // beforeinput disambiguates a replacement with the same letters and edits within a run.
    if (editHint && editHint.expected === value) {
      insertion = { start: editHint.start, end: editHint.end };
    }
    editHint = null;
    const last = scoreInput(glyphs, insertion);
    state.raw = value;
    state.glyphs = glyphs;
    if (last) {
      const codes = keyForCharacter.get(last.glyph.toLowerCase());
      if (codes) flashKey(codes[codes.length - 1], !last.hit);
    }
    clearTimeout(blinkId);
    caret.classList.add("moving");
    blinkId = setTimeout(() => caret.classList.remove("moving"), 280);
    queuePaint();
    updateReadouts();
  }

  function reset(focus = true) {
    recordAttempt(performance.now());
    clearInterval(timerId);
    clearTimeout(transitionId);
    clearTimeout(blinkId);
    cancelAnimationFrame(paintId);
    paintId = 0;
    for (const id of flashTimers.values()) clearTimeout(id);
    flashTimers.clear();
    if (dialog.open) dialog.close();
    composing = false;
    editHint = null;
    state = { phase: "ready", raw: "", glyphs: [], records: [emptyRecord()], correct: 0, incorrect: 0, misses: new Map(),
      retained: 0, startedAt: 0, deadline: 0, lit: -1, lang: language, duration: seconds, attemptId: null };
    $("result-comparison").hidden = true;
    deck = [];
    words = [];
    paintedRecords = 0;
    activeWord = null;
    highlights?.correct.clear();
    highlights?.error.clear();
    track.replaceChildren();
    track.classList.add("instant");
    track.style.transform = "translateY(0px)";
    capture.disabled = false;
    capture.value = "";
    track.lang = language;
    const sourceSelect = $("arabic-source");
    $("arabic-source-control").hidden = language !== "ar";
    const wantsPassage = language === "ar" && sourceSelect.value !== "words";
    const topic = wantsPassage ? (sourceSelect.value === "mixed" ? nextTopic() : sourceSelect.value) : null;
    passageStream = topic ? passageWords(topic) : null;
    state.topicLabel = topic ? [...sourceSelect.options].find((option) => option.value === topic).label : "";
    track.classList.toggle("passage", wantsPassage);
    $("practice").classList.remove("exit-stage");
    $("practice").hidden = false;
    $("results").hidden = true;
    $("results").classList.remove("enter-stage");
    $("announcement").textContent = "";
    caret.classList.remove("moving");
    setPhase("ready");
    localize();
    ensureWords(64);
    buildKeyboard();
    updateReadouts();
    jumpCaret = true;
    if (focus) capture.focus({ preventScroll: true });
    paint();
  }

  const finePointer = () => matchMedia("(pointer: fine)").matches;
  $("arabic-source").addEventListener("change", () => reset(finePointer()));
  // A pointer change to display settings can be followed immediately by more typing.
  // Keyboard users keep their focus on the settings control they selected.
  function refocusAfterClick(event) {
    if (event.detail && finePointer() && state.phase !== "done") capture.focus({ preventScroll: true });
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
  themeSelect.addEventListener("pointerdown", () => { selectByPointer = true; });
  themeSelect.addEventListener("keydown", () => { selectByPointer = false; });
  themeSelect.addEventListener("change", () => {
    settings.theme = themeSelect.value;
    saveSettings();
    if (selectByPointer && finePointer() && state.phase !== "done") capture.focus({ preventScroll: true });
    selectByPointer = false;
  });
  document.addEventListener("mousemove", revealControls, { passive: true });
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "pen") revealControls();
  }, { passive: true });
  document.addEventListener("pointerdown", revealControls, { capture: true, passive: true });
  document.addEventListener("focusin", (event) => { if (event.target !== capture) revealControls(); });
  window.addEventListener("blur", revealControls);
  $("languages").addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (!button) return;
    if (button.dataset.lang !== language) {
      language = button.dataset.lang;
      reset(finePointer());
    } else if (finePointer() && state.phase !== "done") capture.focus({ preventScroll: true });
  });
  $("durations").addEventListener("click", (event) => {
    const button = event.target.closest("[data-seconds]");
    if (!button) return;
    if (Number(button.dataset.seconds) !== seconds) {
      seconds = Number(button.dataset.seconds);
      reset(finePointer());
    } else if (finePointer() && state.phase !== "done") capture.focus({ preventScroll: true });
  });
  for (const id of ["restart", "try-again", "shortcut"]) {
    $(id).addEventListener("click", () => reset(true));
  }
  $("open-history").addEventListener("click", () => { renderHistory(); historyDialog.showModal(); });
  $("close-history").addEventListener("click", () => historyDialog.close());
  $("clear-history").addEventListener("click", () => { changeHistory(null); $("close-history").focus(); });
  window.addEventListener("storage", event => {
    if (event.key === historyKey || event.key === null) renderHistory();
  });
  $("help").addEventListener("click", () => dialog.showModal());
  $("close-help").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  // Printable keys sound only when their text commits. This avoids double clicks from
  // keydown + input, including mobile IME sequences. Hardware deletions sound once.
  let physicalDelete = false;
  capture.addEventListener("pointerdown", wakeSound, { passive: true });
  capture.addEventListener("keydown", (event) => {
    if (timeIsUp() || composing || event.isComposing) return;
    wakeSound();
    physicalDelete = event.key === "Backspace" || event.key === "Delete";
    if (physicalDelete || ["Shift", "CapsLock", "Tab", "Enter", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) soundStroke();
    if (physicalDelete) focusOnText();
  });
  capture.addEventListener("keyup", () => { physicalDelete = false; });
  capture.addEventListener("blur", () => { physicalDelete = false; });
  capture.addEventListener("beforeinput", (event) => {
    if (timeIsUp() || /^(insertFromPaste|insertFromDrop|insertFromYank|insertLineBreak|insertParagraph)/.test(event.inputType)) {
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
      if (typeof event.data === "string" && capture.value === state.raw && capture.selectionStart < state.raw.length) {
        const prefix = state.raw.slice(0, capture.selectionStart);
        const newPrefix = prefix + event.data;
        const before = graphemes(prefix);
        const after = graphemes(newPrefix);
        if (before.every((g, i) => g === after[i])) {
          editHint = { expected: newPrefix + state.raw.slice(capture.selectionEnd), start: before.length, end: after.length };
        }
      }
    }
  });
  capture.addEventListener("input", (event) => {
    if (!event.isComposing) consumeInput();
  });
  capture.addEventListener("compositionstart", () => {
    if (timeIsUp()) return;
    composing = true;
    editHint = null;
    focusOnText();
  });
  capture.addEventListener("compositionend", () => { composing = false; consumeInput(); });
  for (const type of ["paste", "drop"]) capture.addEventListener(type, (event) => event.preventDefault());
  capture.addEventListener("select", () => queuePaint());
  capture.addEventListener("keyup", () => queuePaint());
  capture.addEventListener("pointerup", () => {
    // The textarea overlays the prompt. A tap resumes at the end of the last typed word.
    if (!capture.value || composing) return;
    capture.setSelectionRange(capture.value.length, capture.value.length);
    queuePaint();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" || event.key === "Escape") revealControls();
    if (dialog.open || historyDialog.open || event.isComposing || composing) return;
    if (event.key === "Tab") {
      tabHeld = !event.shiftKey && !event.ctrlKey && !event.metaKey;
      return;
    }
    if (event.key === "Enter" && tabHeld) {
      event.preventDefault();
      tabHeld = false;
      reset(true);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || timeIsUp()) return;
    if (event.target === document.body && (event.key.length === 1 || event.key === "Dead")) capture.focus();
    if (document.activeElement !== capture) return;
    if (event.key === "Enter") { event.preventDefault(); return; }
    if (event.code === "Backspace" || event.key === "Shift") flashKey(event.code);
  });
  document.addEventListener("keyup", (event) => { if (event.key === "Tab") tabHeld = false; });
  window.addEventListener("blur", () => { tabHeld = false; });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !timeIsUp()) { updateReadouts(); queuePaint(true); }
  });
  if ("ResizeObserver" in window) new ResizeObserver(() => queuePaint(true)).observe(viewport);
  window.addEventListener("resize", () => queuePaint(true));
  document.fonts?.addEventListener("loadingdone", () => queuePaint(true));

  reset(finePointer());

  // Import webfonts without delaying play on a slow connection or when opened offline.
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap";
  document.head.append(fonts);
})();