#!/bin/bash

echo "🧹 تنظيف الكاش وإعادة بناء المشروع..."

# حذف الملفات المؤقتة
rm -rf .next
rm -rf node_modules/.cache

# إعادة تثبيت الاعتماديات
echo "📦 إعادة تثبيت الحزم..."
npm ci || npm install

# إعادة بناء المشروع
echo "🏗️ إعادة بناء المشروع..."
npm run build

# تشغيل التطبيق
echo "🚀 تشغيل التطبيق..."
npm run dev
