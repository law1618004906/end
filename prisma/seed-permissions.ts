import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();

async function seedPermissions() {
  console.log('Seeding roles and permissions...');

  // Define roles
  const roles = [
    { name: 'الجذر', description: 'آدمن جذري للنظام (محجوز لمالك النظام)' },
    { name: 'مدير', description: 'مسؤول بصلاحيات كاملة' },
    { name: 'محرر', description: 'يمكنه إنشاء وتحرير المحتوى' },
    { name: 'قارئ', description: 'يمكنه عرض المحتوى فقط' },
  ];

  // Define permissions
  const permissions = [
    { name: 'individuals.read', description: 'View individuals data' },
    { name: 'individuals.create', description: 'Create new individuals' },
    { name: 'individuals.edit', description: 'Edit existing individuals' },
    { name: 'individuals.delete', description: 'Delete individuals' },
    { name: 'leaders.read', description: 'View leaders data' },
    { name: 'leaders.create', description: 'Create new leaders' },
    { name: 'leaders.edit', description: 'Edit existing leaders' },
    { name: 'leaders.delete', description: 'Delete leaders' },
    { name: 'messages.send', description: 'Send messages to individuals/leaders' },
    { name: 'reports.read', description: 'View reports' },
    { name: 'reports.create', description: 'Create new reports' },
    { name: 'users.read', description: 'View user accounts' },
    { name: 'users.create', description: 'Create new user accounts' },
    { name: 'users.edit', description: 'Edit existing user accounts' },
    { name: 'users.delete', description: 'Delete user accounts' },
    { name: 'settings.manage', description: 'Manage system settings' },
    { name: 'activity_logs.read', description: 'View activity logs' },
    // Additional fine-grained permissions
    { name: 'users.resetPassword', description: 'Reset user passwords' },
    { name: 'users.export', description: 'Export user list' },
    { name: 'roles.manage', description: 'Manage roles and permissions' },
    { name: 'permissions.manage', description: 'Manage permissions' },
    { name: 'reports.export', description: 'Export reports' },
    { name: 'data.import', description: 'Import data' },
    { name: 'data.normalize', description: 'Normalize imported data' },
    { name: 'cache.manage', description: 'Manage cache entries' },
    { name: 'session_logs.read', description: 'Read session logs' },
  ];

  // Upsert roles
  for (const roleData of roles) {
    await db.role.upsert({
      where: { name: roleData.name },
      update: { description: roleData.description },
      create: roleData,
    });
    console.log(`✅ Upserted role: ${roleData.name}`);
  }

  // Upsert permissions
  for (const permissionData of permissions) {
    await db.permission.upsert({
      where: { name: permissionData.name },
      update: { description: permissionData.description },
      create: permissionData,
    });
    console.log(`✅ Upserted permission: ${permissionData.name}`);
  }

  // Assign permissions to roles
  const rootRole = await db.role.findUnique({ where: { name: 'الجذر' } });
  const adminRole = await db.role.findUnique({ where: { name: 'مدير' } });
  const editorRole = await db.role.findUnique({ where: { name: 'محرر' } });
  const viewerRole = await db.role.findUnique({ where: { name: 'قارئ' } });

  const allPermissions = await db.permission.findMany();

  if (adminRole) {
    for (const perm of allPermissions) {
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: perm.id },
      });
    }
    console.log('✅ All permissions assigned to ADMIN role');
  }

  if (rootRole) {
    for (const perm of allPermissions) {
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: rootRole.id, permissionId: perm.id } },
        update: {},
        create: { roleId: rootRole.id, permissionId: perm.id },
      });
    }
    console.log('✅ All permissions assigned to ROOT role');
  }

  if (editorRole) {
    const editorPermissions = [
      'individuals.read', 'individuals.create', 'individuals.edit',
      'leaders.read', 'leaders.create', 'leaders.edit',
      'messages.send',
      'reports.read', 'reports.create',
    ];
    for (const permName of editorPermissions) {
      const perm = allPermissions.find(p => p.name === permName);
      if (perm) {
        await db.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: editorRole.id, permissionId: perm.id } },
          update: {},
          create: { roleId: editorRole.id, permissionId: perm.id },
        });
      }
    }
    console.log('✅ Editor permissions assigned to EDITOR role');
  }

  if (viewerRole) {
    const viewerPermissions = [
      'individuals.read',
      'leaders.read',
      'reports.read',
      'activity_logs.read',
    ];
    for (const permName of viewerPermissions) {
      const perm = allPermissions.find(p => p.name === permName);
      if (perm) {
        await db.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: viewerRole.id, permissionId: perm.id } },
          update: {},
          create: { roleId: viewerRole.id, permissionId: perm.id },
        });
      }
    }
    console.log('✅ Viewer permissions assigned to VIEWER role');
  }

  console.log('Seeding roles and permissions complete.');
}

seedPermissions()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
