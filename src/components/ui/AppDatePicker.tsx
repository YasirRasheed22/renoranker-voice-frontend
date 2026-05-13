// src/components/ui/AppDatePicker.tsx
// @ts-nocheck
/**
 * AppDatePicker — two drop-in replacements for
 *   <input type="date" />            →  <DateInput />
 *   <input type="datetime-local" />  →  <DateTimeInput />
 *
 * Both accept: value (ISO string), onChange(string), placeholder,
 *              style, disabled, min, max
 */

import React, { forwardRef } from "react";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Calendar, Clock } from "lucide-react";

/* ─── design tokens ────────────────────────────────────── */
const PRIMARY   = "#5B5BD6";
const PRIMARY_H = "#4747C2";
const PRIMARY_T = "rgba(91,91,214,0.10)";

/* ─── CSS override injected once ───────────────────────── */
const PICKER_CSS = `
  /* ── wrapper ── */
  .app-dp {
    font-family: 'Inter', -apple-system, sans-serif !important;
    border: 1px solid rgba(0,0,0,0.09) !important;
    border-radius: 14px !important;
    box-shadow: 0 10px 36px rgba(0,0,0,0.13) !important;
    background: #fff !important;
    overflow: hidden;
    padding: 0 !important;
  }
  /* ── header ── */
  .app-dp .react-datepicker__header {
    background: #fff !important;
    border-bottom: 1px solid rgba(0,0,0,0.06) !important;
    padding: 14px 6px 10px !important;
    border-radius: 0 !important;
  }
  .app-dp .react-datepicker__current-month,
  .app-dp .react-datepicker-time__header,
  .app-dp .react-datepicker__year-read-view--down-arrow {
    font-size: 13.5px !important;
    font-weight: 800 !important;
    color: #0D0D12 !important;
    letter-spacing: -0.02em;
  }
  /* ── day-names row ── */
  .app-dp .react-datepicker__day-names {
    margin-top: 6px !important;
  }
  .app-dp .react-datepicker__day-name {
    font-size: 10.5px !important;
    font-weight: 700 !important;
    color: #9E9EAD !important;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    width: 34px !important;
    line-height: 28px !important;
    margin: 0 1px !important;
  }
  /* ── days ── */
  .app-dp .react-datepicker__month {
    margin: 6px 8px 10px !important;
  }
  .app-dp .react-datepicker__day {
    width: 34px !important;
    height: 34px !important;
    line-height: 34px !important;
    border-radius: 9px !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    color: #0D0D12 !important;
    margin: 2px 1px !important;
    transition: background 0.12s, color 0.12s !important;
  }
  .app-dp .react-datepicker__day:hover {
    background: ${PRIMARY_T} !important;
    color: ${PRIMARY} !important;
    border-radius: 9px !important;
  }
  /* selected */
  .app-dp .react-datepicker__day--selected,
  .app-dp .react-datepicker__day--keyboard-selected {
    background: ${PRIMARY} !important;
    color: #fff !important;
    font-weight: 700 !important;
    border-radius: 9px !important;
  }
  .app-dp .react-datepicker__day--selected:hover,
  .app-dp .react-datepicker__day--keyboard-selected:hover {
    background: ${PRIMARY_H} !important;
  }
  /* today highlight */
  .app-dp .react-datepicker__day--today {
    background: ${PRIMARY_T} !important;
    color: ${PRIMARY} !important;
    font-weight: 800 !important;
    border-radius: 9px !important;
  }
  .app-dp .react-datepicker__day--today.react-datepicker__day--selected {
    background: ${PRIMARY} !important;
    color: #fff !important;
  }
  /* outside month */
  .app-dp .react-datepicker__day--outside-month {
    color: #D0D5DD !important;
    font-weight: 400 !important;
  }
  .app-dp .react-datepicker__day--disabled {
    color: #D0D5DD !important;
    cursor: not-allowed !important;
    background: transparent !important;
  }
  /* ── navigation arrows ── */
  .app-dp .react-datepicker__navigation {
    top: 16px !important;
    width: 28px !important;
    height: 28px !important;
    border-radius: 8px !important;
    transition: background 0.12s !important;
  }
  .app-dp .react-datepicker__navigation:hover {
    background: rgba(0,0,0,0.05) !important;
  }
  .app-dp .react-datepicker__navigation-icon::before {
    border-color: #9E9EAD !important;
    border-width: 2px 2px 0 0 !important;
    width: 7px !important;
    height: 7px !important;
  }
  /* ── time panel ── */
  .app-dp .react-datepicker__time-container {
    border-left: 1px solid rgba(0,0,0,0.06) !important;
    width: 110px !important;
  }
  .app-dp .react-datepicker__time-container .react-datepicker__time-box {
    width: 110px !important;
  }
  .app-dp .react-datepicker__time-container .react-datepicker__header {
    padding: 12px 6px 8px !important;
  }
  .app-dp .react-datepicker-time__header {
    font-size: 10.5px !important;
    font-weight: 700 !important;
    color: #9E9EAD !important;
    text-transform: uppercase !important;
    letter-spacing: 0.06em !important;
  }
  .app-dp .react-datepicker__time-list {
    scrollbar-width: thin;
    scrollbar-color: #eee transparent;
  }
  .app-dp .react-datepicker__time-list-item {
    font-size: 12.5px !important;
    font-family: 'Inter', -apple-system, sans-serif !important;
    color: #0D0D12 !important;
    padding: 7px 12px !important;
    height: auto !important;
    transition: background 0.1s !important;
    border-radius: 0 !important;
  }
  .app-dp .react-datepicker__time-list-item:hover {
    background: ${PRIMARY_T} !important;
    color: ${PRIMARY} !important;
  }
  .app-dp .react-datepicker__time-list-item--selected {
    background: ${PRIMARY} !important;
    color: #fff !important;
    font-weight: 700 !important;
  }
  .app-dp .react-datepicker__time-list-item--selected:hover {
    background: ${PRIMARY_H} !important;
  }
  /* ── popper triangle ── */
  .react-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::before {
    border-bottom-color: rgba(0,0,0,0.09) !important;
  }
  .react-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::after {
    border-bottom-color: #fff !important;
  }
  .react-datepicker-popper[data-placement^="top"] .react-datepicker__triangle::before {
    border-top-color: rgba(0,0,0,0.09) !important;
  }
  .react-datepicker-popper[data-placement^="top"] .react-datepicker__triangle::after {
    border-top-color: #fff !important;
  }
  /* ── popper z-index ── */
  .react-datepicker-popper { z-index: 9999 !important; }
`;

