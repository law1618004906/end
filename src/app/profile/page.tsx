 'use client';

import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { UserCircle, Mail, Phone, MapPin, Calendar, Edit, Save, Shield } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function ProfilePage() {
  const [isEditing, setIsEditing] = React.useState(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = React.useState<File | null>(null);
  const [selectedAvatarPreview, setSelectedAvatarPreview] = React.useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
  // استخدام hook الصحيح للحصول على حالة المستخدم ودالة التحديث
  const { refreshUser, user } = useAuth();

  const handleSelectAvatar = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      const MAX_BYTES = Number(process.env.NEXT_PUBLIC_AVATAR_MAX_BYTES || 3 * 1024 * 1024);
      if (!allowed.includes(file.type.toLowerCase())) {
        toast({ title: 'خطأ', description: 'نوع الملف غير مدعوم. استخدم jpg/png/webp', variant: 'destructive' });
        return;
      }
      if (file.size > MAX_BYTES) {
        toast({ title: 'خطأ', description: 'حجم الملف أكبر من 3MB', variant: 'destructive' });
        return;
      }
      if (selectedAvatarPreview) URL.revokeObjectURL(selectedAvatarPreview);
      const url = URL.createObjectURL(file);
      setSelectedAvatarFile(file);
      setSelectedAvatarPreview(url);
    };
    input.click();
  };

  const handleCancelAvatarSelection = () => {
    if (selectedAvatarPreview) URL.revokeObjectURL(selectedAvatarPreview);
    setSelectedAvatarFile(null);
    setSelectedAvatarPreview(null);
  };

  const handleUploadAvatarConfirm = async () => {
    const file = selectedAvatarFile;
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/users/avatar', { method: 'POST', body: fd, credentials: 'include' });
      if (res.ok) {
        await res.json();
        if (refreshUser) await refreshUser();
        // notify service worker to clear caches so mobile browsers fetch the new avatar
        try {
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'CACHE_CLEAR' });
          }
        } catch (e) {
          console.warn('Failed to message service worker for cache clear', e);
        }
        toast({ title: 'تم', description: 'تم تحديث صورة الملف الشخصي' });
        handleCancelAvatarSelection();
      } else {
        const txt = await res.text().catch(()=>null);
        console.error('Avatar upload failed', txt);
        toast({ title: 'خطأ', description: 'فشل رفع الصورة', variant: 'destructive' });
      }
    } catch (e) {
      console.error('Upload error', e);
      toast({ title: 'خطأ', description: 'حدث خطأ أثناء الرفع', variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-right">
        <h1 className="text-3xl font-bold tracking-tight">الملف الشخصي</h1>
        <p className="text-muted-foreground">
          معلوماتك الشخصية وإعدادات الحساب
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* معلومات المستخدم الأساسية */}
        <Card className="md:col-span-1">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              {selectedAvatarPreview ? (
                <img src={selectedAvatarPreview} alt="avatar preview" className="w-24 h-24 rounded-full object-cover" />
              ) : user && (user as any).avatar ? (
                <img src={(user as any).avatar.startsWith('http') ? (user as any).avatar : (user as any).avatar} alt="avatar" className="w-24 h-24 rounded-full object-cover" />
              ) : (
                <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-3xl">
                  ف
                </div>
              )}
              <div className="mt-2 flex items-center justify-center gap-2">
                {!selectedAvatarPreview ? (
                  <>
                    <Button size="sm" variant="outline" onClick={handleSelectAvatar}>اختيار صورة</Button>
                    <Button size="sm" variant="ghost" onClick={async () => {
                      try {
                        const res = await fetch('/api/users/avatar', { method: 'DELETE', credentials: 'include' });
                        if (!res.ok) throw new Error('فشل الحذف');
                        await res.json().catch(()=>null);
                        if (refreshUser) await refreshUser();
                        try {
                          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
                            navigator.serviceWorker.controller.postMessage({ type: 'CACHE_CLEAR' });
                          }
                        } catch (e) {
                          console.warn('Failed to message service worker for cache clear', e);
                        }
                        toast({ title: 'تم', description: 'تم حذف صورة الملف الشخصي' });
                      } catch (e) {
                        console.error('delete avatar error', e);
                        toast({ title: 'خطأ', description: 'فشل حذف الصورة', variant: 'destructive' });
                      }
                    }}>حذف الصورة</Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={handleUploadAvatarConfirm} disabled={uploadingAvatar}>
                      رفع
                    </Button>
                    <Button size="sm" variant="ghost" onClick={handleCancelAvatarSelection}>إلغاء</Button>
                  </>
                )}
              </div>
            </div>
            <CardTitle>فقار</CardTitle>
            <CardDescription>مدير النظام</CardDescription>
            <div className="flex justify-center gap-2 mt-2">
              <Badge variant="outline" className="bg-green-50 text-green-700">
                <Shield className="w-3 h-3 ml-1" />
                مدير
              </Badge>
              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                نشط
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>انضم في: يناير 2024</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <UserCircle className="w-4 h-4" />
              <span>آخر دخول: اليوم</span>
            </div>
          </CardContent>
        </Card>

        {/* معلومات الاتصال والتفاصيل */}
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>المعلومات الشخصية</CardTitle>
              <CardDescription>
                بياناتك الشخصية ومعلومات الاتصال
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? (
                <>
                  <Save className="w-4 h-4 ml-2" />
                  حفظ
                </>
              ) : (
                <>
                  <Edit className="w-4 h-4 ml-2" />
                  تعديل
                </>
              )}
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">الاسم الكامل</Label>
                <Input
                  id="fullName"
                  value="فقار"
                  disabled={!isEditing}
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">اسم المستخدم</Label>
                <Input
                  id="username"
                  value="فقار"
                  disabled={!isEditing}
                  className="text-right"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  البريد الإلكتروني
                </Label>
                <Input
                  id="email"
                  type="email"
                  value="admin@example.com"
                  disabled={!isEditing}
                  className="text-right"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  رقم الهاتف
                </Label>
                <Input
                  id="phone"
                  value="+964 770 123 4567"
                  disabled={!isEditing}
                  className="text-right"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                العنوان
              </Label>
              <Textarea
                id="address"
                value="بغداد، العراق"
                disabled={!isEditing}
                className="text-right resize-none"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الإحصائيات والنشاط */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">عدد مرات الدخول</CardTitle>
            <UserCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">247</div>
            <p className="text-xs text-muted-foreground">
              آخر دخول: منذ ساعة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">العمليات المنجزة</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,234</div>
            <p className="text-xs text-muted-foreground">
              +20% من الشهر الماضي
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المهام النشطة</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              5 مهام مكتملة اليوم
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">مستوى الصلاحية</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">مدير</div>
            <p className="text-xs text-muted-foreground">
              صلاحيات كاملة
            </p>
          </CardContent>
        </Card>
      </div>

      {/* إعدادات الأمان */}
      <Card>
        <CardHeader>
          <CardTitle>إعدادات الأمان</CardTitle>
          <CardDescription>
            إدارة كلمة المرور وإعدادات الأمان
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="text-sm font-medium">كلمة المرور</h4>
              <p className="text-xs text-muted-foreground">آخر تغيير: منذ 30 يوماً</p>
            </div>
            <Button variant="outline" size="sm">
              تغيير كلمة المرور
            </Button>
          </div>
          
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="text-sm font-medium">المصادقة الثنائية</h4>
              <p className="text-xs text-muted-foreground">حماية إضافية لحسابك</p>
            </div>
            <Button variant="outline" size="sm">
              تفعيل
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h4 className="text-sm font-medium">جلسات نشطة</h4>
              <p className="text-xs text-muted-foreground">عرض وإدارة جلساتك النشطة</p>
            </div>
            <Button variant="outline" size="sm">
              إدارة الجلسات
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
