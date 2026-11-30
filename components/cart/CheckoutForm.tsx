"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createOrder,
  sendCheckoutOtp,
  shippingFeeFor,
  StorefrontError,
  verifyCheckoutOtp,
  type CheckoutData,
  type CheckoutPaymentMethod,
  type CreatedOrder,
  type ShippingMethod,
} from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { useI18n } from "@/components/I18nProvider";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/icons";
import type { MessageKey } from "@/lib/i18n/messages";
import type { CartItem } from "./CartProvider";

const WHATSAPP_ICON = "https://cdn-icons-png.flaticon.com/512/1384/1384055.png";
const PAY_CARD_ICON = "https://cdn-icons-png.flaticon.com/512/16174/16174514.png";
const PAY_CASH_ICON = "https://cdn-icons-png.flaticon.com/512/9400/9400233.png";
const OFFER_ICON = "https://cdn-icons-png.flaticon.com/512/3258/3258504.png";

function isElectronicPayment(method: Pick<CheckoutPaymentMethod, "id" | "type">) {
  return method.type === "electronic" || method.id === "lahza" || method.id === "paytabs";
}

function paymentMethodLabel(name: string) {
  return name
    .replace(/\s*[—–−\-:|]+\s*(Lahza|PayTabs)\b/gi, "")
    .replace(/\b(Lahza|PayTabs)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const CUSTOMER_KEY = "checkout-customer";
const OTP_KEY = "checkout-otp";
const TOKEN_TTL_MS = 30 * 60 * 1000;
const RESEND_WAIT_S = 60;

type DialCode = "970" | "972";

type CustomerDraft = {
  name: string;
  phone: string;
  address: string;
  dial?: DialCode;
};

type OtpDraft = {
  phone: string;
  token: string;
  at: number;
};

const OTP_ERROR_KEYS: Record<string, MessageKey> = {
  invalid_phone: "checkout.phoneInvalid",
  whatsapp_not_connected: "checkout.otpNotConnected",
  invalid_code: "checkout.otpInvalid",
  otp_invalid: "checkout.otpInvalid",
  otp_expired: "checkout.otpExpired",
  code_expired: "checkout.otpExpired",
  checkout_token_required: "checkout.otpRequired",
  checkout_token_invalid: "checkout.otpExpired",
  checkout_token_expired: "checkout.otpExpired",
  phone_mismatch: "checkout.otpPhoneMismatch",
  wait: "checkout.otpWait",
  resend_wait: "checkout.otpWait",
  too_many_attempts: "checkout.otpWait",
};

function readCustomer(): CustomerDraft {
  try {
    const raw = localStorage.getItem(CUSTOMER_KEY);
    if (!raw) return { name: "", phone: "", address: "", dial: "970" };
    const parsed = JSON.parse(raw) as Partial<CustomerDraft>;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      address: typeof parsed.address === "string" ? parsed.address : "",
      dial: parsed.dial === "972" ? "972" : "970",
    };
  } catch {
    return { name: "", phone: "", address: "", dial: "970" };
  }
}

// Each store verifies the phone on its own, so tokens are kept per store
const otpKey = (storeSlug: string) => `${OTP_KEY}:${storeSlug}`;

function readOtp(storeSlug: string): OtpDraft | null {
  try {
    const raw = sessionStorage.getItem(otpKey(storeSlug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OtpDraft>;
    if (
      typeof parsed.phone !== "string" ||
      typeof parsed.token !== "string" ||
      typeof parsed.at !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.at > TOKEN_TTL_MS) return null;
    return { phone: parsed.phone, token: parsed.token, at: parsed.at };
  } catch {
    return null;
  }
}

function writeOtp(storeSlug: string, phone: string, token: string) {
  try {
    sessionStorage.setItem(otpKey(storeSlug), JSON.stringify({ phone, token, at: Date.now() } satisfies OtpDraft));
  } catch {
    // ignore
  }
}

function clearOtp(storeSlug: string) {
  try {
    sessionStorage.removeItem(otpKey(storeSlug));
  } catch {
    // ignore
  }
}

function phoneDigits(value: string) {
  return value.replace(/\D/g, "");
}

function isDialCode(value: string): value is DialCode {
  return value === "970" || value === "972";
}

function localFromNational(national: string) {
  if (!national) return "";
  return national.startsWith("0") ? national : `0${national}`;
}

function splitPhone(raw: string, fallback: DialCode = "970"): { dial: DialCode; local: string } {
  let digits = phoneDigits(raw);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("972")) return { dial: "972", local: localFromNational(digits.slice(3)) };
  if (digits.startsWith("970")) return { dial: "970", local: localFromNational(digits.slice(3)) };
  return { dial: fallback, local: raw };
}

function toInternational(local: string, dial: DialCode) {
  let digits = phoneDigits(local);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("970") || digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `${dial}${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith("5")) return `${dial}${digits}`;
  return `${dial}${digits}`;
}

function isValidPhone(value: string) {
  const digits = phoneDigits(value);
  if (digits.startsWith("970") || digits.startsWith("972")) {
    return digits.length >= 12 && digits.length <= 15;
  }
  if (digits.startsWith("0")) return digits.length >= 9 && digits.length <= 11;
  return digits.length >= 9 && digits.length <= 15;
}

function friendlyOrderError(raw: string, fallback: string) {
  const trimmed = raw.trim();
  if (!trimmed || /^[a-z0-9_]+$/i.test(trimmed)) return fallback;
  return trimmed;
}

function checkoutErrorMessage(
  err: unknown,
  t: (key: MessageKey, vars?: Record<string, string | number>) => string,
  fallback: string,
) {
  if (err instanceof StorefrontError) {
    if (err.status === 409) return t("checkout.otpNotConnected");
    const key = OTP_ERROR_KEYS[err.code];
    if (key) return t(key);
    return friendlyOrderError(err.message, fallback);
  }
  const raw = err instanceof Error ? err.message : "";
  const key = OTP_ERROR_KEYS[raw];
  if (key) return t(key);
  return friendlyOrderError(raw, fallback);
}

export default function CheckoutForm({
  storeSlug,
  items,
  subtotal,
  originalSubtotal,
  savings,
  offerNote,
  checkout,
  onSuccess,
}: {
  /** The store this order goes to */
  storeSlug: string;
  items: CartItem[];
  subtotal: number;
  originalSubtotal?: number;
  savings?: number;
  offerNote?: string | null;
  checkout: CheckoutData;
  onSuccess: (order: CreatedOrder) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dial, setDial] = useState<DialCode>("970");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [shippingId, setShippingId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const otp = checkout.otp;
  const otpBlocked = Boolean(otp?.required && !otp.connected);
  const needsOtp = Boolean(otp?.required && otp.connected);
  const dialCodes = (otp?.dial_codes?.filter(isDialCode) ?? ["970", "972"]) as DialCode[];
  const showDialPicker = dialCodes.includes("970") && dialCodes.includes("972");

  useEffect(() => {
    const saved = readCustomer();
    const split = splitPhone(saved.phone, saved.dial ?? "970");
    setName(saved.name);
    setPhone(split.local);
    setDial(split.dial);
    setAddress(saved.address);
    const international = toInternational(split.local, split.dial);
    const draft = readOtp(storeSlug);
    if (draft && phoneDigits(draft.phone) === phoneDigits(international)) {
      setOtpToken(draft.token);
      setVerifiedPhone(draft.phone);
    }
  }, []);

  useEffect(() => {
    if (checkout.shipping_methods.length === 0) return;
    setShippingId((current) =>
      checkout.shipping_methods.some((method) => method.id === current)
        ? current
        : checkout.shipping_methods[0].id,
    );
  }, [checkout.shipping_methods]);

  useEffect(() => {
    if (checkout.payment_methods.length === 0) return;
    setPaymentId((current) =>
      checkout.payment_methods.some((method) => method.id === current)
        ? current
        : checkout.payment_methods[0].id,
    );
  }, [checkout.payment_methods]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const international = toInternational(phone, dial);
    const draft = readOtp(storeSlug);
    if (draft && phoneDigits(draft.phone) === phoneDigits(international)) {
      setOtpToken(draft.token);
      setVerifiedPhone(draft.phone);
    } else if (verifiedPhone && phoneDigits(verifiedPhone) !== phoneDigits(international)) {
      setOtpToken("");
      setVerifiedPhone("");
    }
    if (sentPhone && phoneDigits(sentPhone) !== phoneDigits(international)) {
      setSentPhone("");
      setOtpCode("");
    }
  }, [phone, dial, sentPhone, verifiedPhone]);

  const shipping = useMemo(
    () => checkout.shipping_methods.find((method) => method.id === shippingId) ?? null,
    [checkout.shipping_methods, shippingId],
  );
  const payment = useMemo(
    () => checkout.payment_methods.find((method) => method.id === paymentId) ?? null,
    [checkout.payment_methods, paymentId],
  );

  const shippingPrice = shippingFeeFor(shipping, subtotal, checkout.free_shipping);
  const grandTotal = subtotal + shippingPrice;
  const free = checkout.free_shipping;
  const remainingForFree =
    free?.enabled && subtotal < free.min_order ? free.min_order - subtotal : 0;

  const nameOk = name.trim().length >= 2;
  const phoneOk = isValidPhone(phone);
  const addressOk = address.trim().length >= 4;
  const internationalPhone = toInternational(phone, dial);
  const otpOk =
    !needsOtp || Boolean(otpToken && phoneDigits(verifiedPhone) === phoneDigits(internationalPhone));
  const canSubmit =
    Boolean(shipping) &&
    Boolean(payment) &&
    items.length > 0 &&
    !submitting &&
    !otpBlocked &&
    otpOk;

  async function sendCode() {
    if (!phoneOk || sendingOtp || cooldown > 0) return;
    setError(null);
    setSendingOtp(true);
    try {
      const normalized = toInternational(phone, dial);
      const data = await sendCheckoutOtp(storeSlug, normalized);
      setSentPhone(normalized);
      setOtpCode("");
      setOtpToken("");
      setVerifiedPhone("");
      clearOtp(storeSlug);
      const retry = data.retry_after;
      setCooldown(typeof retry === "number" && retry > 0 ? Math.round(retry) : RESEND_WAIT_S);
    } catch (err) {
      if (
        err instanceof StorefrontError &&
        (err.status === 429 || err.code === "wait" || err.code === "resend_wait")
      ) {
        setCooldown(RESEND_WAIT_S);
        setSentPhone((current) => current || toInternational(phone, dial));
      }
      setError(checkoutErrorMessage(err, t, t("checkout.otpSendError")));
    } finally {
      setSendingOtp(false);
    }
  }

  async function verifyCode(code: string) {
    if (verifyingOtp || code.length !== 6 || !phoneOk) return;
    setVerifyingOtp(true);
    setError(null);
    try {
      const normalized = toInternational(phone, dial);
      const token = await verifyCheckoutOtp(storeSlug, normalized, code);
      setOtpToken(token);
      setVerifiedPhone(normalized);
      writeOtp(storeSlug, normalized, token);
    } catch (err) {
      setOtpToken("");
      setVerifiedPhone("");
      clearOtp(storeSlug);
      setError(checkoutErrorMessage(err, t, t("checkout.otpInvalid")));
    } finally {
      setVerifyingOtp(false);
    }
  }

  function onOtpCodeChange(value: string) {
    const next = value.replace(/\D/g, "").slice(0, 6);
    setOtpCode(next);
    if (next.length === 6) void verifyCode(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!nameOk || !phoneOk || !addressOk || !shipping || !payment || !canSubmit) {
      if (needsOtp && !otpOk) setError(t("checkout.otpRequired"));
      if (otpBlocked) setError(t("checkout.otpNotConnected"));
      return;
    }

    const customer: CustomerDraft = {
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      dial,
    };
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
    } catch {
      // ignore
    }

    setSubmitting(true);
    try {
      const order = await createOrder(storeSlug, {
        customer_name: customer.name,
        customer_phone: needsOtp ? verifiedPhone : internationalPhone,
        address: customer.address,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        shipping_method_id: shipping.id,
        payment_method: payment.id,
        custom_total: subtotal,
        ...(offerNote ? { offer_note: offerNote } : {}),
        ...(needsOtp ? { checkout_token: otpToken } : {}),
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.price,
          ...(item.selected_variants && Object.keys(item.selected_variants).length
            ? { selected_variants: item.selected_variants }
            : {}),
        })),
      });
      clearOtp(storeSlug);
      onSuccess(order);
    } catch (err) {
      setError(checkoutErrorMessage(err, t, t("checkout.error")));
      setSubmitting(false);
    }
  }

  if (!checkout.shipping_methods.length || !checkout.payment_methods.length) {
    return <p className="cart-drawer__note">{t("checkout.unavailable")}</p>;
  }

  const sendLabel = sendingOtp
    ? t("checkout.otpSending")
    : cooldown > 0
      ? t("checkout.otpResendIn", { n: cooldown })
      : sentPhone
        ? t("checkout.otpResend")
        : t("checkout.otpSend");

  return (
    <form className="checkout-form" onSubmit={submit} noValidate>
      <label className="checkout-field">
        <span>{t("checkout.name")}</span>
        <input
          type="text"
          name="customer_name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("checkout.namePlaceholder")}
          required
        />
        {touched && !nameOk && <em>{t("checkout.required")}</em>}
      </label>

      <div className="checkout-field">
        <span>{t("checkout.phone")}</span>
        <div className="checkout-phone-row" dir="ltr">
          {showDialPicker && (
            <select
              className="checkout-dial"
              name="phone_dial"
              value={dial}
              aria-label={t("checkout.dialCode")}
              onChange={(e) => setDial(e.target.value === "972" ? "972" : "970")}
            >
              <option value="970">+970</option>
              <option value="972">+972</option>
            </select>
          )}
          <input
            type="tel"
            name="customer_phone"
            autoComplete="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => {
              const next = e.target.value;
              const digits = phoneDigits(next);
              if (digits.startsWith("972") && digits.length >= 12) {
                setDial("972");
                setPhone(localFromNational(digits.slice(3)));
                return;
              }
              if (digits.startsWith("970") && digits.length >= 12) {
                setDial("970");
                setPhone(localFromNational(digits.slice(3)));
                return;
              }
              setPhone(next);
            }}
            placeholder={t("checkout.phonePlaceholder")}
            required
          />
        </div>
        {touched && !phoneOk && <em>{t("checkout.phoneInvalid")}</em>}
        {needsOtp && otpOk && (
          <span className="checkout-otp__verified">
            <CheckCircleIcon size={18} />
            {t("checkout.otpVerified")}
          </span>
        )}
        {needsOtp && !otpOk && (
          <>
            <span className="checkout-hint checkout-otp__hint">{t("checkout.otpHint")}</span>
            <button
              type="button"
              className="buy-btn buy-btn--whatsapp checkout-otp__send"
              onClick={() => void sendCode()}
              disabled={!phoneOk || sendingOtp || cooldown > 0}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={WHATSAPP_ICON} alt="" width={22} height={22} className="checkout-otp__icon" />
              {sendLabel}
            </button>
          </>
        )}
      </div>

      {needsOtp && sentPhone && !otpOk && (
        <div className="checkout-field">
          <span>{t("checkout.otpCode")}</span>
          <input
            className="checkout-otp__code"
            type="text"
            name="otp_code"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            maxLength={6}
            value={otpCode}
            onChange={(e) => onOtpCodeChange(e.target.value)}
            placeholder={t("checkout.otpCodePlaceholder")}
            disabled={verifyingOtp}
          />
          {verifyingOtp && <span className="checkout-hint">{t("checkout.otpVerifying")}</span>}
        </div>
      )}

      <label className="checkout-field">
        <span>{t("checkout.address")}</span>
        <textarea
          name="address"
          autoComplete="street-address"
          rows={3}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={t("checkout.addressPlaceholder")}
          required
        />
        {touched && !addressOk && <em>{t("checkout.required")}</em>}
      </label>

      <label className="checkout-field">
        <span>{t("checkout.notes")}</span>
        <textarea
          name="notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("checkout.notesPlaceholder")}
        />
      </label>

      <fieldset className="checkout-fieldset">
        <legend>{t("checkout.shipping")}</legend>
        <div className="checkout-options">
          {checkout.shipping_methods.map((method) => (
            <ShippingOption
              key={method.id}
              method={method}
              checked={shippingId === method.id}
              price={shippingFeeFor(method, subtotal, checkout.free_shipping)}
              onSelect={() => setShippingId(method.id)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="checkout-fieldset">
        <legend>{t("checkout.payment")}</legend>
        <div className="checkout-options">
          {checkout.payment_methods.map((method) => {
            const electronic = isElectronicPayment(method);
            return (
              <label
                key={method.id}
                className={`checkout-option${paymentId === method.id ? " checkout-option--on" : ""}`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value={method.id}
                  checked={paymentId === method.id}
                  onChange={() => setPaymentId(method.id)}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={electronic ? PAY_CARD_ICON : PAY_CASH_ICON}
                  alt=""
                  width={electronic ? 52 : 36}
                  height={36}
                  className={`checkout-option__icon${electronic ? " checkout-option__icon--card" : " checkout-option__icon--cash"}`}
                />
                <span className="checkout-option__body">
                  <strong>{paymentMethodLabel(method.name)}</strong>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {free?.enabled &&
        (remainingForFree > 0 ? (
          <p className="checkout-hint">
            {t("checkout.freeShippingHint", { amount: formatPrice(remainingForFree) })}
          </p>
        ) : (
          <p className="checkout-hint checkout-hint--ok">{t("checkout.freeShippingUnlocked")}</p>
        ))}

      {offerNote && (
        <p className="checkout-hint checkout-hint--ok checkout-offer-note">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={OFFER_ICON} alt="" width={18} height={18} />
          {offerNote}
        </p>
      )}

      <dl className="checkout-totals">
        {savings != null && savings > 0 && originalSubtotal != null && (
          <div>
            <dt>{t("cart.beforeSavings")}</dt>
            <dd>
              <del>{formatPrice(originalSubtotal)}</del>
            </dd>
          </div>
        )}
        {savings != null && savings > 0 && (
          <div className="checkout-totals__saved">
            <dt>{t("cart.savedLabel")}</dt>
            <dd>{formatPrice(savings)}</dd>
          </div>
        )}
        <div>
          <dt>{t("checkout.subtotal")}</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>{t("checkout.shippingFee")}</dt>
          <dd>{shippingPrice === 0 ? t("checkout.freeShipping") : formatPrice(shippingPrice)}</dd>
        </div>
        <div className="checkout-totals__grand">
          <dt>{t("cart.total")}</dt>
          <dd>{formatPrice(grandTotal)}</dd>
        </div>
      </dl>

      {otpBlocked && <p className="checkout-error">{t("checkout.otpNotConnected")}</p>}
      {error && <p className="checkout-error">{error}</p>}

      <button type="submit" className="btn btn--primary checkout-submit" disabled={!canSubmit}>
        <ShieldCheckIcon size={20} />
        {submitting
          ? t("checkout.submitting")
          : payment?.type === "electronic"
            ? t("checkout.payNow")
            : t("checkout.submit")}
      </button>
    </form>
  );
}

function ShippingOption({
  method,
  checked,
  price,
  onSelect,
}: {
  method: ShippingMethod;
  checked: boolean;
  price: number;
  onSelect: () => void;
}) {
  const { t } = useI18n();
  return (
    <label className={`checkout-option${checked ? " checkout-option--on" : ""}`}>
      <input
        type="radio"
        name="shipping_method_id"
        value={method.id}
        checked={checked}
        onChange={onSelect}
      />
      <span className="checkout-option__body">
        <strong>{method.name}</strong>
        {method.description && <span>{method.description}</span>}
        {method.estimated_days != null && method.estimated_days > 0 && (
          <span>{t("checkout.days", { n: method.estimated_days })}</span>
        )}
      </span>
      <span className="checkout-option__price">
        {price === 0 ? t("checkout.freeShipping") : formatPrice(price)}
      </span>
    </label>
  );
}