/* inject CSS once */
if (typeof document !== "undefined" && !document.getElementById("app-dp-css")) {
  const tag = document.createElement("style");
  tag.id = "app-dp-css";
  tag.textContent = PICKER_CSS;
  document.head.appendChild(tag);
}

/* ─── base input style ──────────────────────────────────── */
const baseStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 12px 9px 34px",
  borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.10)",
  background: "#F6F7F9",
  fontSize: 13.5,
  color: "#0D0D12",
  outline: "none",
  fontFamily: "'Inter', -apple-system, sans-serif",
  cursor: "pointer",
  transition: "border 0.15s, background 0.15s",
  letterSpacing: "-0.01em",
};

/* ─── custom trigger input ──────────────────────────────── */
interface TriggerProps {
  value?: string;
  onClick?: () => void;
  onFocus?: (e: React.FocusEvent) => void;
  onBlur?: (e: React.FocusEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
  iconType?: "date" | "datetime";
}

const Trigger = forwardRef<HTMLInputElement, TriggerProps>(
  ({ value, onClick, placeholder, disabled, style, iconType = "date" }, ref) => {
    const Icon = iconType === "datetime" ? Clock : Calendar;
    return (
      <div style={{ position: "relative", width: "100%" }}>
        <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", display: "flex" }}>
          <Icon size={14} color="#9E9EAD" />
        </div>
        <input
          ref={ref}
          readOnly
          value={value || ""}
          onClick={onClick}
          placeholder={placeholder || (iconType === "datetime" ? "Select date & time" : "Select date")}
          disabled={disabled}
          style={{ ...baseStyle, ...style, opacity: disabled ? 0.5 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
          onFocus={e => { e.target.style.borderColor = "rgba(91,91,214,0.40)"; e.target.style.background = "#fff"; }}
          onBlur={e  => { e.target.style.borderColor = "rgba(0,0,0,0.10)";    e.target.style.background = "#F6F7F9"; }}
        />
      </div>
    );
  }
);
Trigger.displayName = "AppDateTrigger";

/* ─── parse "YYYY-MM-DD" safely ────────────────────────── */
function parseDate(val: string): Date | null {
  if (!val) return null;
  const d = new Date(val.includes("T") ? val : val + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}

/* ─── format to "YYYY-MM-DD" ───────────────────────────── */
function toDateStr(d: Date): string {
  const y  = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

/* ─── format to "YYYY-MM-DDTHH:mm" ────────────────────── */
function toDateTimeStr(d: Date): string {
  const h  = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${toDateStr(d)}T${h}:${mi}`;
}

/* ═══════════════════════════════════════════════════════════
   DateInput  —  replaces  <input type="date" />
   value / onChange use "YYYY-MM-DD" strings
   ═══════════════════════════════════════════════════════════ */
export interface DateInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  min?: string;
  max?: string;
  disabled?: boolean;
}

export function DateInput({ value, onChange, placeholder, style, min, max, disabled }: DateInputProps) {
  return (
    <ReactDatePicker
      selected={parseDate(value)}
      onChange={(d: Date | null) => onChange(d ? toDateStr(d) : "")}
      dateFormat="MMM d, yyyy"
      placeholderText={placeholder || "Select date"}
      minDate={min ? parseDate(min) : undefined}
      maxDate={max ? parseDate(max) : undefined}
      disabled={disabled}
      customInput={<Trigger style={style} iconType="date" />}
      calendarClassName="app-dp"
      popperPlacement="bottom-start"
      showPopperArrow
    />
  );
}

/* ═══════════════════════════════════════════════════════════
   DateTimeInput  —  replaces  <input type="datetime-local" />
   value / onChange use "YYYY-MM-DDTHH:mm" strings
   ═══════════════════════════════════════════════════════════ */
export interface DateTimeInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  min?: string;
  max?: string;
  disabled?: boolean;
}

export function DateTimeInput({ value, onChange, placeholder, style, min, max, disabled }: DateTimeInputProps) {
  return (
    <ReactDatePicker
      selected={parseDate(value)}
      onChange={(d: Date | null) => onChange(d ? toDateTimeStr(d) : "")}
      showTimeSelect
      timeFormat="h:mm aa"
      timeIntervals={15}
      dateFormat="MMM d, yyyy h:mm aa"
      placeholderText={placeholder || "Select date & time"}
      minDate={min ? parseDate(min) : undefined}
      maxDate={max ? parseDate(max) : undefined}
      disabled={disabled}
      customInput={<Trigger style={style} iconType="datetime" />}
      calendarClassName="app-dp"
      popperPlacement="bottom-start"
      showPopperArrow
    />
  );
}
