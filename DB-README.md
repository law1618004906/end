# توثيق توحيد مسار قاعدة البيانات (SQLite)

لماذا:

- المشروع يحتوي على عدة مواقع لملف SQLite داخل مجلد `prisma/` و`prisma-data/`، مما قد يؤدي إلى أن تستخدم عمليات مختلفة ملفات DB مختلفة. هذا يسبب أخطاء وقت التشغيل مثل "The column `avatar` does not exist in the current database".

سلوك التطبيق الآن (التطوير):

- عند بدء التطبيق في بيئة التطوير، يفحص `src/lib/db.ts` مواقع مرشحة لملف DB.
- يختار المرشح الأكثر "ثراء" (أكبر حجماً) إن وُجد.
- يعيّن `process.env.PRIVATE_DATABASE_URL` إلى `file:/abs/path/to/production.db` ويطبّقها على `process.env.DATABASE_URL` لهذه العملية، لضمان أن Prisma والعمليات في نفس البيئة تستخدم نفس الملف.

كيفية تغيير مسار قاعدة البيانات أثناء التطوير:

- اضبط `DATABASE_URL` في `.env` إلى مسار ملف SQLite المرغوب: `DATABASE_URL=file:./prisma-data/production.db`.
- اضبط `DATABASE_URL` في `.env` إلى مسار ملف SQLite المرغوب: `DATABASE_URL=file:./prisma-data/production.db`.

الأرشفة والنسخ الاحتياطي:

- عند النسخ أو نقل أي نسخة مكررة من ملفات DB داخل المستودع، ضع النسخ الأرشيفية داخل مجلد `backups/` (غير مُتتبَّع في Git).
- مثال: `mv prisma/prisma-data/production.db backups/production.db`.
- أو ضع ملف DB المرغوب في أحد المسارات المرشحة (`prisma/prisma-data/production.db` أو `prisma-data/production.db`) وسيختاره النظام تلقائياً إذا كان أكبر حجماً.
- عند النسخ أو نقل أي نسخة مكررة من ملفات DB داخل المستودع، ضع النسخ الأرشيفية داخل مجلد `backups/` (غير مُتتبَّع في Git).
- مثال: `mv prisma-data/production.db backups/production.db`.
- استخدم المسار الموحد والرسمي: `prisma-data/production.db`. ضع ملف DB هنا وسيستخدمه التطبيق في كل البيئات التطويرية المحلية.

ملاحظات مهمة:

- في بيئة الإنتاج لا يتم تغيير `DATABASE_URL` تلقائياً؛ تأكد من ضبطه صراحةً في بيئة النشر.
- إذا واجهت خطأ "column does not exist"، تأكد من تطبيق الـ migrations على الملف الذي يستخدمه التطبيق (راجع السجلات لتحديد `DATABASE_URL` المحقّقة).

أمثلة شائعة:

- تطبيق migration على DB المستخدمة:

  sqlite3 prisma-data/production.db < prisma/migrations/20250915000000_add_user_avatar/migration.sql

- تشغيل الخادم مع مسار محدد:

  DATABASE_URL=file:./prisma-data/production.db npm run dev

