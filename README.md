# تطبيق إدارة القادة والأفراد (Next.js + Prisma + SQLite)

ملخص: هذا المشروع هو تطبيق إدارة بسيط مبني على Next.js 15 (app dir) وTypeScript، يستخدم Prisma مع SQLite (`prisma-data/production.db`) ويعمل عبر خادم مخصص (`server.ts`) مع دعم Socket.IO.

**محتويات الوثيقة هذه:**
- لمحة عن البنية والملفات المهمة
- أوامر التشغيل المحلية وبيئة التطوير
- قاعدة البيانات وPrisma
- بنية الـ API وتجهيزات Socket.IO
- توجيهات تشغيلية وأمنية مهمة
- كيف تساهم أو تعدّل

---

**لمحة بنيوية**
- إطار العمل: Next.js (app dir), TypeScript.
- ORM: Prisma مع قاعدة SQLite داخل `prisma-data/production.db`.
- خادم مخصص: `server.ts` يدير Next + Socket.IO ونصائح حول host/port.
- واجهة: مكونات React بسيطة، استخدام Tailwind-like classes وUI primitives (`Card`, `Button`, `Input`, `Select`, `Dialog`, `Badge`).

**ملفات ومجلدات مهمة**
- `server.ts` / `server.prod.cjs` — نقطة البداية للخادم المخصص.
- `prisma/schema.prisma` — مخطط قاعدة البيانات.
- `prisma/seed.ts` — سكربت تعبئة البيانات.
- `prisma-data/production.db` — نسخة قاعدة البيانات المستخدمة محليًا.
- `src/app` — صفحات وتطبيق Next.js (مجلد `app` يحتوي الواجهات الرئيسية مثل `individuals`, `reports`).
- `src/lib` — أدوات مساعدة: `socket.ts`, `cookies.ts`, `nameNormalizer.ts`, `db.ts`, `password-manager.ts`.
- `scripts/` — سكربتات مساعدة: استيراد، تطبيع بيانات، تنظيف، فحوصات.

**تشغيل محلي (تطوير)**
- تطوير مع الخادم المخصص (Socket.IO):

```bash
npm install
npm run dev
```

- تشغيل Next.js فقط (بدون الخادم المخصص):

```bash
npm run dev-next
```

- بناء للإنتاج وبدئه:

```bash
npm run build
npm start
```

ملاحظات: `npm run dev` يستدعي `nodemon` و `tsx server.ts`. إن رأيت مشاكل في HMR تظهر على `ws://0.0.0.0:3000`, افتح المتصفح على `http://localhost:3000` لأن السجل الآن يعرض `localhost` عندما يكون الخادم مربوطًا على `0.0.0.0`.

**بيانات وPrisma**
- ملف المخطط: `prisma/schema.prisma` — يحتوي على النماذج `leaders` و`persons` (ملاحظة: الربط بين القادة والأشخاص يتم عبر `leader_id` وحقل نصي `leader_name`، ولا تعتمد المنظومة على FK نصية فقط بل تجمع دلاليًا).
- أوامر شائعة:

```bash
npx prisma db push
npx prisma generate
npx prisma migrate dev
npx prisma db seed
```

- النسخ الاحتياطية: مجلد `prisma-data/` يحتوي `production.db` ونسخ `*.bak`.

**نقاط تصميم وسلوك**
- توحيد الأسماء: `src/lib/nameNormalizer.ts` و `scripts/normalizeData.ts` يُستخدمان لتطبيع أسماء القادة/الأشخاص.
- الربط بين القائد والشخص: الكود يستخدم `leader_id` كحقل فلترة رئيسي، بينما `leader_name` يبقى للاقتباس والبحث النصي.
- الكوكيز: `src/lib/cookies.ts` يحتوي sanitizers خاصة لتجنب مشكلات SameSite/recursion في التطوير.
- Socket.IO: endpoint في `/api/socketio` وتهيئة في `src/lib/socket.ts`.

**أمان وتشغيل**
- `prisma/seed.ts` يحتوي مستخدم تجريبي افتراضي — عدّل/حذف قبل نشر في بيئة حقيقية.
- تأكد من عمل نسخة احتياطية قبل تعديل المخطط أو تشغيل `prisma migrate` لملف SQLite.
- إبلاغ عن أي كلمات مرور ثابتة أو بيانات حساسة وإزالتها من السكربتات.

**فحص التناقضات وأدوات مساعدة**
- سكربت `scripts/check-inconsistencies.ts` موجود لفحص التناقضات بين `leader_name` و `leader_id`.
- أدوات أخرى في `scripts/` لتطبيع واستيراد البيانات.

**كيفية التعديل أو الإضافة**
- اتبع نمط المشروع: لا تغيّر FK string link دون اختبار السكربتات التي تعتمد على `leader_name`.
- عند تعديل مخطط Prisma: شغّل `npm run db:generate` ثم اختبر السكربتات.

---

إذا تريد، أستطيع الآن:
- تشغيل فحص إضافي (تكرارات بالأسماء، أصوات سالبة، محطات مكررة).
- إزالة ملفات أخرى أو الحفاظ على نسخ منها قبل الحذف.
- فتح PR مع هذه التغييرات.

أخبرني أي خيار تريده بعد هذا التوحيد.