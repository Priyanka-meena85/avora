"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { currencies, CurrencyCode } from "@/config/site";

interface ExchangeRates {
  base: "INR";
  rates: Record<string, number>;
  source: "live" | "fallback";
  updatedAt: string;
}

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  /** Converts an INR amount into the selected currency's numeric value. */
  convert: (amountInr: number) => number;
  /** Converts and formats an INR amount using the selected currency. */
  format: (amountInr: number) => string;
  /** Formats an amount that has already been converted (e.g. for animated counters). */
  formatConverted: (amount: number) => string;
  ratesLoaded: boolean;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

const STORAGE_KEY = "avora-currency";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): CurrencyCode {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored && currencies.some((c) => c.code === stored) ? (stored as CurrencyCode) : "INR";
}

function getServerSnapshot(): CurrencyCode {
  return "INR";
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const currency = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [rates, setRates] = useState<Record<string, number>>({ INR: 1 });
  const [ratesLoaded, setRatesLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/exchange-rates")
      .then((res) => res.json())
      .then((data: ExchangeRates) => {
        if (!cancelled) {
          setRates(data.rates);
          setRatesLoaded(true);
        }
      })
      .catch((error) => {
        console.error("[currency] failed to load exchange rates:", error);
        if (!cancelled) setRatesLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    window.localStorage.setItem(STORAGE_KEY, code);
    window.dispatchEvent(new Event("storage"));
  }, []);

  const convert = useCallback(
    (amountInr: number) => amountInr * (rates[currency] ?? 1),
    [currency, rates],
  );

  const formatConverted = useCallback(
    (amount: number) => {
      try {
        return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
          style: "currency",
          currency,
          maximumFractionDigits: currency === "INR" ? 0 : 2,
        }).format(amount);
      } catch {
        const meta = currencies.find((c) => c.code === currency);
        return `${meta?.symbol ?? currency} ${amount.toFixed(0)}`;
      }
    },
    [currency],
  );

  const format = useCallback(
    (amountInr: number) => formatConverted(convert(amountInr)),
    [convert, formatConverted],
  );

  const value = useMemo(
    () => ({ currency, setCurrency, convert, format, formatConverted, ratesLoaded }),
    [currency, setCurrency, convert, format, formatConverted, ratesLoaded],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used within a CurrencyProvider");
  return ctx;
}
