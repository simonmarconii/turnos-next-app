"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Availability } from "@/lib/availability";
import {
  addMonths,
  dateKeyInZone,
  daysInMonth,
  formatLongDate,
  formatMonth,
  formatTime,
  weekdayOf,
  type DateKey,
} from "@/lib/dates";

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function monthOf(key: DateKey): DateKey {
  return `${key.slice(0, 8)}01`;
}

const monthButton =
  "motion-press grid size-12 place-items-center rounded-full text-foreground transition-[background-color,scale] duration-150 ease-out-strong hover:bg-soft active:scale-[0.94] disabled:invisible";

// Calendario mensual + horarios libres del día elegido. Se usa en el wizard de reserva y
// para reprogramar turnos. Elegir un horario solo lo marca: confirmar es un paso aparte.
export function SlotPicker({
  availability,
  value,
  onChange,
}: {
  availability: Availability;
  value: string | null;
  onChange: (start: string) => void;
}) {
  const { minDate, maxDate, days } = availability;
  const firstAvailableDay = Object.keys(days).sort()[0];
  const initialDay = value ? dateKeyInZone(new Date(value)) : null;

  const [selectedDay, setSelectedDay] = useState<DateKey | null>(initialDay);
  const [month, setMonth] = useState<DateKey>(monthOf(initialDay ?? firstAvailableDay ?? minDate));

  if (!firstAvailableDay) {
    return (
      <p className="rounded-3xl border border-line/80 bg-surface p-6 text-center text-muted shadow-soft">
        No quedan horarios disponibles para el próximo mes. Escribinos por WhatsApp y lo
        coordinamos.
      </p>
    );
  }

  const canGoBack = month > monthOf(minDate);
  const canGoForward = month < monthOf(maxDate);
  const leadingBlanks = (weekdayOf(month) + 6) % 7; // la semana arranca el lunes
  const monthDays = Array.from(
    { length: daysInMonth(month) },
    (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, "0")}`,
  );
  const slots = selectedDay ? (days[selectedDay] ?? []) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-line/80 bg-surface p-3 shadow-soft sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMonth(addMonths(month, -1))}
            disabled={!canGoBack}
            className={monthButton}
            aria-label="Mes anterior"
          >
            <ChevronLeft className="size-6" />
          </button>
          <p className="font-display text-xl font-bold capitalize" aria-live="polite">
            {formatMonth(month)}
          </p>
          <button
            type="button"
            onClick={() => setMonth(addMonths(month, 1))}
            disabled={!canGoForward}
            className={monthButton}
            aria-label="Mes siguiente"
          >
            <ChevronRight className="size-6" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="pb-2 text-sm font-bold text-muted">
              {weekday}
            </span>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {monthDays.map((day) => {
            const enabled = day in days;
            const selected = day === selectedDay;
            return (
              <button
                key={day}
                type="button"
                disabled={!enabled}
                onClick={() => setSelectedDay(day)}
                aria-pressed={selected}
                aria-label={`${formatLongDate(`${day}T12:00:00Z`)}${enabled ? "" : ", sin horarios"}`}
                className={`motion-press mx-auto grid aspect-square w-full max-w-12 place-items-center rounded-full text-lg transition-[background-color,color,scale] duration-150 ease-out-strong ${
                  selected
                    ? "bg-primary font-bold text-white shadow-soft"
                    : enabled
                      ? "bg-soft font-bold text-primary hover:bg-primary/15 active:scale-[0.92]"
                      : "cursor-not-allowed text-muted/45 line-through decoration-muted/30"
                }`}
              >
                {Number(day.slice(8))}
              </button>
            );
          })}
        </div>

        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
          <span className="inline-block size-4 rounded-full bg-soft ring-1 ring-primary/30" />
          Días con horarios disponibles
        </p>
      </div>

      {selectedDay ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-bold first-letter:uppercase">
            Horarios del {formatLongDate(`${selectedDay}T12:00:00Z`).toLowerCase()}
          </p>
          {slots.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((start) => {
                const selected = start === value;
                return (
                  <button
                    key={start}
                    type="button"
                    onClick={() => onChange(start)}
                    aria-pressed={selected}
                    className={`motion-press h-14 rounded-2xl border-2 text-lg font-bold transition-[background-color,border-color,color,scale] duration-150 ease-out-strong active:scale-[0.95] ${
                      selected
                        ? "border-primary bg-primary text-white shadow-soft"
                        : "border-line bg-surface text-foreground hover:border-primary"
                    }`}
                  >
                    {formatTime(start)}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-muted">No quedan horarios para este día. Probá con otra fecha.</p>
          )}
        </div>
      ) : (
        <p className="rounded-2xl border-2 border-dashed border-line p-5 text-center text-muted">
          Tocá un día del calendario para ver los horarios.
        </p>
      )}
    </div>
  );
}
