# استئناف المراجعة

من جذر النسخة في PowerShell اقرأ CODEX_PROGRESS.md وTEST_RESULTS.md وISSUES_TRACKER.md ثم شغّل الأوامر التالية حسب المرحلة.

```powershell
git status -sb
git log -1 --oneline
$env:SITE_URL='https://keytempo-five.vercel.app/'
$env:PLAYWRIGHT_BROWSERS_PATH=(Resolve-Path ../../work/browsers).Path
npm.cmd run check
npm.cmd test
npm.cmd run build:production
npm.cmd run e2e
npm.cmd run audit:page
npm.cmd run a11y
```

عند غياب الحزم شغّل npm.cmd ci --ignore-scripts ثم node node_modules/playwright/cli.js install chromium firefox webkit. لا تشغّل قياسات المعالج بالتزامن مع Lighthouse. افصل أدلة كل مرحلة في مجلد مستقل. لا ترفع artifacts أو بيانات الاختبار.

الأولوية التالية قياس انتظار الرسم الإنجليزي على 2000 كلمة على جهاز مستقل، وحل مشغلات Windows في بيئة متوافقة، ومراجعة صدارة تجريبية مأذون بها. لا تكرر الفحوص السليمة بلا تغيير. راجع verified/summary.json وreview/checks.txt والتقرير النهائي.
اكتملت مقارنة الحذف المتناوبة. احتفظ بالدليل في artifacts/qa. لا تكررها دون تغير. المتبقي Skydive مستقل واختبار أجهزة حقيقية وبيئة متوافقة للمشغلات وخادم صدارة تجريبي مصرح به.
آخر نسخة منتج 6bed99e. لا تُعِد المقارنة المطابقة أو المجموعات الناجحة دون مبرر. ابدأ بتحليل trace الجوال العربي على جهاز مستقر بعد توثيق بيئته، ثم اختبر Firefox وإطلاق Chromium المحمي وaudit:page في بيئة متوافقة. لا تتصل بالصدارة الحقيقية. يلزم خادم تجريبي معزول بتفويض منفصل. استخدم artifacts/qa/SKYDIVE_TASK_AR.md مع المشغّل المُتحقق منه، وبعد انتهاء جلسة مستقلة فقط أضف ملخصها إلى SKYDIVE_FINDINGS_AR.md وأعد اختبار العيوب المثبتة. لا نشر.
