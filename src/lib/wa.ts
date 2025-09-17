// Lightweight WhatsApp sending via Infobip REST API (no SDK)
// Environment variables required:
//   INFOBIP_API_KEY
//   INFOBIP_BASE_URL   e.g., https://{sub}.api.infobip.com (no trailing slash)
//   INFOBIP_WHATSAPP_FROM  e.g., +123...

export type SendWaResult = {
  to: string;
  sid?: string;
  status: 'sent' | 'failed';
  error?: any;
};

function getEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

async function sendViaInfobip(toE164: string, body: string): Promise<SendWaResult> {
  const apiKey = getEnv('INFOBIP_API_KEY');
  const baseUrl = getEnv('INFOBIP_BASE_URL').replace(/\/$/, '');
  const fromNumber = getEnv('INFOBIP_WHATSAPP_FROM'); // e.g., +123...

  const url = `${baseUrl}/whatsapp/1/message/text`;
  const payload = {
    from: fromNumber,
    to: toE164,
    content: { text: body },
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `App ${apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const rawText = await resp.text();
  let json: any = {};
  try { json = rawText ? JSON.parse(rawText) : {}; } catch {}
  if (!resp.ok) return { to: toE164, status: 'failed', error: { status: resp.status, statusText: resp.statusText, body: json || rawText } };
  // Interpret provider status if available
  const statusObj = json?.messages?.[0]?.status;
  const sid = json?.messages?.[0]?.messageId || json?.messageId || undefined;
  const groupName = statusObj?.groupName || statusObj?.name || '';
  if (groupName && !['PENDING', 'ACCEPTED', 'OK', 'SENT'].includes(String(groupName).toUpperCase())) {
    return { to: toE164, status: 'failed', error: { providerStatus: statusObj, body: json } };
  }
  return { to: toE164, status: 'sent', sid };
}

export async function sendWhatsAppMessage(to: string, body: string): Promise<SendWaResult> {
  // Infobip only
  return sendViaInfobip(to, body);
}

// --- SMS helpers via Infobip ---
export type SendSmsResult = {
  to: string;
  sid?: string;
  status: 'sent' | 'failed';
  error?: any;
};

async function sendSmsViaInfobip(toE164: string, body: string): Promise<SendSmsResult> {
  const apiKey = getEnv('INFOBIP_API_KEY');
  const baseUrl = getEnv('INFOBIP_BASE_URL').replace(/\/$/, '');
  const fromNumber = process.env.INFOBIP_SMS_FROM || '';

  const url = `${baseUrl}/sms/2/text/single`;
  const basePayload: any = { to: toE164, text: body };
  // Allow omitting 'from' when not configured or set to 'auto'
  const payload = (!fromNumber || fromNumber.toLowerCase() === 'auto')
    ? basePayload
    : { ...basePayload, from: fromNumber };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `App ${apiKey}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const rawText = await resp.text();
  let json: any = {};
  try { json = rawText ? JSON.parse(rawText) : {}; } catch {}
  if (!resp.ok) return { to: toE164, status: 'failed', error: { status: resp.status, statusText: resp.statusText, body: json || rawText } };
  const statusObj = json?.messages?.[0]?.status;
  const sid = json?.messages?.[0]?.messageId || json?.messageId || undefined;
  const groupName = statusObj?.groupName || statusObj?.name || '';
  if (groupName && !['PENDING', 'ACCEPTED', 'OK', 'SENT'].includes(String(groupName).toUpperCase())) {
    return { to: toE164, status: 'failed', error: { providerStatus: statusObj, body: json } };
  }
  return { to: toE164, status: 'sent', sid };
}

export async function sendBatchSms(
  recipients: string[],
  body: string,
  opts?: { concurrency?: number; throttleMs?: number }
): Promise<SendSmsResult[]> {
  const results: SendSmsResult[] = [];
  const throttle = opts?.throttleMs ?? 100;
  const concurrency = opts?.concurrency ?? 5;

  let index = 0;
  async function worker() {
    while (index < recipients.length) {
      const i = index++;
      const to = recipients[i];
      try {
        const r = await sendSmsViaInfobip(to, body);
        results.push(r);
      } catch (e) {
        results.push({ to, status: 'failed', error: e });
      }
      if (throttle > 0) await new Promise((res) => setTimeout(res, throttle));
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, recipients.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export async function sendBatchWhatsApp(
  recipients: string[],
  body: string,
  opts?: { concurrency?: number; throttleMs?: number }
): Promise<SendWaResult[]> {
  const results: SendWaResult[] = [];
  const throttle = opts?.throttleMs ?? 100; // 10 msg/sec default
  const concurrency = opts?.concurrency ?? 5;

  let index = 0;
  async function worker() {
    while (index < recipients.length) {
      const i = index++;
      const to = recipients[i];
      try {
        const r = await sendWhatsAppMessage(to, body);
        results.push(r);
      } catch (e) {
        results.push({ to, status: 'failed', error: e });
      }
      if (throttle > 0) await new Promise((res) => setTimeout(res, throttle));
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, recipients.length) }, () => worker());
  await Promise.all(workers);
  return results;
}
