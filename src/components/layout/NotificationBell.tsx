"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, MessageSquareReply, Vote } from "lucide-react";
import { formatISTDateTime } from "@/lib/utils";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      const list = data.notifications || [];

      // Trigger native browser notification for newly arrived unread items (e.g. Candidate Reply)
      if (
        initializedRef.current &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        for (const n of list) {
          if (!n.isRead && !seenIdsRef.current.has(n.id)) {
            new Notification(n.title, {
              body: n.message,
            });
          }
        }
      }

      for (const n of list) seenIdsRef.current.add(n.id);
      initializedRef.current = true;
      setItems(list);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore network glitches
    }
  }

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 25000);
    const onRefresh = () => fetchNotifications();
    window.addEventListener("vm-notifications-updated", onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("vm-notifications-updated", onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          if (!open) fetchNotifications();
        }}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
        aria-label="Notifications"
        title="नोटिफिकेशन (Notifications)"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-xs font-extrabold text-[#0B1B3B]">नोटिफिकेशन (Notifications)</p>
                <p className="text-[10px] text-slate-500">वोट अपडेट और उम्मीदवारों के जवाब</p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  सभी पढ़ें
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {items.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  अभी कोई नोटिफिकेशन नहीं है। वोट देने या किसी प्रीमियम उम्मीदवार से सवाल पूछने पर आपको यहाँ अपडेट मिलेंगे।
                </div>
              ) : (
                items.map((n) => (
                  <Link
                    key={n.id}
                    href={n.linkUrl || "/"}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-3 transition hover:bg-slate-50 ${
                      !n.isRead ? "bg-blue-50/50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          n.type === "QUESTION_ANSWERED"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {n.type === "QUESTION_ANSWERED" ? (
                          <MessageSquareReply className="h-3.5 w-3.5" />
                        ) : (
                          <Vote className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{n.message}</p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatISTDateTime(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
