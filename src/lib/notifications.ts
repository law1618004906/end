export type NotificationPayload = {
  userId: string | number | null;
  title: string;
  body?: string | null;
  actor?: string | null;
};

// Create a notification using the provided prisma-like client.
// dbClient is typed as any to avoid coupling to a specific generated PrismaClient type here.
export async function createNotification(dbClient: any, payload: NotificationPayload) {
  if (!dbClient) return;
  const { userId, title, body } = payload || {};
  if (!userId) return;
  try {
    await dbClient.notification.create({
      data: {
        userId: String(userId),
        title: title || 'تنبيه جديد',
        body: body ?? null,
        actor: payload.actor ?? null,
      },
    });
  } catch (e) {
    try {
      console.warn('createNotification failed:', String((e as any).message || e));
    } catch {}
  }
}

export default createNotification;
