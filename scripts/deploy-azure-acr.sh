#!/usr/bin/env bash
set -euo pipefail

# سكربت نشر صورة جديدة إلى Azure Container Registry وتحديث Azure Web App
# الاستخدام:
#   TAG=v1.19.1 RG_NAME=my-resource-group ./scripts/deploy-azure-acr.sh
# أو مرّر المتغيرات داخل السطر
# المتغيرات المطلوبة:
#   TAG            وسم الصورة (مثال v1.19.1 أو 20250901-<commit>)
#   RG_NAME        اسم الـ Resource Group
# المتغيرات الاختيارية:
#   APP_NAME       اسم الـ Web App (افتراضي end-admin-app-1754695871)
#   ACR_NAME       اسم الـ ACR بدون الدومين (افتراضي endacr1754695871)
#   DOCKERFILE     المسار (افتراضي ./Dockerfile)
#   BUILD_ARGS     سطر build args إضافي إن لزم (مثال: BUILD_ARGS="--build-arg NODE_ENV=production")
#   LOCAL_TAG      افتراضي = $TAG
#
# مثال:
#   TAG=20250901-$(git rev-parse --short HEAD) RG_NAME=end-prod-rg ./scripts/deploy-azure-acr.sh

: "${TAG?يرجى تحديد TAG مثلا v1.19.1}" || exit 1
: "${RG_NAME?يرجى تحديد RG_NAME}" || exit 1

APP_NAME=${APP_NAME:-end-admin-app-1754695871}
ACR_NAME=${ACR_NAME:-endacr1754695871}
DOCKERFILE=${DOCKERFILE:-Dockerfile}
LOCAL_TAG=${LOCAL_TAG:-$TAG}
IMG_LOCAL=admin-app:${LOCAL_TAG}
IMG_REMOTE=${ACR_NAME}.azurecr.io/admin-app:${TAG}

echo "🚀 بدء عملية النشر"
echo "📌 APP_NAME    = ${APP_NAME}"
echo "📌 RG_NAME     = ${RG_NAME}"
echo "📌 ACR_NAME    = ${ACR_NAME}"
echo "📌 TAG         = ${TAG}"
echo "📦 Local Image = ${IMG_LOCAL}"
echo "🌐 Remote Image= ${IMG_REMOTE}"

if ! command -v az &>/dev/null; then
  echo "❌ Azure CLI غير مثبت"; exit 1
fi
if ! command -v docker &>/dev/null; then
  echo "❌ Docker غير مثبت"; exit 1
fi

# 1) تسجيل دخول Azure (يتخطى لو أنت مسجل)
echo "🔐 التحقق من تسجيل الدخول Azure..."
az account show >/dev/null 2>&1 || az login >/dev/null

# 2) بناء الصورة
echo "🏗️  بناء الصورة المحلية..."
# Allow BUILD_ARGS to include --build-arg DATABASE_URL=... when needed
docker build -f ${DOCKERFILE} -t ${IMG_LOCAL} ${BUILD_ARGS:-} .

# 3) وسم للصعود
echo "🏷️  وسم الصورة للصعود إلى ACR..."
docker tag ${IMG_LOCAL} ${IMG_REMOTE}

# 4) تسجيل الدخول إلى ACR
echo "🔑 تسجيل الدخول إلى ACR..."
az acr login --name ${ACR_NAME}

# 5) دفع الصورة
echo "📤 دفع الصورة إلى ACR..."
docker push ${IMG_REMOTE}

# 6) ربط Web App بالصورة الجديدة
echo "🛠️  تحديث إعدادات Web App لاستخدام الصورة: ${IMG_REMOTE}"
az webapp config container set \
  --name ${APP_NAME} \
  --resource-group ${RG_NAME} \
  --docker-custom-image-name ${IMG_REMOTE}

# 7) إعادة التشغيل (ضمان التحميل)
echo "🔄 إعادة تشغيل Web App..."
az webapp restart --name ${APP_NAME} --resource-group ${RG_NAME}

# 8) انتظار بسيط ثم فحص /api/health
sleep 8
echo "🩺 فحص صحة التطبيق..."
HEALTH_URL="https://${APP_NAME}.azurewebsites.net/api/health"
if curl -fsSL --max-time 15 "$HEALTH_URL" >/dev/null; then
  echo "✅ Health OK (${HEALTH_URL})"
else
  echo "⚠️ لم ينجح فحص الصحة الآن، راجع السجلات: az webapp log tail --name ${APP_NAME} --resource-group ${RG_NAME}" >&2
fi

echo "🎉 اكتمل النشر. الصورة المستخدمة الآن: ${IMG_REMOTE}"
echo "📜 نصيحة: احتفظ بالـ TAG للمراجعة / الرجوع لو لزم"
