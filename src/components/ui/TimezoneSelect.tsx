"use client";

import * as React from "react";
import { Search, Globe, Check, ChevronDown, Sparkles, X } from "lucide-react";
import { getAllTimezoneOptions, normalizeToIanaTimezone, TimezoneOption } from "@/lib/timezone";
import { cn } from "@/lib/utils";

interface TimezoneSelectProps {
  value: string;
  onChange: (iana: string, isManual?: boolean) => void;
  detectedTimezone?: string;
  detectedLocation?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  name?: string;
}

export function TimezoneSelect({
  value,
  onChange,
  detectedTimezone,
  detectedLocation,
  disabled = false,
  className,
  id = "timezone-select",
  name = "timezone",
}: TimezoneSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const allOptions = React.useMemo(() => getAllTimezoneOptions(), []);

  // Normalize current selected value to canonical IANA format
  const normalizedValue = React.useMemo(() => {
    return normalizeToIanaTimezone(value);
  }, [value]);

  const selectedOption = React.useMemo(() => {
    return allOptions.find((opt) => opt.iana === normalizedValue) || {
      iana: normalizedValue,
      label: `${normalizedValue} (Selected)`,
      city: normalizedValue.split("/")[1]?.replace(/_/g, " ") || normalizedValue,
      country: normalizedValue.split("/")[0] || "Global",
      offset: "UTC",
      rawOffsetMinutes: 0,
      abbreviation: "TZ",
      searchKeywords: [normalizedValue.toLowerCase()],
    };
  }, [allOptions, normalizedValue]);

  // Filter options based on search query
  const filteredOptions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allOptions;

    return allOptions.filter((opt) => {
      return (
        opt.iana.toLowerCase().includes(q) ||
        opt.city.toLowerCase().includes(q) ||
        opt.country.toLowerCase().includes(q) ||
        opt.abbreviation.toLowerCase().includes(q) ||
        opt.offset.toLowerCase().includes(q) ||
        opt.searchKeywords.some((kw) => kw.includes(q))
      );
    });
  }, [allOptions, searchQuery]);

  // Close dropdown on outside click
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      // Focus search input on open
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  function handleSelect(opt: TimezoneOption) {
    onChange(opt.iana, true);
    setIsOpen(false);
    setSearchQuery("");
  }

  return (
    <div className={cn("relative w-full", className)} ref={dropdownRef}>
      <input type="hidden" name={name} id={id} value={normalizedValue} />

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left transition-all",
          "bg-white border-gray-300 text-[#1A1915] text-xs sm:text-sm",
          "hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B3A6B]/20 focus:border-[#1B3A6B]",
          disabled && "opacity-60 cursor-not-allowed bg-gray-50",
          isOpen && "border-[#1B3A6B] ring-2 ring-[#1B3A6B]/20"
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2.5 truncate min-w-0">
          <Globe className="h-4 w-4 text-[#1B3A6B] shrink-0" />
          <div className="truncate">
            <span className="font-semibold text-[#1A1915]">{selectedOption.iana}</span>
            <span className="text-[#7A7670] ml-1.5 text-xs">
              ({selectedOption.abbreviation}, {selectedOption.offset})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {detectedTimezone && normalizedValue === normalizeToIanaTimezone(detectedTimezone) && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-[#1A7A4A] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <Sparkles className="h-3 w-3" /> Auto
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-gray-400 transition-transform duration-200",
              isOpen && "rotate-180 text-[#1B3A6B]"
            )}
          />
        </div>
      </button>

      {/* Searchable Dropdown Popover */}
      {isOpen && (
        <div
          className="absolute z-50 mt-1.5 w-full bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-100"
          style={{ maxHeight: "360px" }}
        >
          {/* Search Header */}
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by city, country, or code (e.g. Kolkata, Berlin, IST, EST)..."
                className="w-full pl-8 pr-8 py-2 text-xs bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#1B3A6B] focus:border-[#1B3A6B]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {detectedTimezone && (
              <div className="mt-1.5 px-1 flex items-center justify-between text-[11px] text-[#7A7670]">
                <span>
                  Detected location:{" "}
                  <strong className="text-[#1A1915]">{detectedLocation || "Approximate"}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const opt = allOptions.find(
                      (o) => o.iana === normalizeToIanaTimezone(detectedTimezone)
                    );
                    if (opt) handleSelect(opt);
                  }}
                  className="text-[#1A7A4A] hover:underline font-semibold flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3" /> Select Auto ({normalizeToIanaTimezone(detectedTimezone)})
                </button>
              </div>
            )}
          </div>

          {/* Timezone List */}
          <div className="max-h-[250px] overflow-y-auto p-1 divide-y divide-gray-50" role="listbox">
            {filteredOptions.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">
                <Globe className="h-6 w-6 text-gray-300 mx-auto mb-2" />
                No timezones matched &quot;{searchQuery}&quot;.
                <p className="mt-1 text-[11px] text-gray-400">
                  Try searching by region, city, or standard abbreviation (e.g., IST, CET, EST).
                </p>
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.iana === normalizedValue;
                const isDetected =
                  detectedTimezone && opt.iana === normalizeToIanaTimezone(detectedTimezone);

                return (
                  <button
                    key={opt.iana}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs transition-colors",
                      isSelected
                        ? "bg-[#1B3A6B]/10 text-[#1B3A6B] font-semibold"
                        : "hover:bg-gray-100 text-[#1A1915]"
                    )}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <div className="truncate pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium">{opt.iana}</span>
                        {isDetected && (
                          <span className="text-[10px] bg-emerald-100 text-[#1A7A4A] font-bold px-1.5 py-0.2 rounded-xs border border-emerald-300">
                            Detected
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#7A7670] truncate mt-0.5">
                        {opt.city} • {opt.country}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-right">
                      <div className="text-[11px] font-mono font-medium text-gray-500">
                        {opt.abbreviation} ({opt.offset})
                      </div>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#1B3A6B]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

