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
  const digits = (n) => formatters[language].format(n);
  const percent = (n) => digits(n) + (language === "ar" ? "٪" : "%");
  const durationText = (n) => n>=60 ? digits(Math.floor(n/60))+":"+digits(n%60).padStart(2,digits(0)) : digits(n) + (language === "ar" ? " " : "") + copy[language].shortSec;

  // Appearance preferences retain their original storage key.
  const settings = { theme: "slate", zen: true, clock: false, sound: false };
  const storageKey = "keytempo.settings.v2";
  let WebAudio;
  try { WebAudio = window.AudioContext || window.webkitAudioContext; } catch {}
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
    if ((!settings.sound && !prefs.metro) || !WebAudio) return;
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
    keyboardMap();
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

    $("description").textContent = phase === "done"
      ? tr(prefs.format)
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
    const wanted = Math.min(state.limit, Math.max(count, words.length + 48));
    while (words.length < wanted) {
      const { text, startsParagraph } = passageStream ? passageStream.next().value : { text: drawWord() };
      const glyphs = graphemes(text);
      const stops = [0];
      for (const ch of glyphs) stops.push(stops[stops.length - 1] + ch.length);
      const element = document.createElement("span");
      element.className = "word"; element.dir="auto";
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
    let editHadError = false; state.batch++; let accepted=[];
    for (let i = 0; i < glyphs.length; i++) {
      const glyph = glyphs[i];
      const index = records.length - 1;
      ensureWords(index + 1);
      if(index>=state.limit)break;
      const entry = records[index];
      const target = words[index].glyphs;
      const offset = entry.letters.length;
      if(index===state.limit-1 && offset>=target.length)break;
      const expected=target[offset]||" ";
      const fresh=i>=inserted.start&&i<inserted.end;
      const partial=partialGlyph(glyph,expected)&&i===glyphs.length-1;
      if(prefs.stop&&!equivalent(glyph,expected)&&!partial){
        if(fresh){state.incorrect++;state.misses.set(expected,(state.misses.get(expected)||0)+1);telemetry(glyph,expected,false,index,offset,performance.now());editHadError=true;}
        break;
      }
      if(glyph===" "&&index===state.limit-1&&offset>0)break;
      accepted.push(glyph);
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
        hit = equivalent(glyph,target[offset]);
        entry.letters.push(glyph);
      }
      if (hit && !state.autoSpaces.has(i)) retained++;
      if (fresh && !partial) {
        telemetry(glyph,expected,hit,index,offset,performance.now());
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
    if(accepted.length!==glyphs.length){capture.value=accepted.join("");glyphs.length=accepted.length;}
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
      if (i < letters.length) kind = equivalent(letters[i],word.glyphs[i]) ? "correct" : "error";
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
    // Overruns are annotations. The next expected key and caret both stay at Space.
    const stop = word.stops[Math.min(offset, word.glyphs.length)];
    const run = word.runs.find(item => stop <= item.end) || word.runs.at(-1);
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
    for (let i = 0; i < count; i++) refreshWord(words[i], records[i]);
    paintedRecords = records.length;
    const { index, offset } = cursorLocation();
    const word = words[index];
    if(!word)return;
    if (activeWord !== word) {
      activeWord?.element.classList.remove("current");
      word.element.classList.add("current");
      activeWord = word; if(state.phase==="running"&&prefs.dict)sayWord();
      $("spoken-prompt").textContent = prefs.dict ? tr("speak") : words.slice(index, index + 8).map((item) => item.text).join(" ");
    }
    const pending=offset>0 && partialGlyph(records[index]?.letters[offset-1]||" ",word.glyphs[offset-1]);
    const nextGlyph=pending?word.glyphs[offset-1].normalize("NFD").slice(records[index].letters[offset-1].normalize("NFD").length)[0]:word.glyphs[offset]?.[0];
    const combo=pending?"":word.glyphs.slice(offset,offset+2).join("");
    showNextKey(keyForCharacter.has(combo)?combo:nextGlyph||" ");

    const line = word.element.getBoundingClientRect();
    const rowTop = line.top - track.getBoundingClientRect().top;
    const scroll = Math.max(0, rowTop - line.height);
    const x = caretBoundary(word, index, offset) - viewport.getBoundingClientRect().left - caret.offsetWidth / 2;
    const y = rowTop - scroll + (line.height - caret.offsetHeight) / 2;
    track.classList.toggle("show-lookahead", prefs.ahead && !prefs.dict);
    track.classList.toggle("instant", jumpCaret);
    caret.classList.toggle("instant", jumpCaret);
    track.style.transform = "translateY(" + -scroll + "px)";
    caret.style.transform = "translate(" + x + "px," + y + "px)";
    paintAids(index,offset,scroll);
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
    const elapsed=elapsedAt(now),remaining=state.timed?Math.max(0,seconds-elapsed):elapsed;
    const stamp=state.restStart!==null?tr("rest")+" "+digits(Math.max(0,Math.ceil((2000-now+state.restStart)/1000))):durationText(state.timed?Math.ceil(remaining):Math.floor(elapsed));
    $("meter").hidden=!state.timed; $("clock").parentElement.setAttribute("aria-label",tr(state.timed?"timeLeft":"elapsed"));
    $("keyboard").closest("section").hidden=prefs.hideAt>0 && elapsed>=1 && wpm(elapsed)>prefs.hideAt;
    if(state.phase==="running"&&state.restStart===null)pace(now,elapsed);
    if(prefs.format==="burst"&&state.phase!=="done")$("description").textContent=tr("round")+" "+digits(state.round)+" / "+digits(5);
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
    if (dialog.open) dialog.close();
    setPhase("done");
    const ended=state.timed?state.deadline:performance.now(), duration=Math.max(.001,elapsedAt(ended));
    updateReadouts(ended); stopDictation();
    capture.disabled = true;
    $("result-wpm").textContent = digits(wpm(duration));
    $("result-accuracy").textContent = percent(accuracy());
    $("result-correct").textContent = digits(state.correct);
    $("result-incorrect").textContent = digits(state.incorrect);
    showWeakKeys(); showDiagnostics(duration); $("description").textContent=tr(prefs.format)+" · "+durationText(Math.round(duration));
    $("announcement").textContent = copy[language].resultTitle + " · " + digits(wpm(duration)) + " " + copy[language].speedName + " · " + percent(accuracy()) + " " + copy[language].accuracy;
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
    state.deadline = state.timed ? state.startedAt + seconds * 1000 : Infinity;wakeSound();
    setPhase("running");
    // Recompute from a monotonic deadline, including after throttling in a background tab.
    timerId = setInterval(() => { if (!timeIsUp()) updateReadouts(); }, 100);
  }

  let editHint = null;
  function consumeInput() {
    if (composing || timeIsUp()) return;
    if(state.restStart!==null || (state.burstBoundary && !capture.value.startsWith(state.raw.slice(0,state.burstBoundary)))){capture.value=state.raw;return;}
    if(prefs.lockDelete && !editHint && state.raw.startsWith(capture.value) && capture.value.length<state.raw.length){capture.value=state.raw;return;}
    const value = capture.value.replace(/[\r\n\t]/gu, " ");
    if (value !== capture.value) capture.value = value;
    if (value === state.raw && !editHint) return;
    if (value.length || state.raw.length) startClock();
    focusOnText();
    const glyphs = graphemes(value);
    let insertion = insertedSlice(state.glyphs, glyphs);
    // beforeinput disambiguates a replacement with the same letters and edits within a run.
    if (editHint && editHint.expected === value) {
      insertion = { start: editHint.start, end: editHint.end };
    }
    editHint = null;
    const last = scoreInput(glyphs, insertion);
    state.raw = capture.value; state.samples.push({t:elapsedAt(performance.now()),retained:state.retained});
    state.glyphs = glyphs;
    if (last) {
      const codes = keyForCharacter.get(last.glyph.toLowerCase());
      if (codes) flashKey(codes[codes.length - 1], !last.hit);
    }
    clearTimeout(blinkId);
    caret.classList.add("moving");
    blinkId = setTimeout(() => caret.classList.remove("moving"), 280);
    endSegment();queuePaint();
    if(state.phase!=="done")updateReadouts();
  }

  function reset(focus = true) {
    clearInterval(timerId); clearTimeout(burstTimer);capture.readOnly=false;stopDictation();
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
      retained:0, startedAt:null, deadline:Infinity,lit:-1, batch:0,events:[],samples:[],pairs:new Map(),restMs:0,restStart:null,round:1,peak:0,burstStart:0,burstRetained:0,nextTick:0,autoSpaces:new Set() };
    deck = [];
    words = [];
    paintedRecords = 0;
    activeWord = null;
    nextWordHighlight = null;
    highlights?.correct.clear();
    highlights?.error.clear();
    track.replaceChildren();
    track.classList.add("instant");
    track.style.transform = "translateY(0px)";
    capture.disabled = false;
    capture.value = "";
    track.lang = language;
    seconds=prefs.format==="dailyWarm"?60:Number(prefs.durationChoice);
    state.timed=["timed","dailyWarm"].includes(prefs.format);
    state.passageWords=prefs.format==="readyTexts"?selectedPassage(prefs)[2].split(" "):null;
    state.limit=state.passageWords?.length ?? (prefs.format==="count"?Number(prefs.countChoice):prefs.format==="custom"?customText.split(/\s+/u).length:prefs.format==="burst"?5:state.timed?Infinity:25);
    state.pacer=prefs.ghost==="best"?(bestOf(readHistory())||prefs.target):prefs.target;
    buildKeyboard(); passageStream=trainingWords();track.classList.add("passage");
    document.body.dataset.font=prefs.size;document.body.classList.toggle("zones",prefs.zones);document.body.classList.toggle("hide-stats",prefs.hideStats);document.body.classList.toggle("dictating",prefs.dict);
    $("listen").hidden=!prefs.dict; $("mode-name").textContent=tr(prefs.format);
    $("practice").classList.remove("exit-stage");
    $("practice").hidden = false;
    $("results").hidden = true;
    $("results").classList.remove("enter-stage");
    $("announcement").textContent = "";
    caret.classList.remove("moving");
    setPhase("ready");
    localize();
    $("next-text").hidden = !["readyTexts","dailyWarm"].includes(prefs.format);
    if (state.passageWords) $("mode-name").textContent = selectedPassage(prefs)[1];
    $("try-again").querySelector("span").textContent = tr(state.passageWords ? "nextText" : "tryAgain");
    ensureWords(state.passageWords?.length ?? 64);
    updateReadouts();
    jumpCaret = true;
    if (focus) capture.focus({ preventScroll: true });
    paint();
  }

  const finePointer = () => matchMedia("(pointer: fine)").matches;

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
  for (const id of ["restart", "try-again", "shortcut"]) {
    $(id).addEventListener("click", () => {
      if (id === "try-again" && prefs.format === "readyTexts") nextText();
      else reset(true);
    });
  }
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
    if (physicalDelete && prefs.lockDelete){event.preventDefault();return;}
    if (physicalDelete || ["Shift", "CapsLock", "Tab", "Enter", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) soundStroke();
    if (physicalDelete) focusOnText();
  });
  capture.addEventListener("keyup", () => { physicalDelete = false; });
  capture.addEventListener("blur", () => { physicalDelete = false; });
  capture.addEventListener("beforeinput", (event) => {
    if (state.restStart!==null || (prefs.lockDelete&&event.inputType.startsWith("delete")) || (state.burstBoundary && (capture.selectionStart<state.burstBoundary || (capture.selectionStart===state.burstBoundary && capture.selectionEnd===capture.selectionStart && event.inputType.endsWith("Backward")))) || timeIsUp() || /^(insertFromPaste|insertFromDrop|insertFromYank|insertLineBreak|insertParagraph)/.test(event.inputType)) {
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
    if (drawer.open || historyDialog.open || dialog.open || event.isComposing || composing) return;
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

  // Training controls share the same dictionaries as the typing surface.
  const labels = {
    nextText:["Next text","النص التالي"],
    readyTexts:["Ready-made texts","نصوص جاهزة"], passageTitle:["Choose a passage","اختر نص التدريب"],
    sessionHelp:["The chart shows speed in five-character words per minute. Consistency falls as your speed varies between seconds. Error patterns are estimates.", "يعرض المخطط السرعة بكلمات معيارية من خمسة أحرف. يقل الانتظام كلما تغيّرت سرعتك بين الثواني. أنماط الأخطاء تقديرية."],study:["Research on typing rhythm and letter pairs", "دراسة عن إيقاع الكتابة وأزواج الحروف"],studio:["Typing studio","استوديو الكتابة"], setup:["Training settings","إعدادات التدريب"], history:["History","السجل"], format:["Training mode","نمط التدريب"],
    timed:["Timed test","اختبار زمني"], count:["Word count","عدد الكلمات"], custom:["Custom text","نص خاص"], dailyWarm:["Daily warm-up · 60s","إحماء اليوم · ٦٠ ثانية"], burst:["Burst · 5 rounds","سرعة قصوى · ٥ جولات"], hand:["Hand & finger drills","تمارين اليد والأصابع"], row:["Keyboard rows","صفوف لوحة المفاتيح"], targeted:["Targeted practice","تدريب موجّه"],
    home:["Home row","صف الارتكاز"], top:["Top row","الصف العلوي"], bottom:["Bottom row","الصف السفلي"], symbols:["Numbers & symbols","الأرقام والرموز"], left:["Left hand","اليد اليسرى"], right:["Right hand","اليد اليمنى"], outer:["Ring & little fingers","البنصر والخنصر"],
    source:["Practice material","مادة التدريب"], mixed:["Mixed passages","مقاطع متنوعة"], words:["Random words","كلمات عشوائية"], daily:["Everyday life","الحياة اليومية"], nature:["Nature","الطبيعة"], science:["Science & technology","العلوم والتقنية"], reading:["Reading & writing","القراءة والكتابة"], bilingual:["Arabic + English","العربية والإنجليزية"], shift:["Shift combinations","تركيبات مفتاح التبديل"], similar:["Confusable letters","الحروف المتشابهة"],
    caps:["Capital letters","الأحرف الكبيرة"], punct:["Punctuation","علامات الترقيم"], nums:["Numbers","الأرقام"], code:["Code snippets","مقاطع برمجية"], marks:["Arabic vowel marks","التشكيل"], none:["None","دون تشكيل"], partial:["Partial","جزئي"], full:["Full","كامل"], strict:["Require exact hamza","مطابقة الهمزة بدقة"],
    discipline:["Typing discipline","ضوابط التدريب"], stop:["Stop on error","التوقف عند الخطأ"], lockDelete:["Disable deletion","تعطيل الحذف"], vanish:["Hide the current word after starting it","إخفاء الكلمة بعد بدء كتابتها"], ahead:["Highlight the next word","تمييز الكلمة التالية"], dict:["Audio dictation","إملاء صوتي"], speak:["Hear current word","استمع للكلمة الحالية"],
    aids:["Pacing & display","الإيقاع والعرض"], metro:["Metronome","بندول الإيقاع"], bpm:["Beats per minute","نبضة في الدقيقة"], ramp:["Add 5 BPM every 20 seconds","زيادة ٥ نبضات كل ٢٠ ثانية"], ghost:["Pacer","مؤشر الإيقاع"], off:["Off","متوقف"], goal:["Target speed","السرعة المستهدفة"], best:["Clean personal best","أفضل سرعة دقيقة"], target:["Target WPM","السرعة المستهدفة (كلمة/دقيقة)"], zones:["Show finger zones","إظهار مناطق الأصابع"], hideAt:["Hide keyboard above WPM (0 = always show)","إخفاء اللوحة فوق هذه السرعة (٠ = عرض دائم)"], hideStats:["Hide live scores","إخفاء النتائج المباشرة"], size:["Prompt size","حجم نص التدريب"], small:["Small","صغير"], medium:["Medium","متوسط"], large:["Large","كبير"], apply:["Start Training","ابدأ التدريب"], paste:["Paste your practice text","الصق نص التدريب"], rest:["Rest","استراحة"], round:["Round","الجولة"], peak:["Peak burst WPM","أعلى سرعة جولة"], raw:["Raw WPM","السرعة الخام"], net:["Net WPM","السرعة الصافية"], consistency:["Consistency","انتظام الإيقاع"], slow:["Slowest letter pairs","أبطأ أزواج الحروف"], weakDrill:["Practice weakest keys","تدرّب على أضعف المفاتيح"], pairDrill:["Practice slow pairs","تدرّب على الأزواج البطيئة"], errors:["Error patterns","أنماط الأخطاء"], swap:["Transposition","تبديل الترتيب"], neighbor:["Adjacent key","مفتاح مجاور"], omit:["Omission","حرف متروك"], other:["Other","أخرى"], pb:["New clean personal best","رقم شخصي جديد بدقة عالية"], trend:["Session trend · WPM and accuracy (%)","تطور الجلسات · السرعة والدقة (٪)"], heat:["Cumulative missed keys","المفاتيح الأضعف عبر الجلسات"], clear:["Clear history","مسح السجل"],clearQuestion:["Clear all saved attempts?","هل تريد مسح جميع المحاولات المحفوظة؟"], empty:["No attempts yet","لا توجد محاولات بعد"], noPairs:["No measured transitions","لا توجد انتقالات مقاسة"], ms:["ms","مللي ثانية"], elapsed:["Elapsed time","الوقت المنقضي"], chart:["Speed by second","السرعة لكل ثانية"], misses:["Errors","أخطاء"], durationChoice:["Time limit","مدة الاختبار"], countChoice:["Target words","عدد الكلمات المطلوب"], rangeChoice:["Keys to practise","المفاتيح المستهدفة"], pattern:["Practice","تدريب"], delta:["Change from previous attempt","التغير عن المحاولة السابقة"]
  };
  for (const [key,[en,ar]] of Object.entries(labels)) {copy.en[key]=en; copy.ar[key]=ar;}
  copy.en.title=labels.studio[0]; copy.ar.title=labels.studio[1];
  copy.en.runningHint="Press Space between words."; copy.ar.runningHint="اضغط المسافة بين الكلمات.";
  const tr=k=>copy[language][k];
  const passageLibrary = {
  "en": [
    [
      "market",
      "The last loaf",
      "The baker had one loaf left when I reached the counter. She wrapped it in brown paper and slipped a small roll into the bag. Outside, the street still smelled of rain."
    ],
    [
      "bus",
      "A different stop",
      "On Thursday, Lina missed her usual bus. She walked to the next stop and found a tiny bookshop tucked between a tailor and a café. The next morning, she took the same walk on purpose."
    ],
    [
      "water",
      "Where did the water go?",
      "After the storm, two puddles formed beside the school gate. By lunchtime the one in the sun had vanished, while the one under the tree still reflected the branches. We marked their edges with chalk and wrote down the time. The following week we repeated the experiment with two identical trays. This time we could compare the water levels without wondering whether one puddle had simply been deeper."
    ],
    [
      "letter",
      "A map in the margin",
      "While sorting through a drawer, Adam found a letter with a map sketched in the margin. His grandmother had drawn the route from the old station to her first apartment. He followed it on a quiet Friday. The station was now a library, and the little grocery shop sold bicycles. Yet the stone steps at the end of the street were exactly where she had marked them. Sitting there, he wrote her a letter of his own."
    ]
  ],
  "ar": [
    [
      "market",
      "خبز الصباح",
      "وصلت إلى المخبز قبل أن يفتح البائع النافذة. كان في الشارع عامل يسقي شجرة صغيرة، وطفل يعد القطط على الرصيف. حين عدت وفي يدي كيس الخبز، وجدت الطفل قد ترك للقطط صحن ماء."
    ],
    [
      "bus",
      "في الطريق إلى المكتبة",
      "نزلت نورة من الحافلة قبل محطتها المعتادة. سارت في زقاق ضيق حتى رأت مكتبة صغيرة، وفي واجهتها كتاب عن الطيور. دخلت لتسأل عن ثمنه، وخرجت ببطاقة استعارة."
    ],
    [
      "water",
      "أين ذهب الماء؟",
      "بعد المطر، لاحظت مريم أن الأرض عند باب المدرسة جفت قبل الأرض تحت الشجرة. هل كان الظل هو السبب، أم أن الماء تجمع هناك بكمية أكبر؟ في اليوم التالي وضعت صحنين متشابهين في الفناء، وصبت في كل منهما المقدار نفسه من الماء. تركت أحدهما في الشمس والآخر في الظل، ثم عادت كل ساعة لتسجل ما تغير. هذه المرة استطاعت أن تفسر الفرق مستعينة بما قاست بيديها."
    ],
    [
      "letter",
      "خريطة على طرف الرسالة",
      "بين صفحات دفتر قديم، عثر سامي على رسالة رسمت جدته في طرفها طريقا يبدأ من محطة الحافلات وينتهي عند بيت طفولتها. أخذ الرسالة وخرج يتتبع الطريق. كان متجر الأقمشة قد صار مقهى، واختفت اللافتة التي حملت اسم الحي، لكنه تعرف على الدرج الحجري من عدد درجاته. جلس هناك واتصل بجدته. وحين سألته عما يرى، وصف لها شجرة ليمون تطل من خلف السور. ضحكت وقالت إنها زرعتها يوم انتقلت الأسرة إلى البيت."
    ]
  ]
};
  function selectedPassage(settings) {
    const entries = passageLibrary[language];
    return entries.find(([id]) => id === settings[language + "Passage"]) || entries[0];
  }
  function showPassagePicker(group, draft) {
    const label = element("label", "field", tr("passageTitle"));
    const select = element("select");
    const preview = element("p", "passage-preview");
    preview.lang = language;
    preview.dir = language === "ar" ? "rtl" : "ltr";
    preview.id = "passage-preview";
    preview.setAttribute("aria-live", "polite");
    select.setAttribute("aria-describedby", preview.id);
    for (const [id, title] of passageLibrary[language]) select.add(new Option(title, id));
    const [id, , text] = selectedPassage(draft);
    select.value = id;
    preview.textContent = text;
    select.onchange = () => {
      draft[language + "Passage"] = select.value;
      preview.textContent = selectedPassage(draft)[2];
    };
    label.append(select);
    group.append(label, preview);
  }
  const defaults={enPassage:"market",arPassage:"market",format:"readyTexts",countChoice:"25",durationChoice:"30",row:"home",hand:"outer",enSource:"mixed",arSource:"mixed",caps:true,punct:true,nums:false,code:false,marks:"none",strict:true,stop:false,lockDelete:false,vanish:false,ahead:false,dict:false,metro:false,bpm:60,ramp:false,ghost:"off",target:45,zones:false,hideAt:0,hideStats:false,size:"medium"};
  const prefs={...defaults};
  try {const saved=JSON.parse(localStorage.getItem("keytempo.training.v3")); for(const k of Object.keys(defaults)) if(typeof saved?.[k]===typeof defaults[k]) prefs[k]=saved[k];} catch {}
  let allowedSpeech=false;
  try{allowedSpeech=!!(window.speechSynthesis && window.SpeechSynthesisUtterance);}catch{}
  function stopDictation(){if(allowedSpeech)try{window.speechSynthesis.cancel();}catch{}}
  for (const key of ["arSource", "enSource"]) if (prefs[key] === "words") prefs[key] = "mixed";
  if(!allowedSpeech) prefs.dict=false;
  if(!WebAudio) prefs.metro=false;
  let customText="", targets=[], burstTimer, historyCache=[], writeQueue=Promise.resolve();
  const historyKey="keytempo.history.v3";
  function element(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
  function action(key,fn){const b=element("button","studio-button",tr(key)); b.type="button";b.dataset.i18n=key;b.onclick=fn;return b;}
  const drawer=$("training-dialog"), historyDialog=$("history-dialog");
  function showSettings(){
    const form=$("training-form");form.replaceChildren();
    const draft={...prefs}; let draftText=customText;
    function render(){
      form.replaceChildren();let group;
      function section(k){group=element("fieldset");group.append(element("legend","",tr(k)));form.append(group);}
      function field(k,options,label=k,limits){
        const wrap=element("label","field"), caption=element("span","",tr(label));let input;
        if(options){input=element("select");for(const v of options)input.add(new Option(tr(v)??digits(Number(v)),v));input.value=draft[k];}
        else {input=element("input");input.type=limits?"number":"checkbox";if(limits){[input.min,input.max]=limits;input.value=draft[k];}else input.checked=draft[k];}
        input.id="opt-"+k;wrap.append(caption,input);group.append(wrap);
        if((k==="dict"&&!allowedSpeech)||(k==="metro"&&!WebAudio))input.disabled=true;
        input.onchange=()=>{draft[k]=options?input.value:limits?Math.min(+input.max,Math.max(+input.min,Number(input.value)||+input.min)):input.checked;if(["format","metro","ghost","code"].includes(k)) {render();$("opt-"+k)?.focus();}};
      }
      section("format");field("format",["readyTexts","timed","count","custom","dailyWarm","burst","row","hand",...(targets.length?["targeted"]:[])]);
      if(draft.format==="readyTexts") showPassagePicker(group, draft);
      if(draft.format==="timed")field("durationChoice",["15","30","60","180","300","600"]);
      if(draft.format==="count")field("countChoice",["25","50","100"]);
      if(draft.format==="row")field("row",["home","top","bottom","symbols"],"rangeChoice");
      if(draft.format==="hand")field("hand",["left","right","outer"],"rangeChoice");
      if(draft.format==="custom"){const label=element("label","field stacked",tr("paste"));const box=element("textarea");box.value=draftText;box.required=true;box.dir="auto";box.oninput=()=>{draftText=box.value;box.setCustomValidity("")};label.append(box);group.append(label);}
      if(["timed","burst","count"].includes(draft.format)){
        section("source");const topics=["mixed","daily","science","nature","reading"];
        if(language==="en"){field("code");if(!draft.code){field("enSource",topics,"source");for(const k of ["caps","punct","nums"])field(k);}}
        else {field("arSource",[...topics,"bilingual","shift","similar"],"source");field("marks",["none","partial","full"]);}
      }
      section("discipline");if(language==="ar")field("strict");for(const k of ["stop","lockDelete","vanish","ahead","dict"])field(k);
      section("aids");field("metro");if(draft.metro){field("bpm",null,"bpm",[20,240]);field("ramp");}field("ghost",["off","goal","best"]);if(draft.ghost!=="off")field("target",null,"target",[1,250]);field("zones");field("hideAt",null,"hideAt",[0,300]);field("hideStats");field("size",["small","medium","large"]);
      
    }
    render();form.onsubmit=e=>{e.preventDefault();if(draft.format==="custom"&&!draftText.trim()){const box=form.querySelector("textarea");box.setCustomValidity(tr("paste"));box.reportValidity();return;}Object.assign(prefs,draft);customText=draftText.trim();persistTraining();drawer.close();reset(true);if(prefs.dict)sayWord();};drawer.showModal();
  }
  function persistTraining(){try{localStorage.setItem("keytempo.training.v3",JSON.stringify({...prefs,format:["custom","targeted"].includes(prefs.format)?"timed":prefs.format}));}catch{}}
  const englishPassages={
    daily:["Before the market opened, Nora set a crate of oranges beside the door. The first customer chose a single orange and carried it home in his coat.","The bus came early. We crossed the square with warm bread tucked into a paper bag."],
    science:["A sensor measured the temperature of the soil. After rain, the readings changed slowly through the afternoon.","The team wrote a small program to compare samples. Each result led to a new question."],
    nature:["Along the shore, small birds followed the retreating tide. Each wave left a silver line on the sand.","A sudden breeze lifted the leaves. Under the tree, a patch of sunlight moved across the grass."],
    reading:["Maya read the final page twice. A detail in the opening chapter suddenly made sense.","On the train, Sam filled a notebook with sketches. Later he turned the smallest drawing into a story."]};
  const vocalized={
    daily:"فَتَحَ سَامِي بَابَ الْبَيْتِ وَخَرَجَ إِلَى السُّوقِ. حَمَلَ سَلَّةً صَغِيرَةً وَاشْتَرَى خُبْزًا طَازَجًا.",
    science:"وَضَعَ الْبَاحِثُ عَيِّنَةً صَغِيرَةً فِي الْمَاءِ. سَجَّلَ دَرَجَةَ الْحَرَارَةِ ثُمَّ قَارَنَ النَّتَائِجَ.",
    nature:"طَارَ عُصْفُورٌ فَوْقَ الشَّجَرَةِ. هَبَّ نَسِيمٌ خَفِيفٌ فَتَحَرَّكَتِ الْأَوْرَاقُ.",
    reading:"قَرَأَتْ لَيْلَى قِصَّةً قَصِيرَةً ثُمَّ كَتَبَتْ فِكْرَةً فِي دَفْتَرِهَا."};
  const arabicSpecial={bilingual:"راجع الفريق ملف JSON قبل إطلاق API الإصدار 2 ثم قارن زمن الاستجابة في Python مع 15 نتيجة سابقة.",shift:"أَكَّدَ إِنَّ آثَارًا لِأَنَّ لَأَقْرَأَ لِإِتْمَامِ أَمْرًا إِذًا آلَاءُ",similar:"ذيل دليل بذرة بدر ضوء صوت ضيف صيف طين ظن طاهر ظاهر هدية وجه فتى فتي هدى يدي"};
  const codeSamples=["const total = prices.reduce((a, b) => a + b, 0);","for item in items: print(item.name)","<button type=\"button\">Run</button>","if (ready) { start(); }","def square(x): return x ** 2"];
  const pick=(items,r=Math.random)=>items[Math.floor(r()*items.length)];
  function dailyRandom(){const d=new Date();let seed=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
  const physical=new Map();
  function keyboardMap(){
    
    const rows=keyboardRows.slice(0,4).map(row=>row.filter(([code])=>!["Tab","CapsLock","Backspace","Enter","ShiftLeft","ShiftRight"].includes(code)));
    const shiftedEN=["~!@#$%^&*()_+","QWERTYUIOP{}|",'ASDFGHJKL:"',"ZXCVBNM<>?"];
    const shiftedAR=[["ّ",..."!@#$%^&*)(_+"],["َ","ً","ُ","ٌ","لإ","إ","‘","÷","×","؛","<",">","|"],["ِ","ٍ","]","[","لأ","أ","ـ","،","/","‌:","\""],["~","ْ","}","{","لآ","آ","’",",",".","؟"]];
    const zones=[[0,0,1,2,3,3,4,4,5,6,7,7,7],[0,1,2,3,3,4,4,5,6,7,7,7,7],[0,1,2,3,3,4,4,5,6,7,7],[0,1,2,3,3,4,4,5,6,7]];
    physical.clear(); rows.forEach((row,y)=>row.forEach(([code,en,ar],x)=>{const zone=zones[y][x],base=language==="ar"&&ar?ar:en.toLowerCase(),shift=language==="ar"?shiftedAR[y][x]?.replace(/\u200c/g,""):shiftedEN[y][x];
      const key={code,base,zone,x:x+[0,.5,.75,1.25][y],y};physical.set(base,key);keyForCharacter.set(base,[code]);keyEls.get(code).style.setProperty("--zone",String(zone*38+8));
      if(shift){physical.set(shift,key);keyForCharacter.set(shift,[zone<4?"ShiftRight":"ShiftLeft",code]);}
    }));
  }
  function isolatedWord(){
    let pool=[...new Set(physical.values())].filter(k=>prefs.format==="hand"?(prefs.hand==="outer"?[0,1,6,7].includes(k.zone):prefs.hand==="left"?k.zone<4:k.zone>=4):k.y===({symbols:0,top:1,home:2,bottom:3})[prefs.row]);
    if(prefs.row==="symbols"&&prefs.format==="row")pool=pool.filter(k=>k.code!=="Backquote"||language==="en");
    const choices=pool.map(k=>k.base);if(prefs.row==="symbols"&&prefs.format==="row")for(const [glyph,k] of physical)if(pool.includes(k)&&/[^\p{L}\p{M}]/u.test(glyph))choices.push(glyph);
    const allowed=new Set(choices.filter(g=>g.length===1));const real=wordBanks[language].filter(w=>graphemes(w).every(g=>allowed.has(g)));
    return real.length&&Math.random()<.65?pick(real):Array.from({length:3+Math.floor(Math.random()*3)},()=>pick(choices)).join("");
  }
  const dailyStories = {
  "ar": [
    "فتح سامي باب البيت. كان المطر قد توقف، وعلى الدرج جلس عصفور صغير. وضع سامي وعاء ماء قرب الشجرة وابتعد عن النافذة. بعد قليل نزل العصفور وشرب، ثم طار إلى السور حيث كانت تنتظره ثلاثة عصافير.",
    "خرجت هند مع أبيها إلى السوق. اشترى الأب خبزا، واختارت هند حبات رمان ناضجة. في طريق العودة سألت كيف يعرف البائع أن الثمرة حلوة قبل أن يفتحها. حين وصلا إلى البيت، شقا رمانتين وقارنا لون الحبوب وطعمها.",
    "رسم عمر خريطة لحيه. بدأ ببيته والمدرسة، ثم أضاف الدكان والشجرة التي يستريح تحتها كل مساء. عندما عرض الخريطة على أخته لاحظت أن الطريق إلى المكتبة ينقطع عند الجسر. عادا إلى المكان معا، وقاسا المسافة بخطواتهما حتى اكتمل الرسم.",
    "وضعت سلمى بذرة في أصيص صغير. كل صباح كانت تلمس التراب وتسقيه إذا جف. بعد أسبوع ظهر طرف أخضر بجانب الحافة. أدارت سلمى الأصيص قليلا كل يوم، ثم صورت النبتة لتعرف كيف تميل أوراقها نحو الضوء."
  ],
  "en": [
    "A bird sat on the gate. Sam put a bowl of water under the tree and stepped back. For a moment the bird stayed still. Then it flew down, drank, and shook the drops from its feathers. By noon two more birds had found the bowl.",
    "Maya took the bus to the market. She bought bread and a bag of ripe plums. On her way home, one plum rolled under a seat. A girl caught it with her shoe, and the two laughed as the bus turned the corner.",
    "Omar drew a map of his street. He marked his house, the school, and the shop beside the bridge. When his sister tried to follow the map, she found a missing turn. They walked the route together and added the narrow lane that led to the library.",
    "Lina planted a seed in a small pot. Each morning she touched the soil and added water if it felt dry. A week later, a green shoot appeared near the rim. She took a picture every day to see how the leaves slowly turned toward the window."
  ]
};

  // Titles are paired with the existing themed paragraphs so every passage is selectable.
  const themeTitles = {
    ar: {
      daily: ["زيارة على العشاء","الطريق إلى الحديقة","رائحة البصل","طاولة الجيران","زر القميص","بيت في آخر الزقاق"],
      science: ["قطرات على الكوب","مروحة عند النافذة","جسر من الورق","تسجيل المطر","مصباح الممر","متى نسقي النبتة؟"],
      nature: ["بركة بين الصخور","ظل السدرة","أوراق بعد المطر","آثار على الرمل","تموجات الكثيب","عش بين ورقتين"],
      reading: ["القارب الصغير","أصوات السوق","اسم في الهامش","قطة في القطار","يوم واحد وحكايتان","رسالة الصباح"]
    },
    en: {
      daily:["The orange crate","Bread for the journey"], science:["Soil after rain","Comparing samples"],
      nature:["Birds at low tide","A patch of sunlight"], reading:["The final page","A sketch on the train"]
    }
  };
  const storyTitles = {ar:["العصفور والوعاء","حبات الرمان","طريق على الخريطة","أصيص سلمى"],en:["Water for the birds","A rolling plum","The missing turn","A seed by the window"]};
  passageLibrary.ar.push(...[
  [
    "sound",
    "صوت الباب",
    "توقف تسجيل الحوار في منتصف الجملة حين صر باب الغرفة. هم راشد أن يحذف المقطع، لكن أخته طلبت أن تسمعه مرة أخرى. في النسخة الأخيرة من القصة الإذاعية، صار ذلك الصرير صوت باب السفينة وهي تستعد للإبحار."
  ],
  [
    "stars",
    "ليلة فوق السطح",
    "أطفأنا مصباح السطح وفرشنا الحصير. لم أر في البداية إلا نجمة واحدة فوق خزان الماء. وبينما كان أخي يوزع أكواب الشاي، أخذت نقاط أخرى تظهر في العتمة. تركنا خريطة السماء مطوية قليلا واستمتعنا بالمنظر."
  ],
  [
    "race",
    "اللفة الأخيرة",
    "في اللفة الأخيرة سمع زياد تصفيقا خلفه. ظن أن أحدا سبقه، فالتفت فرأى زملاءه يشجعون آخر متسابق عند المنعطف. بعد أن عبر خط النهاية، عاد ووقف معهم حتى وصل زميلهم."
  ],
  [
    "ink",
    "حبر أزرق",
    "وضعت حصة نقطة من الحبر في أسفل شريط ورقي وغمست طرفه في الماء. صعد الماء ببطء وترك فوق النقطة خطين مختلفين في اللون. ألصقت الشريط في دفترها وكتبت تحته اسم القلم لتقارنه بغيره في التجربة القادمة."
  ],
  [
    "pottery",
    "أثر الإصبع",
    "مال طرف الوعاء الطيني حين رفعته ريم عن الطاولة. حاولت تسويته، ثم لاحظت أن الانحناء يصلح مكانا تستقر فيه الملعقة. في صباح اليوم التالي رسمت الوعاء في دفترها، ووضعت سهما عند الانحناء حتى تتذكر كيف صنعته."
  ],
  [
    "train",
    "من نافذة القطار",
    "اخترنا مقعدين قرب النافذة لنرى البحر. طوال الطريق كانت البيوت تحجبه، حتى انفتح بين مبنيين فراغ أزرق. رفعت أمي الكاميرا، لكن القطار كان قد تجاوز المكان. في رحلة العودة أغلقنا الكاميرا وانتظرنا الفراغ نفسه."
  ],
  [
    "stage",
    "خلف الستار",
    "من خلف الستار كان عادل يسمع وقع الأحذية على الخشب. مهمته أن يدق الجرس عندما يصل ساعي البريد إلى الباب. في ليلة العرض نسي الممثل أن يطرق، فانتظر عادل حتى رفع يده أخيرا. جاءت الرنة في موعدها وضحك الجمهور."
  ],
  [
    "camera",
    "صورة البركة",
    "حاول منصور تصوير المئذنة لكن حافلة توقفت أمامه. وبينما يخفض هاتفه لمح صورتها في بركة عند الرصيف. انحنى قليلا حتى خرج طرف حذائه من الصورة، والتقط المشهد قبل أن تحرك الريح سطح الماء."
  ],
  [
    "date",
    "موعد القهوة",
    "وضعت الجدة ثلاث تمرات في كل صحن. بقيت تمرة واحدة، ففتحتها وقسمتها بين حفيديها. بعد القهوة أخذا النواة إلى الفناء ودفناها قرب الحائط. وضع كل منهما حصاة فوق المكان حتى يعرفاه حين يعودان."
  ],
  [
    "paint",
    "ظل الليمونة",
    "رسمت مها ليمونة على ورق أبيض. بدا اللون صحيحا، لكن الثمرة ظهرت كأنها معلقة في الهواء. حركت المصباح إلى الجانب فرأت ظلا رفيعا أسفلها. أضافت إلى الرسم خطا رماديا خفيفا، ثم أبعدت الورقة لتتأمل الفرق."
  ],
  [
    "code",
    "الدقيقة العاشرة",
    "كتب فارس برنامجا صغيرا يحسب مدة القراءة. عمل المؤقت جيدا حتى بلغت الشاشة الدقيقة العاشرة، فاختفى الرقم الأخير خلف حافة المربع. وسع فارس المربع وجربه هذه المرة بتسع وتسعين دقيقة قبل أن يرسل البرنامج إلى صديقه."
  ],
  [
    "museum",
    "بطاقة في المتحف",
    "توقفت سارة أمام مفتاح حديدي صغير في المتحف. قالت البطاقة إنه مفتاح مدرسة، من غير أن تذكر اسم صاحبته. في طريق العودة راحت تتخيل المعلمة التي كانت تصل أولا كل صباح، وتسمع صدى خطواتها في الممر الخالي قبل دخول التلميذات."
  ]
]);
  passageLibrary.en.push(...[
  [
    "sound",
    "The door in the recording",
    "A squeak interrupted the interview. Before Tom could delete the take, his sister asked to hear it again. They cut out the squeak and saved it. In their next radio play, that bedroom door became the hatch of a ship."
  ],
  [
    "stars",
    "A night on the roof",
    "We switched off the roof light and spread out a blanket. At first I could see only one bright star above the water tank. By the time my brother had poured the tea, a whole patch of sky was dotted with stars."
  ],
  [
    "race",
    "The last bend",
    "As Jo crossed the finish line, a cheer rose behind her. She turned to see her teammates clapping for the last runner on the bend. Jo took a cup of water and joined them by the track."
  ],
  [
    "ink",
    "A blue mark",
    "Nora drew a dot near the bottom of a paper strip and dipped its tip in water. As the water rose past the dot, two bands of color appeared. She taped the dry strip into her notebook and wrote the pen's name beneath it."
  ],
  [
    "pottery",
    "A place for the spoon",
    "The rim of the clay bowl bent as Rosa lifted it from the table. She started to smooth it out, then tried resting a spoon in the curve. The spoon stayed put. In her sketchbook she drew a small arrow beside the bend."
  ],
  [
    "train",
    "Between two houses",
    "We chose seats by the train window to watch the sea. Houses blocked the view until a blue gap opened between two roofs. By the time Mum raised her camera, it was gone. On our way home we put the camera away and watched for the gap."
  ],
  [
    "stage",
    "Behind the curtain",
    "From behind the curtain, Ellis could hear shoes crossing the stage. His job was to ring the bell when the visitor reached the door. Tonight the actor paused to fix his hat. Ellis waited for the raised hand before sounding the bell."
  ],
  [
    "camera",
    "The upside-down tower",
    "A bus pulled up just as I lifted my camera to photograph the tower. Lowering it, I spotted the tower again in a puddle at my feet. I moved one shoe out of the frame and took the picture before the wind stirred the water."
  ],
  [
    "date",
    "After coffee",
    "Grandma set three dates on each plate. One date was left, so she split it between the children. After coffee they carried the stone outside, buried it by the wall, and marked the spot with two white pebbles."
  ],
  [
    "paint",
    "Under the lemon",
    "The lemon in Ada's drawing seemed to float above the table. She moved the lamp to one side and noticed a thin shadow under the fruit. With the edge of her pencil she added a soft gray line, then stepped back to look again."
  ],
  [
    "code",
    "The tenth minute",
    "Ben made a timer for his reading breaks. It worked until the tenth minute, when the extra digit slipped behind the edge of its box. He widened the box and tried ninety-nine minutes before sharing the timer with his friend."
  ],
  [
    "museum",
    "The school key",
    "One small iron key in the museum caught Lina's eye. Its label named the school it opened, but said nothing about the person who carried it. On the walk home she imagined a teacher arriving early, her steps echoing down an empty hall."
  ]
]);

  for (const [lang, topics] of Object.entries({ar: arabicPassages, en: englishPassages})) {
    for (const [topic, texts] of Object.entries(topics)) {
      texts.forEach((text, i) => passageLibrary[lang].push([topic+"-"+i, themeTitles[lang][topic][i], text]));
    }
    dailyStories[lang].forEach((text,i) => passageLibrary[lang].push(["warm-"+i,storyTitles[lang][i],text]));
  }

  function advancePassage() {
    const key = language + "Passage";
    const entries = passageLibrary[language];
    const current = entries.indexOf(selectedPassage(prefs));
    prefs[key] = entries[(current + 1) % entries.length][0];
    persistTraining();
  }

  let warmupOffset = 0;
  function nextText() {
    if (prefs.format === "dailyWarm") warmupOffset++;
    else advancePassage();
    reset(true);
  }
  function* connectedDailyPassages(lang, random) {
    const passages = passageLibrary[lang];
    let index = (Math.floor(random() * 4294967296) + warmupOffset) % passages.length;
    while (true) {
      yield* passages[index][2].split(" ");
      index = (index + 1) % passages.length;
    }
  }
  function* trainingWords(){
    const warmup = connectedDailyPassages(language, dailyRandom());
    const sorted=wordBanks[language].slice().sort((a,b)=>a.length-b.length);
    let i=0, queue=[], topic, source=language==="ar"?prefs.arSource:prefs.enSource;
    const theme=()=>Object.hasOwn(englishPassages,source)?source:pick(Object.keys(englishPassages));
    const custom=customText.split(/\s+/u);
    while(true){let text;
      if(state.passageWords) text=state.passageWords[i];
      else if(prefs.format==="custom") text=custom[i]??"";
      else if (prefs.format === "dailyWarm") text = warmup.next().value;
      else if(["row","hand"].includes(prefs.format))text=isolatedWord();
      else if(prefs.format==="targeted"){const token=targets[i%targets.length];const bank=wordBanks[language].filter(w=>w.includes(token));text=bank.length?pick(bank):token.trim()||pick(sorted);}
      else {
        if(!queue.length){topic=theme();let material;
          if(language==="en"&&prefs.code)material=pick(codeSamples);
          else if(language==="ar"&&arabicSpecial[source])material=arabicSpecial[source];
          else if(language==="ar"&&prefs.marks!=="none"){material=vocalized[topic];if(prefs.marks==="partial")material=material.replace(/[\u064b-\u0652]/gu,(g,n)=>n%3? "":g);}
          
          else material=pick((language==="ar"?arabicPassages:englishPassages)[topic]);
          if(language==="en"&&!prefs.code){if(!prefs.caps)material=material.toLowerCase();if(!prefs.punct)material=material.replace(/[.,!?;:'"]/g,"");if(prefs.nums)material+=" "+(10+Math.floor(Math.random()*90));}
          queue=material.split(/\s+/u);
        }text=queue.shift();
      }
      i++;yield {text};
    }
  }

  function normalizeRecord(a){
    if(!a||!Number.isFinite(+(a.wpm??a.netWpm)))return null;
    const date=a.date??a.timestamp??a.dateTime??a.at??a.createdAt??a.time;
    const weak=a.topWeakKey??a.weakKey??a.topWeak;
    return {...a,date:date??null,lang:a.lang??a.language??"en",format:a.format??"timed",duration:+(a.duration??a.seconds??a.durationSeconds)||0,wpm:+(a.wpm??a.netWpm),accuracy:+a.accuracy||0,misses:a.misses??(weak?{[typeof weak==="string"?weak:weak.glyph??weak.key]:weak.count??1}:{})};
  }
  function readHistory(){
    if(memoryOnly)return historyCache;
    try{let rows=JSON.parse(localStorage.getItem(historyKey));
      if(!Array.isArray(rows)){rows=[];for(const k of Object.keys(localStorage)){if(!/^keytempo.*(?:history|attempt)/i.test(k)||k===historyKey)continue;
        const prior=JSON.parse(localStorage.getItem(k));const list=Array.isArray(prior)?prior:prior?.attempts??prior?.records;if(Array.isArray(list))rows.push(...list);}}
      return rows.map(normalizeRecord).filter(Boolean).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(-25);
    }catch{return historyCache;}
  }
  function locked(fn){const run=()=>navigator.locks?.request?navigator.locks.request(historyKey,fn):Promise.resolve().then(fn);writeQueue=writeQueue.then(run,run).catch(()=>{});return writeQueue;}
  let memoryOnly=false;
  function saveHistory(rows){historyCache=rows;try{localStorage.setItem(historyKey,JSON.stringify(rows));}catch{memoryOnly=true;}}
  const bestKey="keytempo.clean-bests.v3";
  const memoryBests=Object.create(null);
  function bestId(record){return [record.lang,record.format,record.format==="timed"?record.duration:""].join("|");}
  function storedBests(){
    try{return {...memoryBests,...JSON.parse(localStorage.getItem(bestKey)||"{}")};}
    catch{return {...memoryBests};}
  }
  function rememberBest(record){
    const id=bestId(record), values=storedBests();
    values[id]=Math.max(values[id]||0,record.wpm);memoryBests[id]=values[id];
    try{localStorage.setItem(bestKey,JSON.stringify(values));}catch{}
  }
  function matching(a){return a.lang===language&&a.format===prefs.format&&(prefs.format!=="timed"||a.duration===seconds);}
  function bestOf(rows){return Math.max(storedBests()[bestId({lang:language,format:prefs.format,duration:seconds})]||0,...rows.filter(a=>matching(a)&&(a.clean??a.accuracy>=97)).map(a=>a.wpm));}
  function elapsedAt(now){return state.startedAt===null?0:Math.max(0,((state.restStart??now)-state.startedAt-state.restMs)/1000);}
  function equivalent(actual,expected){if(!actual||!expected)return actual===expected;return actual===expected||(language==="ar"&&!prefs.strict&&actual===expected.replace(/^[أإآ]/u,"ا"));}
  function partialGlyph(actual,expected){return !!expected&&actual!==expected&&expected.normalize("NFD").startsWith(actual.normalize("NFD"));}
  function telemetry(glyph,expected,hit,index,offset,now){
    const event={glyph,expected,hit,index,offset,t:elapsedAt(now),now,batch:state.batch};
    const prev=state.events.at(-1);
    if(hit&&prev?.hit&&prev.batch!==event.batch&&index===prev.index&&offset===prev.offset+1&&prev.glyph!==" "&&glyph!==" "){
      const pair=prev.expected+expected, sample=state.pairs.get(pair)??{sum:0,n:0};sample.sum+=now-prev.now;sample.n++;state.pairs.set(pair,sample);
    }
    state.events.push(event);
  }
  function diagnostics(){
    const errors={swap:0,neighbor:0,omit:0,other:0};let skipWord=-1,shift=0;
    for(let i=0;i<state.events.length;i++){
      const e=state.events[i],next=state.events[i+1],target=words[e.index].glyphs;
      if(e.index!==skipWord || e.offset===0){skipWord=e.index;shift=0;}
      if(e.hit){shift=0;continue;}
      if(next&&!next.hit&&next.index===e.index&&next.offset===e.offset+1&&e.glyph===next.expected&&next.glyph===e.expected){errors.swap++;i++;continue;}
      if(shift&&e.glyph===target[e.offset+shift])continue;
      if(e.glyph===" "&&e.offset<target.length){errors.omit+=Math.max(0,target.length-e.offset-shift);continue;}
      if(e.glyph===target[e.offset+1]){errors.omit++;shift=1;continue;}
      const a=physical.get(e.expected[0]),b=physical.get(e.glyph[0]);
      if(a&&b&&a!==b&&Math.abs(a.y-b.y)<=1&&Math.abs(a.x-b.x)<=(a.y===b.y?1:.85))errors.neighbor++;else errors.other++;
    }return errors;
  }
  function series(duration){
    const bins=Array.from({length:Math.max(1,Math.ceil(duration))},()=>({raw:0,net:0,errors:0}));
    for(const e of state.events){const b=bins[Math.min(bins.length-1,Math.floor(e.t))];b.raw++;if(!e.hit)b.errors++;}
    let previous=0;
    for(const sample of state.samples){const b=bins[Math.min(bins.length-1,Math.floor(sample.t))];b.net+=sample.retained-previous;previous=sample.retained;}
    bins.forEach((b,i)=>{const span=Math.min(1,Math.max(.001,duration-i));b.raw=Math.round(b.raw*12/span);b.net=Math.max(0,Math.round(b.net*12/span));});return bins;
  }
  function chart(parent,rows,seriesKeys,title,withErrors=false){
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),W=640,H=130,pad=30;
    function shape(tag,attrs,value){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(value!==undefined)n.textContent=value;svg.append(n);return n;}
    parent.append(element("h3","",tr(title)));svg.setAttribute("viewBox","0 0 640 156");svg.setAttribute("role","img");svg.setAttribute("aria-label",tr(title));svg.setAttribute("class","plot");
    const max=Math.max(1,...rows.flatMap(r=>seriesKeys.map(k=>r[k]))),x=i=>pad+i*(W-2*pad)/Math.max(1,rows.length-1),y=n=>H-10-n*(H-24)/max;
    for(const n of [0,Math.ceil(max/2),max]){shape("line",{x1:pad,x2:W-pad,y1:y(n),y2:y(n),class:"gridline"});shape("text",{x:0,y:y(n)+4},digits(n));}
    seriesKeys.forEach((k,j)=>{shape("polyline",{points:rows.map((r,i)=>x(i)+","+y(r[k])).join(" "),class:"line s"+j});if(rows.length===1)shape("circle",{cx:x(0),cy:y(rows[0][k]),r:3,class:"dot s"+j});});
    if(withErrors)rows.forEach((b,i)=>{if(b.errors)shape("circle",{cx:x(i),cy:H+2,r:2.5,class:"error-dot"});});
    shape("text",{x:pad,y:150},digits(1));if(rows.length>1)shape("text",{x:W-pad,y:150},digits(rows.length));parent.append(svg);
    const legend=element("div","legend");[...seriesKeys,...(withErrors?["misses"]:[])].forEach((k,i)=>legend.append(element("span","s"+i,tr(k))));parent.append(legend);
  }
  function openHistory(){
    const pane=$("history-content");pane.replaceChildren();const rows=readHistory();
    if(!rows.length)pane.append(element("p","",tr("empty")));else{
      chart(pane,rows.map(r=>({net:r.wpm,accuracy:r.accuracy})),["net","accuracy"],"trend");
      pane.append(element("h3","",tr("heat")));const counts=new Map();for(const r of rows)for(const [k,n] of Object.entries(r.misses))counts.set(k,(counts.get(k)||0)+Number(n));
      const heat=element("div","chips");const peak=Math.max(1,...counts.values());for(const [k,n] of [...counts].sort((a,b)=>b[1]-a[1])){const chip=element("kbd","", (k===" "?tr("spaceKey"):k)+" · "+digits(n));chip.style.setProperty("--heat",Math.round(15+55*n/peak)+"%");heat.append(chip);}pane.append(heat.children.length?heat:element("p","",tr("cleanRun")));
      const list=element("ol","history-list");for(const r of rows.slice().reverse()){const date=new Date(r.date);const weakest=Object.entries(r.misses).sort((a,b)=>b[1]-a[1])[0]?.[0];list.append(element("li","",[r.date&&Number.isFinite(+date)?date.toLocaleString(language):"—",r.lang==="ar"?"العربية":"English",r.passageTitle??tr(r.format)??tr("timed"),durationText(Math.round(r.duration)),digits(r.wpm)+" "+tr("wpm"),percent(r.accuracy),weakest===" "?tr("spaceKey"):weakest].filter(Boolean).join(" · ")));}pane.append(list,action("clear",()=>{if(window.confirm(tr("clearQuestion")))locked(()=>{saveHistory([]);openHistory();});}));
    }if(!historyDialog.open)historyDialog.showModal();
  }
  function startTarget(items){targets=items;prefs.format="targeted";reset(true);}
  function showDiagnostics(duration){
    const pane=$("diagnostics");pane.replaceChildren();const bins=series(duration),mean=bins.reduce((a,b)=>a+b.raw,0)/bins.length;
    const sd=Math.sqrt(bins.reduce((a,b)=>a+(b.raw-mean)**2,0)/bins.length);
    const metrics=element("div","metrics");
    function metric(k,v){const box=element("div");box.append(element("small","",tr(k)),element("strong","",v));metrics.append(box);}
    metric("raw",digits(Math.round(state.events.length*12/duration)));metric("consistency",percent(mean?Math.round(Math.max(0,1-sd/mean)*100):0));if(prefs.format==="burst")metric("peak",digits(state.peak));pane.append(metrics);
    chart(pane,bins,["net","raw"],"chart",true);pane.append(element("h3","",tr("errors")));
    const patterns=element("div","chips");for(const [k,n] of Object.entries(diagnostics()))patterns.append(element("span","",tr(k)+" · "+digits(n)));pane.append(patterns,element("h3","",tr("slow")));
    const pairs=[...state.pairs].map(([key,v])=>[key,Math.round(v.sum/v.n)]).sort((a,b)=>b[1]-a[1]).slice(0,5);const chips=element("div","chips");for(const [p,n] of pairs)chips.append(element("kbd","",p+" · "+digits(n)+" "+tr("ms")));pane.append(pairs.length?chips:element("p","",tr("noPairs")));
    if(pairs.length)pane.append(action("pairDrill",()=>startTarget(pairs.map(p=>p[0]))));
    if(state.misses.size)pane.append(action("weakDrill",()=>startTarget([...state.misses].sort((a,b)=>b[1]-a[1]).slice(0,5).map(p=>p[0]))));
    const record={date:new Date().toISOString(),lang:language,format:prefs.format,passageTitle:state.passageWords?selectedPassage(prefs)[1]:undefined,duration:prefs.format==="timed"?seconds:duration,wpm:wpm(duration),accuracy:accuracy(),misses:Object.fromEntries(state.misses)};
    const exact=100*state.correct/(state.correct+state.incorrect);record.clean=exact>=97;
    const badge=element("p","badge");pane.prepend(badge);
    locked(()=>{const rows=readHistory();const similar=rows.filter(r=>r.lang===record.lang&&r.format===record.format&&(r.format!=="timed"||r.duration===record.duration));
      const best=Math.max(storedBests()[bestId(record)]||0,...similar.filter(r=>r.clean??r.accuracy>=97).map(r=>r.wpm));if(record.clean&&record.wpm>best){badge.textContent=tr("pb");rememberBest(record);}
      if(similar.length){const d=record.wpm-similar.at(-1).wpm;metrics.append(element("small","",tr("delta")+" "+(d>0?"+":"")+digits(d)+" "+tr("wpm")));}
      saveHistory([...rows,record].slice(-25));});
  }
  function sayWord(){
    if(!prefs.dict||!allowedSpeech||state.phase==="done")return;
    try{const word=words[cursorLocation().index];if(!word)return;const u=new SpeechSynthesisUtterance(word.text);u.lang=language==="ar"?"ar-SA":"en-US";
      u.onerror=e=>{if(["canceled","interrupted"].includes(e.error))return;prefs.dict=false;document.body.classList.remove("dictating");$("listen").hidden=true;queuePaint();};speechSynthesis.cancel();speechSynthesis.speak(u);}catch{prefs.dict=false;document.body.classList.remove("dictating");}
  }
  function pace(now,elapsed){
    if(prefs.metro&&soundBank&&now>=state.nextTick){const bpm=prefs.bpm+(prefs.ramp?5*Math.floor(elapsed/20):0);state.nextTick=now+60000/bpm;
      try{const c=soundBank.context,o=c.createOscillator(),gain=c.createGain();o.frequency.value=670;gain.gain.setValueAtTime(.045,c.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.04);o.connect(gain);gain.connect(soundBank.output);o.onended=()=>{o.disconnect();gain.disconnect();};o.start();o.stop(c.currentTime+.045);}catch{}}
    if(prefs.ghost!=="off")queuePaint();
  }
  function paintAids(index,offset,scroll){
    const w=words[index];const next = prefs.ahead && !prefs.dict ? words[index + 1] : null;
    if (next !== nextWordHighlight) {
      nextWordHighlight?.element.classList.remove("look");
      next?.element.classList.add("look");
      nextWordHighlight = next;
    }
    track.querySelector(".vanished")?.classList.remove("vanished");
    if(prefs.vanish&&offset)w.element.classList.add("vanished");
    const ghost=$("ghost");ghost.hidden=true;if(prefs.ghost==="off"||state.phase!=="running")return;
    let pos=Math.floor(elapsedAt(performance.now())*state.pacer/12),wi=0;
    while(wi<words.length&&pos>words[wi].glyphs.length){pos-=words[wi++].glyphs.length+1;}
    const g=words[wi];if(!g)return;const line=g.element.getBoundingClientRect(),y=line.top-track.getBoundingClientRect().top-scroll+(line.height-caret.offsetHeight)/2;
    if(y<0||y>viewport.clientHeight)return;ghost.hidden=false;ghost.style.transform="translate("+(caretBoundary(g,wi,pos)-viewport.getBoundingClientRect().left)+"px,"+y+"px)";
  }
  function endSegment(){
    if(!Number.isFinite(state.limit)||state.phase!=="running")return;
    const idx=state.records.length-1,last=state.records[idx];if(idx!==state.limit-1||last.letters.length<words[idx].glyphs.length||partialGlyph(last.letters.at(-1),words[idx].glyphs.at(-1)))return;
    if(prefs.format!=="burst"){finish();return;}
    const now=performance.now(),span=Math.max(.001,elapsedAt(now)-state.burstStart);
    state.peak=Math.max(state.peak,Math.round((state.retained-state.burstRetained)*12/span));if(state.round===5){finish();return;}
    state.restStart=now;capture.readOnly=true;updateReadouts();
    burstTimer=setTimeout(()=>{state.restMs+=performance.now()-state.restStart;state.restStart=null;state.round++;state.burstStart=elapsedAt(performance.now());state.burstRetained=state.retained;state.limit+=5;
      capture.value+=" ";state.burstBoundary=capture.value.length;state.raw=capture.value;state.glyphs=graphemes(state.raw);state.records.at(-1).submitted=true;state.records.push(emptyRecord());state.autoSpaces.add(state.glyphs.length-1);capture.readOnly=false;ensureWords(state.limit);queuePaint();updateReadouts();},2000);
  }


  $("next-text").onclick = nextText;
  $("open-training").onclick=showSettings;$("open-history").onclick=openHistory;$("listen").onclick=()=>{sayWord();capture.focus();};
  for(const d of [drawer,historyDialog])d.querySelector(".close").onclick=()=>d.close();
  reset(finePointer());
})();