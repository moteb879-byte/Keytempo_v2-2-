# متابعة Keytempo

الهدف تحسين أول رسم واستجابة الكتابة باللغتين. الأصل 0e2d5a8b0f454071df8bbfbb01198b4d2452f921 والفرع optimization/performance-v4. النسخة الاحتياطية ../../work/keytempo-base.bundle موثقة بـ git bundle verify. لم تتغير نسخة المستخدم القديمة أو main.

اكتمل خط الأساس المحلي في artifacts/performance/baseline، وتشمل الأدلة لقطات وتغطية وملفات تتبع وقياسات الكتابة. راجع PERFORMANCE_BASELINE.json. الجاري قياس النسخة العامة بشكل منفصل. التالي علاج تكرار الرسم ثم الحذف. راجع NEXT_STEPS.md قبل الاستكمال.

انتهى قياس المنشور في live/summary.json. اكتمل إصلاح البدء في tools/build.mjs وstyle.css وscript.js. رُصد الاحتفاظ بـ33/33 كلمة عربية. الخطوة التالية تحسين الحذف النهائي.
نجحت اختبارات المحرك 41/41. سجّل input/typing.json انخفاض زمن حذف الحرف الأخير عند 2000 كلمة. التالي إعادة محاولة الصدارة، وأُعيد إنتاج الفشل في input/leaders-before.log.
تم منع تخزين فشل بدء الصدارة مع إبقاء النافذة الناجحة. الاختبارات تستخدم اتصالاً وهمياً. التالي فصل نصوص الإعدادات المؤجلة.
انتقل 84 نص إعدادات إلى settings.js دون طلب إضافي. تقلص script.js من 85022 إلى 80760 بايت. نجح 43/43 وفحص المصدر. التالي تدقيق CSS ثم جولات القياس النهائية.
نُظفت قواعد CSS ملغاة، انخفض style.css بمقدار 463 بايت. المرحلة current هي تجربة قبل تحسين التركيز. كل جولات الجوال 97 أو أعلى، ظهر تفاوت في TBT الإنجليزي. رُبطت كلفة التخطيط المكتبي بتركيز حقل الكتابة. الخطوة التالية اختبار تأجيله بعد أول رسم.
مرحلة final. لم يرصد Lighthouse إعادة تخطيط قسرية في 10/10 جولات سطح المكتب بعد تأجيل التركيز الأول. تطابقت صور 390 و1280 في اللغتين. أظهرت العربية على الجوال تباينا يحتاج مقارنة متناوبة. أضيف tools/load-local.mjs بمراحل 10 إلى 500 واتصالات مقيدة بعنوان loopback.
استئناف عند e8eedce. راجعت فرق الملفات الـ22 بين 914e07e و0e2d5a8 دون تغييرها كدفعة. Chromium نجح 41/41. توقف WebKit بعد 34 اختبارا مع 6 إخفاقات في المكتبة وعودة التركيز. عولجا في reader.css وscript.js، والآن إعادة الاختبار.
نجحت الحالات الست في WebKit بعد الإصلاح، الدليل resume/target.log. تأكد main مجدداً عند 0e2d5a8. بدأ تحقق review الكامل.
استئناف 6d7228f. النسخة ../../work/pre-review-14480719235648.bundle. نجح review في check و43 وحدة و41 WebKit و41 Chromium البديل و30 شاشة و500 اتصال. تعطل Firefox والإطلاق الأصلي وpreview وaudit:page. التالي إصلاح المعاينة.
ثبت فشل مطابقة pendingSpeed مع CRLF ونجاحها مع LF. نجح بناء المعاينتين بعد التطبيع. تشغيل قياسات verified على بناء الإنتاج 6d7228f.
أضيف اختبار LF وCRLF وحارس منع طلبات الشبكة واختبار أدوات العرض من file://. مراحل verified مستقلة عن كل القياسات السابقة.
اكتملت verified. 44/44 وحدة و8/8 معاينة دون اتصال و20 جولة منزلية و5 ضابطة و3 صفحات. حدّثت PERFORMANCE_CURRENT.json. بقيت عوائق تشغيل Firefox وChromium الأصلي وPuppeteer المباشر والبيئة التجريبية للصدارة.
نقطة التسليم بعد 3f86f94. اكتمل KEYTEMPO_FINAL_AUDIT_AR.md والمعاينة. راجع NEXT_STEPS.md للعوائق قبل أي نشر. لا نشر أو رفع.
QA عند b046578. تحقق bundle احتياطي. الخادم المحلي على 43178. جُهّز تكليف Skydive دون تشغيله. قياس الحذف المتناوب محفوظ في artifacts/qa/pair.json.
تحقق إضافي. الفحص الإضافي extra.json نجح في 64 زيارة و4 رحلات إعدادات. أضيف coverage.json. تتواصل المقارنة المطابقة لنصوص التمرين في matched.mjs.
انتهت المقارنة المطابقة 6 أزواج عند b046578. المعالجة 2.45 إلى 0.30 والإطاران 43.60 إلى 42.95. التقرير محدث. لا تغييرات في المنتج. التالي فقط أدلة خارجية أو بيئة متوافقة.
استئناف 19c97ae | بناء 6d7228f، نسخة qa-19c97ae.bundle متحققة. npm.cmd run build:production نجح وطابق 51 ملفًا. WebKit فتح الصفحة، تعذر Firefox وChromium الكامل مع الحماية. الدليل artifacts/qa/resume19/probe.json. التالي node artifacts/qa/resume19/flows.mjs.
19c97ae | بناء 6d7228f. بعد ضبط انتظار قفل السجل واسم Leaders نجحت الحالات غير المرتبطة باللصق. rank-input فشل باللغتين بتسجيل finish، ونجح اختبار المهلة المتأخرة. الدليل artifacts/qa/resume19/confirm.json وlate.log. التالي npm.cmd run e2e -- --project=width-1280 -g insertFromPaste مع KEYTEMPO_ENGINE=webkit.
19c97ae + إصلاح محلي | بصمة dist/script.js تبدأ D52BC6EF. فشل red قبل التعديل ونجح green و4/4 لصق و45/45 وحدة وcheck وbuild:production. الدليل artifacts/qa/resume19/checks.txt. التالي متابعة WebKit وChromium البديل عبر Get-Content artifacts/qa/resume19/checks.txt.
19c97ae + D52BC6EF | نجح 44/44 WebKit و44/44 Chromium البديل و8/8 معاينة. نجحت محاكاة الصوت والدورات والنص المشكل بعد تثبيت موضع الحرف في rhythm2.json. التالي node artifacts/performance/lh.mjs paste 5 ثم profile وtype وsummary بالتتابع.
74509cf | dist 16521FE0. 19/20 جولة ضمن الحدود وإخفاق mobile-ar-1 بدرجة 80 وTBT 861. نجحت 12/12 كتابة، وتطابقت اللقطات الأربع مع verified. راجع artifacts/performance/paste/summary.json. التالي قراءة Get-Content artifacts/qa/resume19/paired.log ومقارنة الضابط قبل القرار.
74509cf | تحققت المقارنة الخماسية، بقيت بوابة الجوال FAIL. أعطى فحص تباين إضافي 4.24 للمفاتيح المساعدة في paper. الدليل artifacts/qa/resume19/colors.json. التالي اختبار modifier labels في WebKit ثم إصلاح اللون وإعادة القياس.
6bed99e | بناء 1D0D8F66. نجح التباين في WebKit بعد تغيير خلفية مفاتيح paper. تغيّر dist/style.css وحده عن 74509cf. الدليل artifacts/qa/resume19/colors-after.json. التالي Get-Content artifacts/qa/resume19/checks.txt ونتائج artifacts/performance/paper.
6bed99e | بناء 1D0D8F66. انتهت جميع العمليات. 14 PASS و1 FAIL و4 BLOCKED من 19. نجح launcher-final وrollback-check. آخر حالة مكتملة paper/summary.json. التالية TBT الجوال العربي على جهاز مستقل. من الجذر اقرأ Get-Content artifacts/qa/resume19/gates.json وراجع artifacts/performance/paper/mobile-ar-1.json قبل القياس. المصفوفة النهائية مولدة من node artifacts/qa/resume19/coverage-final.mjs. لا تشغّل المولّد القديم وحده.
