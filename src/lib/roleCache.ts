import { db } from './db';

// Cache للأدوار لتجنب الاستعلامات المتكررة
let rolesCache: any[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 دقائق

export async function getAllRolesCached() {
  const now = Date.now();

  // إذا كان الكاش صالحاً، أعد استخدامه
  if (rolesCache && (now - cacheTimestamp) < CACHE_DURATION) {
    return rolesCache;
  }

  try {
    // جلب الأدوار مع الأذونات المرتبطة
    const roles = await db.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    // تحديث الكاش
    rolesCache = roles;
    cacheTimestamp = now;

    return roles;
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Error fetching roles:', error);
    } else {
      console.error('Error fetching roles occurred');
    }
    // في حالة الخطأ، أعد الكاش القديم إذا كان متوفراً
    return rolesCache || [];
  }
}

export async function getRoleByNameCached(name: string) {
  const roles = await getAllRolesCached();
  return roles.find(role => role.name === name) || null;
}

export async function invalidateRolesCache() {
  rolesCache = null;
  cacheTimestamp = 0;
}

// دوال مساعدة للأدوار الشائعة
export async function getAdminRole() {
  return await getRoleByNameCached('مدير');
}

export async function getEditorRole() {
  return await getRoleByNameCached('محرر');
}

export async function getViewerRole() {
  return await getRoleByNameCached('قارئ');
}
