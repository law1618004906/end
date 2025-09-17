// دالة تطبيع الأسماء العربية لتجاهل الأخطاء الشائعة
export function normalizeArabicName(name: string): string {
  if (!name || typeof name !== 'string') return '';
  
  return name
    // إزالة المسافات الطرفية
    .trim()
    // تحويل الأحرف إلى صغيرة للمقارنة
    .toLowerCase()
    // توحيد الهمزات
    .replace(/[أآإئ]/g, 'ا')
    // توحيد التاء المربوطة والهاء
    .replace(/[ةه]/g, 'ه')
    // توحيد الياء
    .replace(/[يى]/g, 'ي')
    // إزالة التشكيل
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // إزالة المسافات المضاعفة
    .replace(/\s+/g, ' ')
    // إزالة المسافات الطرفية مرة أخرى
    .trim();
}

// تطبيع خاص بالمناطق: يجمع عدة صيغ متفرقة تحت اسم موحّد
export function normalizeRegionName(name: string): string {
  const base = normalizeArabicName(String(name || ''));
  if (!base) return '';

  // قائمة قواعد بسيطة لتحويل نسخ "الصد" إلى "مدينة الصدر"
  // نبحث عن نمط يحتوي على كلمة 'صدر' مع دلائل على أنها مدينة (م، مدينه، مدينة)
  const compact = base.replace(/[^\p{L}0-9]+/gu, ''); // إزالة المسافات والرموز لمطابقة أسهل
  if (/(?:malsadr|malsadr|malsadr|mالصدر|مالصدر|mالصدر|m\/?الصدر|مدينهالصدر|مدينهالصدر|مدينةالصدر|مدينة|مدينةالصد|الصد)/i.test(compact) || base.includes('الصدر') || base.includes('مدينه') || base.includes('مدينة') || base.startsWith('م ') || base.startsWith('م/')) {
    return 'مدينة الصدر';
  }

  // افتراضيًا نعيد الشكل المطبّع العام
  return base;
}

// دالة SQL للتطبيع في قاعدة البيانات
export function getSqlNormalizeFunction(): string {
  return `
    TRIM(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(
                  REPLACE(
                    LOWER(TRIM(name_field)),
                    'أ', 'ا'
                  ),
                  'آ', 'ا'
                ),
                'إ', 'ا'
              ),
              'ئ', 'ا'
            ),
            'ة', 'ه'
          ),
          'ى', 'ي'
        ),
        '  ', ' '
      )
    )
  `;
}

// دالة لإنشاء SQL query للبحث المطبّع
export function createNormalizedSearchQuery(
  tableName: string,
  nameField: string,
  searchValue: string
): string {
  const normalizedSearch = normalizeArabicName(searchValue);
  
  return `
    TRIM(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(
                  REPLACE(
                    LOWER(TRIM(${nameField})),
                    'أ', 'ا'
                  ),
                  'آ', 'ا'
                ),
                'إ', 'ا'
              ),
              'ئ', 'ا'
            ),
            'ة', 'ه'
          ),
          'ى', 'ي'
        ),
        '  ', ' '
      )
    ) = '${normalizedSearch}'
  `;
}
