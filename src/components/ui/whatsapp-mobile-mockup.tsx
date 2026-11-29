"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #23322 (Great UI Mobile Mockup by saurabh-2607)
 * Migrated to motion/react, zero external images, authentic bilingual Egyptian Arabic / English WhatsApp AI Bot demo.
 */

interface ChatMessage {
  id: number;
  text: string;
  isBot: boolean;
  timestamp: string;
}

const AR_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    text: "السلام عليكم، عايز 2 وجبة كريسبي سبايسي وواحد بطاطس كبير على مدينة نصر",
    isBot: false,
    timestamp: "10:11 م",
  },
  {
    id: 2,
    text: "أهلاً بك! تم تجهيز طلبك:\n• 2× وجبة كريسبي سبايسي (360 ج)\n• 1× بطاطس كبير (55 ج)\n• توصيل مدينة نصر (35 ج)\nالإجمالي: 450 ج.م — نأكد الطلب؟",
    isBot: true,
    timestamp: "10:11 م",
  },
  {
    id: 3,
    text: "تمام أكّد، شارع عباس العقاد عمارة 14",
    isBot: false,
    timestamp: "10:12 م",
  },
  {
    id: 4,
    text: "تم تأكيد طلبك برقم #482 ووصل لشاشة المطبخ الآن. وقت الوصول المتوقع: 25 دقيقة.",
    isBot: true,
    timestamp: "10:12 م",
  },
];

const EN_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    text: "Hi! Can I order 2 spicy crispy meals and 1 large fries to Nasr City?",
    isBot: false,
    timestamp: "10:11 PM",
  },
  {
    id: 2,
    text: "Got it! Here is your verified total:\n• 2x Spicy Crispy Meal (360 EGP)\n• 1x Large Fries (55 EGP)\n• Nasr City Delivery (35 EGP)\nTotal: 450 EGP — confirm order?",
    isBot: true,
    timestamp: "10:11 PM",
  },
  {
    id: 3,
    text: "Yes confirm, Abbas El-Akkad St, Bldg 14",
    isBot: false,
    timestamp: "10:12 PM",
  },
  {
    id: 4,
    text: "Confirmed! Ticket #482 is live on the kitchen board. Estimated delivery: 25 mins.",
    isBot: true,
    timestamp: "10:12 PM",
  },
];

export function WhatsAppBotMockup({ className }: { className?: string }) {
  const { locale, dir } = useLanguage();
  const [cycle, setCycle] = useState(0);
  return (
    <WhatsAppBotMockupInner
      key={`${locale}-${cycle}`}
      locale={locale}
      dir={dir}
      cycle={cycle}
      onReplay={() => setCycle((c) => c + 1)}
      className={className}
    />
  );
}

function WhatsAppBotMockupInner({
  locale,
  dir,
  cycle,
  onReplay,
  className,
}: {
  locale: "ar" | "en";
  dir: "rtl" | "ltr";
  cycle: number;
  onReplay: () => void;
  className?: string;
}) {
  const messages = locale === "ar" ? AR_MESSAGES : EN_MESSAGES;
  const [visibleCount, setVisibleCount] = useState(1);
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    let active = true;
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    later(1100, () => {
      if (!active) return;
      setTyping(false);
      setVisibleCount(2);
    });
    later(2500, () => {
      if (!active) return;
      setVisibleCount(3);
      setTyping(true);
    });
    later(3700, () => {
      if (!active) return;
      setTyping(false);
      setVisibleCount(4);
    });

    return () => {
      active = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const shown = messages.slice(0, visibleCount);

  return (
    <div dir={dir} className={cn("flex flex-col items-center", className)}>
      <div className="mb-3 flex w-full max-w-[300px] items-center justify-between">
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "بوت واتساب ذكي" : "WHATSAPP AI AGENT"}
          </p>
          <h3 className="text-base font-semibold text-foreground">
            {locale === "ar" ? "يفهم العميل ويسجّل الطلب" : "Natural Dialect to POS"}
          </h3>
        </div>
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3" />
          <span>{locale === "ar" ? "إعادة" : "Replay"}</span>
        </button>
      </div>

      {/* Smartphone Chassis */}
      <div className="relative mx-auto flex h-[500px] w-full max-w-[295px] flex-col overflow-hidden rounded-[38px] border-4 border-neutral-800 bg-neutral-900 p-2 dark:border-neutral-700">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[28px] bg-[#efeae2] text-neutral-900 dark:bg-[#0b141a] dark:text-neutral-100">
          {/* Status bar */}
          <div
            dir="ltr"
            className="flex shrink-0 items-center justify-between bg-[#075e54] px-4 pt-2 pb-1 text-[10px] font-semibold text-white dark:bg-[#111b21]"
          >
            <span>10:12</span>
            <span className="font-mono">5G · 98%</span>
          </div>

          {/* WhatsApp Header */}
          <div className="flex shrink-0 items-center justify-between bg-[#075e54] px-3 py-2 text-white dark:bg-[#111b21]">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                7
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-semibold">
                  {locale === "ar" ? "مساعد حلول الذكي" : "7lol AI Order Bot"}
                </span>
                <span className="text-[10px] text-emerald-200">
                  {typing
                    ? locale === "ar"
                      ? "يكتب الآن..."
                      : "typing..."
                    : locale === "ar"
                      ? "متصل · يرد فوراً"
                      : "online · instant reply"}
                </span>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex min-h-0 flex-1 flex-col justify-end space-y-2 overflow-y-auto p-2.5">
            <AnimatePresence initial={false}>
              {shown.map((msg) => (
                <motion.div
                  key={`${cycle}-${locale}-${msg.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={cn("flex flex-col", msg.isBot ? "items-start" : "items-end")}
                >
                  <div
                    className={cn(
                      "max-w-[88%] rounded-xl px-2.5 py-1.5 text-[11px] leading-relaxed whitespace-pre-line",
                      msg.isBot
                        ? "bg-white text-neutral-900 dark:bg-[#202c33] dark:text-neutral-100"
                        : "bg-[#dcf8c6] text-neutral-900 dark:bg-[#005c4b] dark:text-neutral-100",
                    )}
                  >
                    <p>{msg.text}</p>
                    <span className="mt-1 block text-end text-[9px] opacity-60">{msg.timestamp}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {typing && (
              <div className="w-fit rounded-xl bg-white px-3 py-1.5 text-[10px] font-medium text-emerald-700 dark:bg-[#202c33] dark:text-emerald-400">
                {locale === "ar" ? "جاري فحص المنيو وحساب الفاتورة..." : "Checking live catalog & total..."}
              </div>
            )}
          </div>

          {/* Composer bar */}
          <div className="flex shrink-0 items-center gap-2 bg-[#f0f2f5] px-2.5 py-2 dark:bg-[#111b21]">
            <div className="flex-1 rounded-full bg-white px-3 py-1.5 text-[11px] text-neutral-400 dark:bg-[#2a3942]">
              {locale === "ar" ? "اكتب رسالتك..." : "Type a message..."}
            </div>
            <div className="flex size-7 items-center justify-center rounded-full bg-[#00a884] text-[10px] font-bold text-white">
              ✓
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WhatsAppBotMockup;
