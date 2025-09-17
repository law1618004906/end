# توجيهات لوكلاء البرمجة (Copilot / AI agents)

الغرض: توجيه وكيل برمجي ليصبح منتجًا فورياً في هذا المستودع — سياق معماري، أوامر تشغيل/بناء، وأنماط وملفات مهمة.

- **نظرة عامة سريعة:** هذا مشروع Next.js 15 + TypeScript يستخدم Prisma + SQLite كمخزن بيانات. التطبيق يعمل كـ Next app مدمج داخل خادم HTTP مخصص (`server.ts`) مع تكامل Socket.IO (`/api/socketio`). بيانات الإنتاج موجودة في `prisma-data/production.db` ونسخ احتياطية في `backups/`.

- **تشغيل محلي:**
  - واجهة التطوير مع الخادم المخصص (يتضمن Socket.IO): `npm run dev`  (يستدعي `nodemon` -> `tsx server.ts`).
  - واجهة Next.js فقط (بدون الخادم المخصص/Socket.IO): `npm run dev-next`.
  - بناء الإنتاج: `npm run build` (تتطلب `DATABASE_URL`, المثال في `package.json` يستخدم `file:./prisma-data/production.db`).
  - بدء الإنتاج (بعد البناء): `npm start` (تشغل `server.prod.cjs`).

- **قاعدة البيانات / Prisma:**
  - مخطط Prisma: `prisma/schema.prisma` (مفاتيح وفهارس مهمة على `leader_name`).
  - أوامر شائعة: `npm run db:push`, `npm run db:generate`, `npm run db:migrate`.
  - تعبئة بيانات تجريبية: `npx prisma db push && npx prisma db seed` (seed يعتمد على `prisma/seed.ts` واستخدام `tsx`).

- **أنماط وقرارات بنيوية مهمة:**
  - العلاقة بين القادة والأشخاص تُبنى عبر حقل نصي `leader_name` (ليس FK صريح). ابحث عن عمليات البحث والفهارس في `prisma/schema.prisma` وملفات `scripts/seed-*` و`prisma/seed.ts` لإيجاد أمثلة على كيفية الاستعلام والربط.
  - اسماء القادة/الأشخاص تتم معالجة وتطبيع غالبًا عبر `scripts/normalizeData.ts` و`src/lib/nameNormalizer.ts` — افحص هذين عند العمل على تطبيع الأسماء أو مطابقة الحسابات.
  - خادم مخصص: `server.ts` يغير سلوك `res.setHeader` في بيئة التطوير لاستدعاء `sanitizeCookieValue` من `src/lib/cookies.ts` لتجنب مشكلات SameSite/recursion؛ لا تغيّر هذا السلوك دون فهم سبب الحل (التعليقات في الملف تشرح المشكلة).
  - Socket.IO: نقطة النهاية تستخدم المسار `/api/socketio` ويتم تهيئتها عبر `src/lib/socket.ts` (أو عبر الدالة `setupSocket` في `server.prod.cjs` للنسخة المجمّعة).

- **أوامر وأدوات خاصة بالمشروع:**
  - تشغيل السكربتات TS من سطر الأوامر يتم عبر `tsx` (مثال: `tsx scripts/normalizeData.ts`).
  - لعمل تطبيع أو استيراد بيانات استخدم `scripts/create-normalized.js`, `scripts/normalizeData.ts`, وملفات `scripts/seed-leader-*.ts` كأمثلة.

- **نمط الترميز والملفات ذات الأهمية العالية:**
  - واجهة الخادم/ستارت أب: `server.ts`, `server.prod.cjs`.
  - الكود الخاص بالـ Socket.IO: `src/lib/socket.ts`.
  - معالجة الكوكيز: `src/lib/cookies.ts`.
  - تطبيع الأسماء/قواعد الربط: `src/lib/nameNormalizer.ts`, `scripts/normalizeData.ts`.
  - بيانات prisma وseed: `prisma/schema.prisma`, `prisma/seed.ts`, `prisma-data/`.
  - صفحات/مكونات مهمة كمثال: `src/app/page.tsx` وملف `QUICK-PROMPT-AR.md` يعطي أمثلة وظيفية (مثل `/leaders-tree`).

- **نصائح عملية عند تعديل قاعدة البيانات أو Prisma:**
  - إذا عدّلت النموذج Prisma: شغّل `npm run db:generate` ثم أعد تشغيل السكربتات ذات الصلة. قبل التشغيل في بيئة التطوير تأكد من عمل نسخة احتياطية من `prisma-data/production.db`.
  - لا تفترض وجود علاقات FK بين `leaders` و`persons` — الكود يعتمد على مقارنة نصية `leader_name`, لذلك تغييرات الاسم قد تكسر الربط.

- **ملاحظات أمان وسلوك مُسبق:**
  - `prisma/seed.ts` يحتوي على بيانات آدمن تجريبية (`الفقار` / `123456`) — لا تترك هذه بيانات في بيئة حقيقية.
  - `server.ts` يتعامل مع رؤوس الـ cookie لتجنب استدعاءات متكررة قد تؤدّي إلى recursion عند التطوير.

- **ما يبحث عنه الوكيل قبل فتح PR:**
  - أمثلة الاستعلام/تغيير البيانات: راجع `scripts/seed-leader-*.ts` و`prisma/seed.ts` لفهم كيفية إدخال/تحديث السجلات.
  - إن كنت تضيف مميزات تتعامل مع الـ Socket.IO، سجّل الحدث في `src/lib/socket.ts`، واستخدم المسار `/api/socketio` من العميل.
  - اختبر التغييرات لوصلات الاسم/الربط عبر سكربت `scripts/normalizeData.ts` أو استعلامات في `scripts/checkPrisma.js`.

إذا كان هذا يغطي احتياجاتك الأساسية سأدرجه في المستودع الآن؛ أخبرني إذا تريد توسيع أي قسم (مثلاً: أمثلة لطلبات API شائعة، أو خطوات لCI/CD، أو قواعد تنسيق الكود المحددة هنا).
