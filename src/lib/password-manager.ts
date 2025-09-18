import bcrypt from 'bcrypt';

/**
 * 🔐 مدير كلمات المرور التلقائي
 * يضمن التشفير الآمن والقوي لجميع كلمات المرور
 *
 * سياسة كلمات المرور المبسطة:
 * - الحد الأدنى: 8 أحرف (للأمان الأساسي)
 * - الحد الأقصى: 16 حرف (للبساطة والاستخدام السهل)
 * - يُنصح باستخدام مزيج من الأحرف والأرقام والرموز
 * - التطبيق ليس تطبيق تواصل، لذا المتطلبات مرنة
 */

// إعدادات التشفير الآمنة
const SALT_ROUNDS = 12; // مستوى تشفير عالي جداً
const MIN_PASSWORD_LENGTH = 8; // الحد الأدنى 8 أحرف للأمان الأساسي
const MAX_PASSWORD_LENGTH = 64; // الحد الأقصى 64 حرف للسماح بكلمات مرور أطول

/**
 * تشفير كلمة المرور بشكل آمن وتلقائي
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    // التحقق من صحة كلمة المرور
    if (!password || typeof password !== 'string') {
      throw new Error('كلمة المرور يجب أن تكون نص صالح');
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل (للأمان الأساسي)`);
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      throw new Error(`كلمة المرور يجب أن تكون ${MAX_PASSWORD_LENGTH} حرف كحد أقصى (للبساطة)`);
    }

    // تشفير كلمة المرور بمستوى أمان عالي
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    return hashedPassword;
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[PasswordManager] Error encrypting password:', error);
    } else {
      console.error('[PasswordManager] Error encrypting password');
    }
    throw error;
  }
}

/**
 * التحقق من كلمة المرور بشكل آمن
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  try {
    if (!password || !hashedPassword) {
      return false;
    }

    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    console.error('[PasswordManager] Error verifying password');
    return false;
  }
}

/**
 * توليد كلمة مرور قوية تلقائياً
 * الطول الافتراضي 10 أحرف للبساطة والأمان
 */
export function generateStrongPassword(length: number = 10): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  
  const allChars = lowercase + uppercase + numbers + symbols;
  
  let password = '';
  
  // ضمان وجود حرف واحد على الأقل من كل نوع
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];
  
  // إكمال باقي الطول بأحرف عشوائية
  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // خلط الأحرف
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

/**
 * فحص قوة كلمة المرور
 * المتطلبات مرنة لتسهيل الاستخدام - ليس تطبيق تواصل
 */
export function checkPasswordStrength(password: string): {
  score: number;
  feedback: string[];
  isStrong: boolean;
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) score += 1;
  else feedback.push('يُنصح بـ 8 أحرف على الأقل للأمان الأساسي');

  if (/[a-z]/.test(password)) score += 1;
  else feedback.push('يُنصح بإضافة حروف صغيرة');

  if (/[A-Z]/.test(password)) score += 1;
  else feedback.push('يُنصح بإضافة حروف كبيرة');

  if (/[0-9]/.test(password)) score += 1;
  else feedback.push('يُنصح بإضافة أرقام');

  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  else feedback.push('يُنصح بإضافة رموز خاصة');

  // المتطلبات مرنة - كلمة مرور جيدة تكفي
  const isStrong = score >= 3;

  return {
    score,
    feedback,
    isStrong
  };
}

