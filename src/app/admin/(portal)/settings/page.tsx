"use client";

import React, { useEffect, useState } from "react";
import { Save, ShieldCheck, Loader2, CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [website, setWebsite] = useState({
    siteName: "VOTE METER",
    tagline: "जनता का मूड, जनता की आवाज़!",
    contactEmail: "contact@votemeter.in",
    contactPhone: "",
    contactAddress: "Shimla, Himachal Pradesh, India",
    disclaimerHi: "",
    disclaimerEn: "",
    announcementBanner: "",
    maintenanceMode: false,
  });
  const [poll, setPoll] = useState({
    defaultPollDurationDays: 180,
    maxVotesPerIpPerHour: 60,
    maxSuggestionsPerDay: 10,
    enableCaptcha: false,
    requireConsent: true,
  });

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [totpMsg, setTotpMsg] = useState<string | null>(null);
  const [resettingVotes, setResettingVotes] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPwd(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/admin/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_credentials",
          newEmail: adminEmail,
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdMsg({ type: "success", text: data.message || "एडमिन ईमेल व पासवर्ड अपडेट हो गया है!" });
        if (data.email) setAdminEmail(data.email);
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setPwdMsg({ type: "error", text: data.error || "अपडेट नहीं हो सका।" });
      }
    } catch {
      setPwdMsg({ type: "error", text: "नेटवर्क त्रुटि हुई।" });
    } finally {
      setChangingPwd(false);
    }
  }

  async function handleResetAllVotes() {
    const ok = window.confirm(
      "क्या आप वाकई सभी 68 विधानसभाओं, मुख्यमंत्री पोल और 2027 सरकार पोल के सभी वोट 0 (रीसेट) करना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।"
    );
    if (!ok) return;
    setResettingVotes(true);
    setResetMsg(null);
    try {
      const res = await fetch("/api/admin/reset-votes", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setResetMsg(data.message || "सभी वोट 0 (रीसेट) कर दिए गए हैं।");
      } else {
        setResetMsg(data.error || "वोट रीसेट नहीं हो सके।");
      }
    } catch {
      setResetMsg("नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।");
    } finally {
      setResettingVotes(false);
    }
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/settings").then((r) => r.json()),
      fetch("/api/admin/auth/me").then((r) => r.json()),
    ]).then(([sData, meData]) => {
      if (sData.website) {
        setWebsite({
          ...sData.website,
          contactPhone: sData.website.contactPhone ?? "",
          announcementBanner: sData.website.announcementBanner ?? "",
        });
      }
      if (sData.poll) setPoll(sData.poll);
      if (meData.user) {
        setTwoFactorEnabled(Boolean(meData.user.twoFactorEnabled));
        if (meData.user.email) setAdminEmail(meData.user.email);
      }
      setLoading(false);
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        website: {
          ...website,
          contactPhone: website.contactPhone || null,
          announcementBanner: website.announcementBanner || null,
        },
        poll: {
          defaultPollDurationDays: Number(poll.defaultPollDurationDays),
          maxVotesPerIpPerHour: Number(poll.maxVotesPerIpPerHour),
          maxSuggestionsPerDay: Number(poll.maxSuggestionsPerDay),
          enableCaptcha: poll.enableCaptcha,
          requireConsent: poll.requireConsent,
        },
      }),
    });
    setSaving(false);
    if (res.ok) setSavedMsg("Settings updated successfully.");
  }

  async function start2FA() {
    const res = await fetch("/api/admin/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup_2fa" }),
    });
    const data = await res.json();
    if (res.ok) setTotpSetup(data);
  }

  async function confirm2FA() {
    if (!totpSetup) return;
    const res = await fetch("/api/admin/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable_2fa", secret: totpSetup.secret, code: totpCode }),
    });
    const data = await res.json();
    if (res.ok) {
      setTwoFactorEnabled(true);
      setTotpSetup(null);
      setTotpCode("");
      setTotpMsg("Two-Factor Authentication enabled!");
    } else {
      setTotpMsg(data.error || "Invalid code");
    }
  }

  async function disable2FA() {
    await fetch("/api/admin/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable_2fa" }),
    });
    setTwoFactorEnabled(false);
    setTotpMsg("Two-Factor Authentication disabled.");
  }

  if (loading) return <div className="py-10 text-center text-sm text-slate-400">Loading settings...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1B3B]">Website & Poll Settings</h1>
        <p className="text-sm text-slate-500">Configure site details, disclaimers, rate limits, CAPTCHA, and 2FA security.</p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs">
          <h2 className="text-base font-extrabold text-[#0B1B3B]">Website Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="font-bold text-slate-700">Site Name</label>
              <input
                value={website.siteName}
                onChange={(e) => setWebsite({ ...website, siteName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Tagline</label>
              <input
                value={website.tagline}
                onChange={(e) => setWebsite({ ...website, tagline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Contact Email</label>
              <input
                type="email"
                value={website.contactEmail}
                onChange={(e) => setWebsite({ ...website, contactEmail: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Contact Address</label>
              <input
                value={website.contactAddress}
                onChange={(e) => setWebsite({ ...website, contactAddress: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="font-bold text-slate-700">Legal Disclaimer (Hindi)</label>
            <textarea
              rows={2}
              value={website.disclaimerHi}
              onChange={(e) => setWebsite({ ...website, disclaimerHi: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs">
          <h2 className="text-base font-extrabold text-[#0B1B3B]">Poll Security & Rate Limits</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="font-bold text-slate-700">Max Votes / IP / Hour</label>
              <input
                type="number"
                value={poll.maxVotesPerIpPerHour}
                onChange={(e) => setPoll({ ...poll, maxVotesPerIpPerHour: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Max Suggestions / IP / Day</label>
              <input
                type="number"
                value={poll.maxSuggestionsPerDay}
                onChange={(e) => setPoll({ ...poll, maxSuggestionsPerDay: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700">Default Poll Duration (Days)</label>
              <input
                type="number"
                value={poll.defaultPollDurationDays}
                onChange={(e) => setPoll({ ...poll, defaultPollDurationDays: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 font-bold text-slate-700">
            <input
              type="checkbox"
              checked={poll.enableCaptcha}
              onChange={(e) => setPoll({ ...poll, enableCaptcha: e.target.checked })}
            />
            Require Cloudflare Turnstile CAPTCHA on votes & suggestions (requires TURNSTILE_SECRET_KEY)
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-6 py-3 text-xs font-bold text-white hover:bg-blue-700"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
      </form>

      {/* Admin 2FA Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-[#0B1B3B]">
              Two-Factor Authentication (TOTP 2FA)
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              twoFactorEnabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {twoFactorEnabled ? "Enabled" : "Not Enabled"}
          </span>
        </div>

        {totpMsg && <p className="text-xs font-bold text-blue-700">{totpMsg}</p>}

        {!twoFactorEnabled && !totpSetup && (
          <button
            type="button"
            onClick={start2FA}
            className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            Setup Authenticator App (2FA)
          </button>
        )}

        {totpSetup && (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-xs">
            <p className="font-bold text-slate-800">
              Add this secret to Google Authenticator / Authy:
            </p>
            <code className="block rounded-lg bg-white p-2.5 font-mono text-sm font-bold text-[#0B1B3B] border border-slate-200">
              {totpSetup.secret}
            </code>
            <div className="flex gap-2">
              <input
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={confirm2FA}
                className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
              >
                Verify & Enable
              </button>
            </div>
          </div>
        )}

        {twoFactorEnabled && (
          <button
            type="button"
            onClick={disable2FA}
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            Disable 2FA
          </button>
        )}
      </div>

      {/* Change Admin Login Email (Username) & Password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs"
      >
        <div>
          <h2 className="text-base font-extrabold text-[#0B1B3B]">
            एडमिन लॉगिन ईमेल व पासवर्ड बदलें (Change Admin Email & Password)
          </h2>
          <p className="mt-0.5 text-slate-500">
            अपना एडमिन लॉगिन ईमेल (Username) या पासवर्ड सुरक्षित रूप से अपडेट करें।
          </p>
        </div>

        {pwdMsg && (
          <div
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              pwdMsg.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {pwdMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="font-bold text-slate-700">एडमिन ईमेल (Login Username)</label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="ktventertainment6@gmail.com"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700">वर्तमान पासवर्ड (Current Password) *</label>
            <div className="relative mt-1">
              <input
                type={showCurrentPwd ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="वर्तमान पासवर्ड डालें"
                className="w-full rounded-xl border border-slate-200 py-2 pl-3 pr-9 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPwd((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showCurrentPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="font-bold text-slate-700">नया पासवर्ड (वैकल्पिक / Optional)</label>
            <div className="relative mt-1">
              <input
                type={showNewPwd ? "text" : "password"}
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="नया पासवर्ड (खाली छोड़ सकते हैं)"
                className="w-full rounded-xl border border-slate-200 py-2 pl-3 pr-9 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={changingPwd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
        >
          {changingPwd ? "अपडेट हो रहा है..." : "लॉगिन विवरण सेव करें"}
        </button>
      </form>

      {/* Danger Zone: Reset All Votes for Fresh Voting */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 shadow-sm space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-rose-800">
            सभी वोट रीसेट करें (Reset All Votes to 0)
          </h2>
          <p className="mt-1 text-xs text-rose-700/80">
            फ्रेश वोटिंग शुरू करने के लिए सभी 68 विधानसभाओं, मुख्यमंत्री पसंद (CM 2027), 2027 सरकार पोल और डिवाइस वोटिंग रिकॉर्ड्स को 0 पर रीसेट करें। (उम्मीदवार, पंचायतें और सेटिंग्स सुरक्षित रहेंगी।)
          </p>
        </div>

        {resetMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            {resetMsg}
          </div>
        )}

        <button
          type="button"
          disabled={resettingVotes}
          onClick={handleResetAllVotes}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
        >
          {resettingVotes ? "रीसेट हो रहा है..." : "सभी वोट 0 (रीसेट) करें"}
        </button>
      </div>
    </div>
  );
}
