"use client";

import * as React from "react";
import {
  formatCurrency as formatCurrencyUtil,
  formatBudgetRange as formatBudgetRangeUtil,
  convertCurrency,
  getCurrencySymbol,
  CURRENCIES,
  DEFAULT_EXCHANGE_RATES,
  type FormatCurrencyOptions,
} from "@/lib/currency";

interface CurrencyContextType {
  currency: string;
  symbol: string;
  rates: Record<string, number>;
  setCurrency: (currency: string) => void;
  convert: (amount: number | string | null | undefined, from?: string, to?: string) => number;
  formatCurrency: (
    amount: number | string | null | undefined,
    options?: FormatCurrencyOptions & { currency?: string }
  ) => string;
  formatBudgetRange: (
    min: number | string | null | undefined,
    max: number | string | null | undefined,
    fromCurrency?: string,
    options?: { showOriginal?: boolean }
  ) => string;
}

const CurrencyContext = React.createContext<CurrencyContextType>({
  currency: "USD",
  symbol: "$",
  rates: DEFAULT_EXCHANGE_RATES,
  setCurrency: () => {},
  convert: (amount, from, to) => convertCurrency(amount, from || "USD", to || "USD", DEFAULT_EXCHANGE_RATES),
  formatCurrency: (amount, options) =>
    formatCurrencyUtil(amount, options?.currency || options?.toCurrency || "USD", {
      fromCurrency: options?.fromCurrency || "USD",
      rates: DEFAULT_EXCHANGE_RATES,
      ...options,
    }),
  formatBudgetRange: (min, max, fromCurrency, options) =>
    formatBudgetRangeUtil(min, max, fromCurrency || "USD", "USD", DEFAULT_EXCHANGE_RATES, options),
});

export function CurrencyProvider({
  children,
  initialCurrency = "USD",
}: {
  children: React.ReactNode;
  initialCurrency?: string;
}) {
  const [currency, setCurrencyState] = React.useState<string>(initialCurrency || "USD");
  const [rates, setRates] = React.useState<Record<string, number>>(DEFAULT_EXCHANGE_RATES);

  // Background fetch of latest live exchange rates with fallback
  React.useEffect(() => {
    let isMounted = true;
    async function loadRates() {
      try {
        const res = await fetch("/api/currency/rates");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data && data.rates) {
            setRates((prev) => ({ ...prev, ...data.rates }));
          }
        }
      } catch {
        // Fallback rates already set
      }
    }
    loadRates();
    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (initialCurrency) {
      setCurrencyState(initialCurrency);
    }
  }, [initialCurrency]);

  const setCurrency = React.useCallback((newCurrency: string) => {
    setCurrencyState(newCurrency);
  }, []);

  const symbol = React.useMemo(() => getCurrencySymbol(currency), [currency]);

  const convert = React.useCallback(
    (amount: number | string | null | undefined, from?: string, to?: string) => {
      return convertCurrency(amount, from || "USD", to || currency, rates);
    },
    [currency, rates]
  );

  const formatCurrency = React.useCallback(
    (
      amount: number | string | null | undefined,
      options?: FormatCurrencyOptions & { currency?: string }
    ) => {
      const activeCurrency = options?.currency || options?.toCurrency || currency || "USD";
      return formatCurrencyUtil(amount, activeCurrency, {
        rates,
        fromCurrency: options?.fromCurrency || "USD",
        ...options,
      });
    },
    [currency, rates]
  );

  const formatBudgetRange = React.useCallback(
    (
      min: number | string | null | undefined,
      max: number | string | null | undefined,
      fromCurrency?: string,
      options?: { showOriginal?: boolean }
    ) => {
      return formatBudgetRangeUtil(
        min,
        max,
        fromCurrency || "USD",
        currency,
        rates,
        options
      );
    },
    [currency, rates]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        symbol,
        rates,
        setCurrency,
        convert,
        formatCurrency,
        formatBudgetRange,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = React.useContext(CurrencyContext);
  if (!context) {
    return {
      currency: "USD",
      symbol: "$",
      rates: DEFAULT_EXCHANGE_RATES,
      setCurrency: () => {},
      convert: (amount: any, from?: string, to?: string) =>
        convertCurrency(amount, from || "USD", to || "USD", DEFAULT_EXCHANGE_RATES),
      formatCurrency: (amount: any, options?: any) =>
        formatCurrencyUtil(amount, options?.currency || options?.toCurrency || "USD", {
          fromCurrency: options?.fromCurrency || "USD",
          rates: DEFAULT_EXCHANGE_RATES,
          ...options,
        }),
      formatBudgetRange: (min: any, max: any, fromCurrency?: string, options?: any) =>
        formatBudgetRangeUtil(min, max, fromCurrency || "USD", "USD", DEFAULT_EXCHANGE_RATES, options),
    };
  }
  return context;
}
