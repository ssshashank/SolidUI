import { createSignal, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";

export interface OTPStatus {
  expiresInSeconds: number;
  resendInSeconds: number;
  validitySeconds: number;
}

export interface CreateOTPCountdownOptions {
  fetchStatus: () => Promise<OTPStatus | null>;
  disabled?: () => boolean;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Drives paired OTP expiry and resend-cooldown timers seeded from `fetchStatus` and synced on tab focus.
 */
export function createOTPCountdown(options: CreateOTPCountdownOptions) {
  const [expiresIn, setExpiresIn] = createSignal<number>(0);
  const [resendIn, setResendIn] = createSignal<number>(0);
  const [validitySeconds, setValiditySeconds] = createSignal<number>(0);
  const [isLoading, setLoading] = createSignal<boolean>(true);
  const [isSettled, setSettled] = createSignal<boolean>(false);

  const seed = (status: OTPStatus) => {
    setExpiresIn(Math.max(0, Math.floor(status.expiresInSeconds)));
    setResendIn(Math.max(0, Math.floor(status.resendInSeconds)));
    setValiditySeconds(Math.max(0, Math.floor(status.validitySeconds)));
  };

  const refresh = async (): Promise<OTPStatus | null> => {
    if (options.disabled?.()) {
      setLoading(false);
      return null;
    }

    try {
      const status = await options.fetchStatus();
      if (status) seed(status);
      return status;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  };

  onSettled(() => {
    void refresh();

    const ticker = setInterval(() => {
      setExpiresIn((value) => (value > 0 ? value - 1 : 0));
      setResendIn((value) => (value > 0 ? value - 1 : 0));
    }, 1000);

    if (isServer) return () => clearInterval(ticker);

    const onVisible = () => {
      if (document.visibilityState === "visible" && !isSettled()) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(ticker);
      document.removeEventListener("visibilitychange", onVisible);
    };
  });

  return {
    expiresIn,
    resendIn,
    validitySeconds,
    isLoading,
    isSettled,
    markSettled: () => setSettled(true),
    isExpired: () => !isLoading() && !isSettled() && expiresIn() <= 0,
    canResend: () => !isLoading() && resendIn() <= 0,
    expiresInLabel: () => formatDuration(expiresIn()),
    resendInLabel: () => formatDuration(resendIn()),
    progress: () => {
      const total = validitySeconds();
      return total > 0 ? Math.min(1, Math.max(0, expiresIn() / total)) : 0;
    },
    refresh,
    seed,
  };
}
