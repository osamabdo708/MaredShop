"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

type Parts = { days: number; hours: number; minutes: number; seconds: number };

function partsUntil(target: number, now: number): Parts | null {
  const diff = target - now;
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

// Counts down to the offer's end, or to its start if it hasn't begun yet.
// Renders nothing until mounted so server and client markup match.
export default function OfferCountdown({
  startsAt,
  endsAt,
  variant = "default",
}: {
  startsAt: string | null;
  endsAt: string | null;
  variant?: "default" | "light";
}) {
  const { t } = useI18n();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const start = startsAt ? Date.parse(startsAt) : null;
  const end = endsAt ? Date.parse(endsAt) : null;
  if (start == null && end == null) return null;

  const className = `countdown countdown--${variant}`;

  if (now == null) {
    return <div className={`${className} countdown--loading`} aria-hidden />;
  }

  const upcoming = start != null && start > now;
  const target = upcoming ? start : end;
  if (target == null) return null;

  const parts = partsUntil(target, now);
  if (!parts) {
    return (
      <div className={className}>
        <span className="countdown__label">{t("countdown.ended")}</span>
      </div>
    );
  }

  const units: [number, string][] = [
    [parts.days, t("countdown.days")],
    [parts.hours, t("countdown.hours")],
    [parts.minutes, t("countdown.minutes")],
    [parts.seconds, t("countdown.seconds")],
  ];

  return (
    <div className={className} role="timer">
      <span className="countdown__label">{upcoming ? t("countdown.startsIn") : t("countdown.endsIn")}</span>
      <div className="countdown__units">
        {units.map(([value, label]) => (
          <span key={label} className="countdown__unit">
            <span className="countdown__value">{pad(value)}</span>
            <span className="countdown__name">{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
