"use client";

export const dynamic = 'force-dynamic'

import React, { useEffect, useMemo, useState } from "react";
import { normalizeIraqiPhone } from "../../lib/phone";

type Scope = "person" | "leader" | "persons" | "leaders" | "all";

export default function MessagesPage() {
  const [scope, setScope] = useState<Scope>("person");
  const [title, setTitle] = useState<string>("رسالة من مدير التطبيق");
  const [body, setBody] = useState<string>("");

  // inputs depending on scope
  const [phone, setPhone] = useState<string>(""); // for person
  const [leaderId, setLeaderId] = useState<string>(""); // for leader
  const [leaderPhone, setLeaderPhone] = useState<string>(""); // display leader phone if exists
  const [personIds, setPersonIds] = useState<string>(""); // comma separated
  const [leaderIds, setLeaderIds] = useState<string>(""); // comma separated
  const [extraPhones, setExtraPhones] = useState<string>(""); // optional, comma separated

  // dropdown data
  const [individuals, setIndividuals] = useState<Array<{ id: number; full_name: string; phone: string | null }>>([]);
  const [leaders, setLeaders] = useState<Array<{ id: number; full_name: string; phone: string | null }>>([]);
  const [loadingLists, setLoadingLists] = useState<boolean>(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // fetch dropdown data on mount
  useEffect(() => {
    let cancelled = false;
    async function loadLists() {
      try {
        setLoadingLists(true);
        const [indRes, leadRes] = await Promise.all([
          fetch(`/api/individuals?pageSize=100&sortBy=id&sortDir=desc`),
          fetch(`/api/leaders`),
        ]);
        const [indJson, leadJson] = await Promise.all([indRes.json(), leadRes.json()]);
        if (!cancelled) {
          const inds = Array.isArray(indJson?.data) ? indJson.data : [];
          const simpleInds = inds.map((p: any) => ({ id: p.id, full_name: p.full_name, phone: p.phone ?? null }));
          setIndividuals(simpleInds);

          const leads = Array.isArray(leadJson?.data) ? leadJson.data : [];
          const simpleLeads = leads.map((l: any) => ({ id: l.id, full_name: l.full_name, phone: l.phone ?? null }));
          setLeaders(simpleLeads);
        }
      } catch (e) {
        // تجاهل الخطأ في تحميل القوائم كي لا يمنع الإرسال اليدوي
        console.warn("Failed to load dropdown lists", e);
      } finally {
        if (!cancelled) setLoadingLists(false);
      }
    }
    loadLists();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute a primary recipient for starting a WA chat (person/leader only)
  const primaryRecipient = useMemo(() => {
    if (scope === "person") return normalizeIraqiPhone(phone) || "";
    if (scope === "leader") return leaderPhone || "";
    return "";
  }, [scope, phone, leaderPhone]);

  const waChatUrl = useMemo(() => {
    if (!primaryRecipient) return "";
    const noPlus = primaryRecipient.replace(/^\+/, "");
    const text = encodeURIComponent("مرحبا");
    return `https://wa.me/${noPlus}?text=${text}`;
  }, [primaryRecipient]);

  const canSend = useMemo(() => {
    if (!body.trim()) return false;
    switch (scope) {
      case "person":
        return !!phone.trim();
      case "leader":
        return !!leaderId.trim();
      case "persons":
        return !!personIds.trim() || !!extraPhones.trim();
      case "leaders":
        return !!leaderIds.trim();
      case "all":
        return true;
      default:
        return false;
    }
  }, [scope, body, phone, leaderId, personIds, leaderIds, extraPhones]);

  async function onSend() {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const payload: any = { scope, title, body };
      if (scope === "person") payload.phone = phone.trim();
      if (scope === "leader") payload.leaderId = Number(leaderId);
      if (scope === "persons") {
        payload.personIds = personIds
          .split(/[,\n]/)
          .map((s) => Number(s.trim()))
          .filter(Boolean);
        payload.phones = extraPhones
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (scope === "leaders") {
        payload.leaderIds = leaderIds
          .split(/[,\n]/)
          .map((s) => Number(s.trim()))
          .filter(Boolean);
      }

      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "فشل الإرسال");
      setResult(json);
    } catch (e: any) {
      setError(e?.message || "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <h1 className="text-2xl font-bold">لوحة الرسائل</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <label className="block text-sm font-medium">النطاق</label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
            className="w-full rounded border p-2 bg-background"
          >
            <option value="person">فرد واحد</option>
            <option value="leader">قائد واحد</option>
            <option value="persons">مجموعة أفراد</option>
            <option value="leaders">مجموعة قادة</option>
            <option value="all">الكل</option>
          </select>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium">عنوان الرسالة</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded border p-2 bg-background"
            placeholder="رسالة من مدير التطبيق"
          />
        </div>
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-medium">نص الرسالة</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded border p-2 min-h-[120px] bg-background"
          placeholder="اكتب نص الرسالة هنا"
        />
      </div>

      {scope === "person" && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">رقم الهاتف (عراقي)</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <select
              disabled={loadingLists}
              onChange={(e) => {
                const val = e.target.value;
                const sel = individuals.find((p) => String(p.id) === val);
                if (sel) {
                  // عند الاختيار: املأ رقم الهاتف إن وجد (منسقًا)
                  if (sel.phone) {
                    const formatted = normalizeIraqiPhone(sel.phone) || sel.phone;
                    setPhone(formatted);
                  }
                }
              }}
              className="w-full rounded border p-2 bg-background"
              defaultValue=""
            >
              <option value="" disabled>
                {loadingLists ? "جاري تحميل الأفراد..." : "اختر فردًا (اختياري)"}
              </option>
              {individuals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} {p.phone ? `— ${normalizeIraqiPhone(p.phone) || p.phone}` : "— لا رقم"}
                </option>
              ))}
            </select>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => {
                const formatted = normalizeIraqiPhone(phone);
                if (formatted) setPhone(formatted);
              }}
              className="w-full rounded border p-2 bg-background"
              dir="ltr"
              placeholder="07XXXXXXXX"
            />
          </div>
        </div>
      )}

      {scope === "leader" && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">القائد</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <select
              disabled={loadingLists}
              value={leaderId}
              onChange={(e) => {
                const val = e.target.value;
                setLeaderId(val);
                const sel = leaders.find((l) => String(l.id) === val);
                const formatted = sel?.phone ? normalizeIraqiPhone(sel.phone) || sel.phone : "";
                setLeaderPhone(formatted);
              }}
              className="w-full rounded border p-2 bg-background"
            >
              <option value="" disabled>
                {loadingLists ? "جاري تحميل القادة..." : "اختر قائدًا"}
              </option>
              {leaders.map((l) => (
                <option key={l.id} value={String(l.id)}>
                  {l.full_name} {l.phone ? `— ${normalizeIraqiPhone(l.phone) || l.phone}` : "— لم يتم اضافه رقم الهاتف بعد"}
                </option>
              ))}
            </select>
            <input
              value={leaderPhone || ""}
              readOnly
              className="w-full rounded border p-2 bg-background"
              dir="ltr"
              placeholder="لم يتم اضافه رقم الهاتف بعد"
            />
          </div>
        </div>
      )}

      {scope === "persons" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <label className="block text-sm font-medium">IDs الأفراد (مفصولة بفواصل أو أسطر)</label>
            <textarea
              value={personIds}
              onChange={(e) => setPersonIds(e.target.value)}
              className="w-full rounded border p-2 min-h-[100px] bg-background"
            />
          </div>
          <div className="space-y-3">
            <label className="block text-sm font-medium">أرقام إضافية (اختياري, مفصولة بفواصل/أسطر)</label>
            <textarea
              value={extraPhones}
              onChange={(e) => setExtraPhones(e.target.value)}
              className="w-full rounded border p-2 min-h-[100px] bg-background"
            />
          </div>
        </div>
      )}

      {scope === "leaders" && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">IDs القادة (مفصولة بفواصل أو أسطر)</label>
          <textarea
            value={leaderIds}
            onChange={(e) => setLeaderIds(e.target.value)}
            className="w-full rounded border p-2 min-h-[100px] bg-background"
          />
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={onSend}
          disabled={!canSend || loading}
          className="rounded bg-primary text-primary-foreground px-4 py-2 disabled:opacity-50"
        >
          {loading ? "جارٍ الإرسال..." : "إرسال الآن"}
        </button>
        {primaryRecipient && waChatUrl && (
          <a
            href={waChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded border px-3 py-2 text-sm hover:bg-accent"
          >
            بدء محادثة واتساب
          </a>
        )}
        {!canSend && <span className="text-sm text-muted-foreground">أكمل الحقول المطلوبة حسب النطاق</span>}
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {result && (
        <pre className="rounded border bg-muted p-3 overflow-auto text-xs">
{JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}
