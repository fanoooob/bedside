// Design A + Arabic / English
(() => {
  const EN = {};
  `المكتبة=Library|لايف هوست=Live host|دخول كطالب=Join|إنشاء اختبار=Create quiz|المحاضرات=Lectures|الكورسات=Courses|بنك PBL=PBL Bank|الإحصائيات=Statistics|المشرفين=Staff|خروج=Logout|دخول المعلم=Teacher login
انضم إلى اختبار مباشر=Join a live quiz|اكتب الكود الظاهر على شاشة المعلم=Enter the code on your teacher’s screen|ادخل=Join|اختبارات تفاعلية وحالات سريرية، لطلاب الطب والأطباء.=Interactive quizzes and clinical cases for medical students and doctors.|استكشف حالات PBL=Explore PBL cases|تصفح الكورسات=Browse courses
اختبار مباشر=Live quiz|نافس زملاءك لحظة بلحظة=Compete in real time|الواجبات=Assignments|حل في وقتك قبل الموعد=Solve before the deadline|حالات سريرية=Clinical cases|PBL وأسئلة EMQ=PBL and EMQ questions|شاهد وراجع=Watch and review|الرئيسية=Home|الاختبارات=Quizzes|محاولاتي=My attempts|أعد المحاولة=Try again
بوابة الاختبارات المباشرة والكورسات الطبية=Live quizzes and medical courses|دخول لايف (PIN)=Live (PIN)|دخول كورس مدفوع=Paid course|اسم المستخدم=Username|كلمة السر=Password|دخول الكورسات الخاصة بي=Open my courses|كود الاختبار (Game PIN)=Game PIN|مثال: BSC-101=Example: BSC-101|احصل على كود الجلسة من المعلم عبر قناة=Get the code from your teacher on|اسم الطالب / الطالبة=Your name|🎲 اقترح لقباً طبياً=🎲 Suggest a nickname|مثال: د. أحمد محمد=Example: Dr. Ahmed|الأفاتار الخاص بك=Your avatar|اضغط لتغييره=Tap to change|🎨 تخصيص القبعة والنظارات والألوان=🎨 Customize hat, glasses and colours|يوزر التلغرام (اختياري)=Telegram username (optional)|اكتب معرّف تلغرام: إذا انقطعت، ادخل به لتستعيد تقدمك.=Add it to restore your progress if you disconnect.|دخول غرفة الانتظار=Enter waiting room
أنت داخل غرفة الانتظار المباشرة=You are in the live waiting room|أهلاً يا=Welcome,|كود الجلسة=Session code|في انتظار المدرس لبدء اللايف...=Waiting for the teacher to start...|أرسل تفاعلاً حياً لشاشة المقدم!=Send a reaction to the host screen!|⚡ ×2 نقاط مضاعفة!=⚡ Double points!|اضغط على الصورة لتكبيرها (Zoom)=Tap the image to zoom|تأكيد الإجابات المختارة ✓=Confirm answers ✓|تأكيد الترتيب الصحيح ✓=Confirm order ✓|اكتب الإجابة الطبية القصيرة هنا...=Type your short answer...|إرسال الإجابة=Send answer|السؤال التالي=Next question|في انتظار المعلم للانتقال للسؤال التالي...=Waiting for the next question...|التفسير السريري (Clinical Pearl)=Clinical pearl|أحسنت يا=Well done,|مجموع النقاط=Total points|الدقة=Accuracy|إجابات صحيحة=Correct answers|أطول سلسلة 🔥=Best streak 🔥|نسخ النتيجة لتلغرام=Copy result for Telegram|إعادة الأسئلة الخاطئة فقط=Retry wrong questions|إعادة الاختبار=Retake quiz`
    .split(/[|\n]/).forEach(x => { const [a, b] = x.split('='); EN[a] = b; });

  let lang = safeGet('bedside_lang', 'ar') === 'en' ? 'en' : 'ar';
  const originals = new WeakMap();
  function text(n) {
    if (n.parentElement?.closest('script,style,textarea')) return;
    let o = originals.get(n);
    if (!o || (n.nodeValue !== o.ar && n.nodeValue !== o.en)) {
      const key = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!EN[key]) return;
      o = { ar: n.nodeValue, en: ` ${EN[key]} ` };
      originals.set(n, o);
    }
    if (n.nodeValue !== o[lang]) n.nodeValue = o[lang];
  }
  function translate(root) {
    if (root.nodeType === 3) return text(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) text(n);
    root.querySelectorAll?.('[placeholder]').forEach(i => {
      i.dataset.ar ??= i.placeholder;
      i.placeholder = lang === 'en' && EN[i.dataset.ar] ? EN[i.dataset.ar] : i.dataset.ar;
    });
  }

  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const go = v => { switchView(v); scrollTo(0, 0); };

  // header: language and teacher login
  const langBtn = el('<button type="button" class="bsa-hbtn"></button>');
  const loginBtn = el('<button type="button" class="bsa-hbtn" id="bsaLogin">دخول المعلم</button>');
  document.getElementById('darkModeToggleBtn').before(langBtn, loginBtn);
  loginBtn.onclick = () => go('host');
  function setLang(v) {
    lang = v;
    safeSet('bedside_lang', v);
    document.documentElement.lang = v;
    document.documentElement.dir = v === 'en' ? 'ltr' : 'rtl';
    langBtn.textContent = v === 'en' ? 'عربي' : 'EN';
    translate(document.body);
  }
  langBtn.onclick = () => setLang(lang === 'en' ? 'ar' : 'en');

  // home: design A
  const view = document.getElementById('view-library');
  const hero = view.querySelector('.hero-pattern');
  hero.classList.add('bsa-hero');
  const col = hero.querySelector('h1').parentElement;
  const form = document.getElementById('quickPin');
  const join = el('<div class="bsa-join"><b>انضم إلى اختبار مباشر</b><small>اكتب الكود الظاهر على شاشة المعلم</small></div>');
  join.append(form);
  col.querySelector('h1').after(el('<p class="bsa-sub">اختبارات تفاعلية وحالات سريرية، لطلاب الطب والأطباء.</p>'));
  const cta = el('<div class="bsa-cta"><button type="button" data-go="pbl">استكشف حالات PBL</button><button type="button" data-go="courses">تصفح الكورسات</button></div>');
  col.querySelector('.bsa-sub').after(cta);
  col.parentElement.append(join);

  const services = el('<div class="bsa-services">' + [['join', 'zap', 'اختبار مباشر', 'نافس زملاءك لحظة بلحظة'], ['hw', 'book-open', 'الواجبات', 'حل في وقتك قبل الموعد'], ['pbl', 'stethoscope', 'حالات سريرية', 'PBL وأسئلة EMQ'], ['lectures', 'play-circle', 'المحاضرات', 'شاهد وراجع']]
    .map(([v, i, t, d]) => `<button type="button" data-go="${v}"><i data-lucide="${i}"></i><b>${t}</b><small>${d}</small></button>`).join('') + '</div>');
  hero.after(services);

  const bottom = el('<div id="bsaNav">' + [['library', 'home', 'الرئيسية'], ['quizzes', 'zap', 'الاختبارات'], ['pbl', 'stethoscope', 'PBL'], ['mine', 'user', 'محاولاتي']]
    .map(([v, i, t]) => `<button type="button" data-go="${v}"><i data-lucide="${i}"></i><span>${t}</span></button>`).join('') + '</div>');
  document.body.append(bottom);

  document.addEventListener('click', e => {
    const v = e.target.closest('[data-go]')?.dataset.go;
    if (!v) return;
    if (v === 'quizzes' || v === 'mine' || v === 'hw') {
      go('library');
      if (v === 'hw') {
        const f = [...view.querySelectorAll('select')].find(s => s.querySelector('[value="assignment"]'));
        if (f) { f.value = 'assignment'; f.dispatchEvent(new Event('change')); }
      }
      const target = v === 'mine' && !document.getElementById('myAttempts').classList.contains('hidden') ? 'myAttempts' : 'quizGrid';
      if (v === 'mine' && target === 'quizGrid') showToast('لا توجد محاولات بعد', 'alert-circle');
      (document.getElementById(target) || services).scrollIntoView({ behavior: 'smooth' });
    } else go(v);
  });

  // the bottom bar stays out of the way during a quiz
  setInterval(() => { bottom.classList.toggle('off', currentView === 'play' || currentView === 'host'); }, 500);

  new MutationObserver(list => {
    if (lang !== 'en') return;
    list.forEach(m => m.type === 'characterData' ? text(m.target) : m.addedNodes.forEach(translate));
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  setLang(lang);
  window.lucide?.createIcons();
})();
