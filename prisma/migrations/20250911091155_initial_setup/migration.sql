-- CreateTable
CREATE TABLE "leaders" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "full_name" TEXT NOT NULL,
    "residence" TEXT,
    "phone" TEXT,
    "workplace" TEXT,
    "center_info" TEXT,
    "station_number" TEXT,
    "votes_count" INTEGER NOT NULL DEFAULT 0,
    "avatar" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "last_interaction_at" DATETIME
);

-- CreateTable
CREATE TABLE "persons" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "leader_name" TEXT,
    "leader_id" INTEGER,
    "full_name" TEXT NOT NULL,
    "residence" TEXT,
    "phone" TEXT,
    "workplace" TEXT,
    "center_info" TEXT,
    "station_number" TEXT,
    "votes_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "last_interaction_at" DATETIME,
    CONSTRAINT "persons_leader_id_fkey" FOREIGN KEY ("leader_id") REFERENCES "leaders" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "messages" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sender_id" TEXT NOT NULL,
    "recipient" TEXT,
    "type" TEXT NOT NULL DEFAULT 'info',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reports" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "report_type" TEXT NOT NULL,
    "filters" TEXT,
    "data" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reports_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "setting_key" TEXT NOT NULL,
    "setting_value" TEXT NOT NULL,
    "description" TEXT,
    "updated_by" TEXT NOT NULL,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "system_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "description" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_role_fkey" FOREIGN KEY ("role") REFERENCES "Role" ("name") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Role" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" INTEGER NOT NULL,
    "permissionId" INTEGER NOT NULL,

    PRIMARY KEY ("roleId", "permissionId"),
    CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InfobipEvent" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventType" TEXT NOT NULL,
    "messageId" TEXT,
    "externalId" TEXT,
    "payload" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CacheEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cacheKey" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SessionLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "sessionId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "idx_leaders_full_name" ON "leaders"("full_name");

-- CreateIndex
CREATE INDEX "idx_leaders_phone" ON "leaders"("phone");

-- CreateIndex
CREATE INDEX "idx_leaders_station_number" ON "leaders"("station_number");

-- CreateIndex
CREATE INDEX "idx_leaders_votes_count" ON "leaders"("votes_count");

-- CreateIndex
CREATE INDEX "idx_leaders_created_at" ON "leaders"("created_at");

-- CreateIndex
CREATE INDEX "idx_leaders_votes_created" ON "leaders"("votes_count", "created_at");

-- CreateIndex
CREATE INDEX "idx_leaders_station_votes" ON "leaders"("station_number", "votes_count");

-- CreateIndex
CREATE INDEX "idx_persons_leader_name" ON "persons"("leader_name");

-- CreateIndex
CREATE INDEX "idx_persons_leader_id" ON "persons"("leader_id");

-- CreateIndex
CREATE INDEX "idx_persons_full_name" ON "persons"("full_name");

-- CreateIndex
CREATE INDEX "idx_persons_phone" ON "persons"("phone");

-- CreateIndex
CREATE INDEX "idx_persons_station_number" ON "persons"("station_number");

-- CreateIndex
CREATE INDEX "idx_persons_created_at" ON "persons"("created_at");

-- CreateIndex
CREATE INDEX "idx_persons_votes_count" ON "persons"("votes_count");

-- CreateIndex
CREATE INDEX "idx_persons_leader_station" ON "persons"("leader_name", "station_number");

-- CreateIndex
CREATE INDEX "idx_persons_leader_votes" ON "persons"("leader_name", "votes_count");

-- CreateIndex
CREATE INDEX "idx_persons_station_votes" ON "persons"("station_number", "votes_count");

-- CreateIndex
CREATE INDEX "idx_persons_created_leader" ON "persons"("created_at", "leader_name");

-- CreateIndex
CREATE INDEX "idx_messages_sender" ON "messages"("sender_id");

-- CreateIndex
CREATE INDEX "idx_messages_recipient" ON "messages"("recipient");

-- CreateIndex
CREATE INDEX "idx_messages_created" ON "messages"("created_at");

-- CreateIndex
CREATE INDEX "idx_messages_read" ON "messages"("is_read");

-- CreateIndex
CREATE INDEX "idx_messages_type" ON "messages"("type");

-- CreateIndex
CREATE INDEX "idx_reports_creator" ON "reports"("created_by");

-- CreateIndex
CREATE INDEX "idx_reports_type" ON "reports"("report_type");

-- CreateIndex
CREATE INDEX "idx_reports_created" ON "reports"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_setting_key_key" ON "system_settings"("setting_key");

-- CreateIndex
CREATE INDEX "idx_settings_key" ON "system_settings"("setting_key");

-- CreateIndex
CREATE INDEX "idx_settings_updater" ON "system_settings"("updated_by");

-- CreateIndex
CREATE INDEX "idx_activity_user" ON "activity_logs"("user_id");

-- CreateIndex
CREATE INDEX "idx_activity_action" ON "activity_logs"("action");

-- CreateIndex
CREATE INDEX "idx_activity_target_type" ON "activity_logs"("target_type");

-- CreateIndex
CREATE INDEX "idx_activity_created" ON "activity_logs"("created_at");

-- CreateIndex
CREATE INDEX "idx_activity_user_created" ON "activity_logs"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "idx_user_username" ON "User"("username");

-- CreateIndex
CREATE INDEX "idx_user_role" ON "User"("role");

-- CreateIndex
CREATE INDEX "idx_user_active" ON "User"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE INDEX "idx_role_name" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_name_key" ON "Permission"("name");

-- CreateIndex
CREATE INDEX "idx_permission_name" ON "Permission"("name");

-- CreateIndex
CREATE INDEX "idx_role_permission_roleId" ON "RolePermission"("roleId");

-- CreateIndex
CREATE INDEX "idx_role_permission_permissionId" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE INDEX "idx_infobip_event_type" ON "InfobipEvent"("eventType");

-- CreateIndex
CREATE INDEX "idx_infobip_message_id" ON "InfobipEvent"("messageId");

-- CreateIndex
CREATE INDEX "idx_infobip_timestamp" ON "InfobipEvent"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "CacheEntry_cacheKey_key" ON "CacheEntry"("cacheKey");

-- CreateIndex
CREATE INDEX "idx_cache_key" ON "CacheEntry"("cacheKey");

-- CreateIndex
CREATE INDEX "idx_cache_expires" ON "CacheEntry"("expiresAt");

-- CreateIndex
CREATE INDEX "idx_session_user" ON "SessionLog"("userId");

-- CreateIndex
CREATE INDEX "idx_session_id" ON "SessionLog"("sessionId");

-- CreateIndex
CREATE INDEX "idx_session_timestamp" ON "SessionLog"("timestamp");

-- CreateIndex
CREATE INDEX "idx_session_action" ON "SessionLog"("action");
