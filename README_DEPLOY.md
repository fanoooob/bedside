# خطوات نشر منصة BedSide Medical Education

1. **فك الضغط** عن هذا الملف (`bedside_clinic_deploy.zip`).
2. **النشر المجاني (Netlify Drop - دقيقة واحدة):**
   - افتح https://app.netlify.com/drop
   - اسحب المجلد الذي يحتوي على `index.html` وأفلته داخل الصفحة.
   - انسخ الرابط الذي يظهر لك (مثال: `https://bedside-clinic.netlify.app`).
3. **تفعيل اللايف هوست عبر الإنترنت (Firebase Realtime Database):**
   - افتح https://console.firebase.google.com وأنشئ مشروعاً مجانياً.
   - فعّل **Realtime Database** وضع القواعد الموجودة في ملف `firebase.rules.json`.
   - افتح موقعك المنشور ← **لايف هوست** ← **ربط أونلاين** ← الصق رابط `https://...firebaseio.com` ← **اختبار الاتصال** ← **حفظ**.
4. **ربط قناة تلغرام (`t.me/BedsideClinic`):**
   - ضع الرابط في وصف القناة أو افتح `@BotFather` ← `/newapp` لتحويله إلى **Telegram Mini App**.
