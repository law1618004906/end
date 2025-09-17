---
description: Repository Information Overview
alwaysApply: true
---

# Next.js Admin Dashboard Information

## Summary
نظام إدارة متكامل مبني بتقنية Next.js مع واجهة مستخدم عربية. يوفر النظام إدارة للقادة والأفراد مع إمكانيات تتبع الأصوات وإنشاء التقارير وإدارة المستخدمين.

## Structure
- **src/**: المكونات الرئيسية للتطبيق (app, components, hooks, lib)
- **prisma/**: تعريفات قاعدة البيانات ومخططات Prisma
- **public/**: الملفات الثابتة والخطوط
- **scripts/**: نصوص برمجية للنشر والتهيئة
- **.next/**: مخرجات البناء لـ Next.js

## Language & Runtime
**Language**: TypeScript/JavaScript
**Version**: TypeScript 5.x
**Runtime**: Node.js 20.x
**Framework**: Next.js 15.5.0
**Build System**: npm
**Package Manager**: npm

## Dependencies
**Main Dependencies**:
- next: ^15.5.0
- react: ^19.0.0
- react-dom: ^19.0.0
- @prisma/client: ^6.13.0
- socket.io: ^4.8.1
- next-auth: ^4.24.11
- zod: ^4.0.2
- tailwindcss: ^4
- @radix-ui/react-*: (مكونات واجهة المستخدم)
- recharts: ^2.15.4 (رسوم بيانية)

**Development Dependencies**:
- typescript: ^5
- eslint: ^9
- jest: ^30.0.5
- nodemon: ^3.1.10
- @testing-library/react: ^16.3.0

## Build & Installation
```bash
# تثبيت التبعيات
npm install --legacy-peer-deps

# إنشاء عميل Prisma
npx prisma generate

# بناء التطبيق
npm run build

# تشغيل التطبيق
npm run start
```

## Docker
**Dockerfile**: Dockerfile
**Image**: admin-app:prod
**Configuration**: بناء متعدد المراحل (multi-stage build) مع Node.js 20
**Compose**: docker-compose.prod.yml, docker-compose.azure.yml

## Database
**Type**: SQLite (Prisma ORM)
**Schema**: prisma/schema.prisma
**Models**: 
- leaders: إدارة القادة
- persons: إدارة الأفراد
- messages: نظام الرسائل
- User: إدارة المستخدمين والأدوار
- Role/Permission: نظام الصلاحيات

## Main Entry Points
**Server**: server.ts (خادم مخصص مع Socket.IO)
**App**: src/app/page.tsx (الصفحة الرئيسية)
**API Routes**: src/app/api/* (نقاط نهاية API)

## Features
- نظام إدارة القادة والأفراد
- تتبع الأصوات والإحصائيات
- نظام الرسائل والإشعارات
- إدارة المستخدمين والصلاحيات
- واجهة مستخدم عربية متكاملة
- اتصال مباشر باستخدام Socket.IO
- تصدير البيانات (Excel)
- رسوم بيانية وإحصائيات