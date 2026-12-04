import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  dateKeyInZone,
  daysInMonth,
  formatTime,
  weekdayOf,
  zonedTime,
} from "@/lib/dates";

describe("dateKeyInZone", () => {
  it("usa el día de Argentina, no el de UTC", () => {
    // 02:00 UTC del 5/12 son las 23:00 del 4/12 en Buenos Aires (UTC-3)
    expect(dateKeyInZone(new Date("2026-12-05T02:00:00Z"))).toBe("2026-12-04");
    expect(dateKeyInZone(new Date("2026-12-05T03:00:00Z"))).toBe("2026-12-05");
  });
});

describe("weekdayOf", () => {
  it("devuelve 0 para domingo y 6 para sábado", () => {
    expect(weekdayOf("2026-12-06")).toBe(0);
    expect(weekdayOf("2026-12-05")).toBe(6);
  });
});

describe("addDays", () => {
  it("cruza meses y años", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("addMonths", () => {
  it("mantiene el día cuando existe en el mes de destino", () => {
    expect(addMonths("2026-10-17", 1)).toBe("2026-11-17");
  });

  it("usa el último día del mes si el día no existe", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("cruza el año", () => {
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });
});

describe("daysInMonth", () => {
  it("contempla años bisiestos", () => {
    expect(daysInMonth("2026-02-10")).toBe(28);
    expect(daysInMonth("2028-02-10")).toBe(29);
    expect(daysInMonth("2026-12-01")).toBe(31);
  });
});

describe("zonedTime", () => {
  it("convierte la hora local del local a UTC", () => {
    expect(zonedTime("2026-12-04", 8 * 60).toISOString()).toBe("2026-12-04T11:00:00.000Z");
    expect(zonedTime("2026-12-04", 17 * 60).toISOString()).toBe("2026-12-04T20:00:00.000Z");
  });

  it("ida y vuelta con formatTime y dateKeyInZone", () => {
    const start = zonedTime("2026-03-12", 9 * 60 + 30);
    expect(formatTime(start)).toBe("09:30");
    expect(dateKeyInZone(start)).toBe("2026-03-12");
  });
});
