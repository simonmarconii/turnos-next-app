"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Clock,
  CreditCard,
  Store,
  UserCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { SlotPicker } from "@/components/slot-picker";
import { BookingSummary } from "@/components/booking-summary";
import { Skeleton } from "@/components/skeleton";
import {
  buttonGhost,
  buttonPrimary,
  buttonSecondary,
  card,
  cardInteractive,
  input,
} from "@/components/ui";
import { bookingConfig } from "@/config/booking";
import { formatLongDate, formatTime } from "@/lib/dates";
import type { Availability } from "@/lib/availability";
import {
  createCheckout,
  createInStoreBookingAction,
  getAvailabilityAction,
  type BookingIdentity,
  type BookingResult,
} from "./actions";

export type ServiceOption = {
  id: string;
  name: string;
  description: string | null;
  duration: number;
  priceLabel: string; // ya formateado en el servidor (el precio es Decimal)
};

type Step = "service" | "datetime" | "identity" | "summary" | "done";

const STEP_LABELS: Record<Exclude<Step, "done">, string> = {
  service: "Servicio",
  datetime: "Fecha y hora",
  identity: "Tus datos",
  summary: "Confirmar",
};

type BookingError = Extract<BookingResult, { ok: false }>;
type PaymentChoice = "in-store" | "mercado-pago";

const CONNECTION_ERROR: BookingError = {
  ok: false,
  code: "INVALID",
  message: "No pudimos confirmar la reserva. Revisá tu conexión e intentá de nuevo.",
};

function summaryRows(service: ServiceOption, slot: string): [string, string][] {
  return [
    ["Servicio", service.name],
    ["Precio", service.priceLabel],
    ["Día", formatLongDate(slot)],
    ["Hora", `${formatTime(slot)} hs`],
  ];
}

export function BookingWizard({
  services,
  sessionEmail,
}: {
  services: ServiceOption[];
  // Email del usuario logueado; si hay sesión se saltea el paso "Tus datos"
  sessionEmail: string | null;
}) {
  const steps: Exclude<Step, "done">[] = sessionEmail
    ? ["service", "datetime", "summary"]
    : ["service", "datetime", "identity", "summary"];

  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState<ServiceOption | null>(null);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [slot, setSlot] = useState<string | null>(null);
  const [identity, setIdentity] = useState<BookingIdentity | null>(null);
  const [bookingError, setBookingError] = useState<BookingError | null>(null);
  const [bookedEmail, setBookedEmail] = useState<string | null>(null);
  const [pendingChoice, setPendingChoice] = useState<PaymentChoice | null>(null);
  const [isLoadingSlots, startLoadingSlots] = useTransition();
  const [isBooking, startBooking] = useTransition();

  const router = useRouter();

  // Cada paso arranca desde arriba (en el celular el paso anterior suele quedar scrolleado)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  function goTo(next: Step) {
    setBookingError(null);
    setStep(next);
  }

  function loadAvailability(serviceId: string) {
    setAvailability(null);
    setAvailabilityError(false);
    startLoadingSlots(async () => {
      try {
        const result = await getAvailabilityAction(serviceId);
        setAvailability(result);
        setAvailabilityError(result === null);
      } catch {
        setAvailabilityError(true);
      }
    });
  }

  function chooseService(option: ServiceOption) {
    if (option.id !== service?.id) setSlot(null);
    setService(option);
    loadAvailability(option.id);
    goTo("datetime");
  }

  function continueFromSlot() {
    if (slot) goTo(sessionEmail ? "summary" : "identity");
  }

  function chooseIdentity(value: BookingIdentity) {
    setIdentity(value);
    goTo("summary");
  }

  // Las dos formas de pago comparten la misma transición: mientras una procesa, ninguna
  // se puede volver a tocar (evita reservas o checkouts duplicados)
  function confirm(choice: PaymentChoice) {
    if (!service || !slot || isBooking) return;
    setBookingError(null);
    setPendingChoice(choice);
    const payload = { serviceId: service.id, start: slot, identity: identity ?? undefined };
    startBooking(async () => {
      try {
        if (choice === "in-store") {
          const result = await createInStoreBookingAction(payload);
          if (result.ok) {
            setBookedEmail(result.email);
            setStep("done");
          } else {
            setBookingError(result);
          }
        } else {
          const result = await createCheckout(payload);
          if (result.ok) {
            setBookedEmail(result.email);
            router.push(result.initPoint);
            return; // queda en "Redirigiendo…" hasta que cambia la página
          }
          setBookingError(result);
        }
      } catch {
        setBookingError(CONNECTION_ERROR);
      }
      setPendingChoice(null);
    });
  }

  function pickAnotherSlot() {
    setSlot(null);
    if (service) loadAvailability(service.id);
    goTo("datetime");
  }

  if (step === "done" && service && slot) {
    return (
      <div className="step-enter flex flex-col items-center gap-6 text-center">
        <span className="grid size-24 animate-pop-in place-items-center rounded-full bg-soft">
          <CircleCheck className="size-14 text-primary" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">
            ¡Tu turno está reservado!
          </h2>
          <p className="text-lg text-muted">Pagás en el local el día del turno.</p>
          {bookedEmail && (
            <p className="text-lg text-muted">
              Te enviamos los detalles a{" "}
              <strong className="break-all text-foreground">{bookedEmail}</strong>.
            </p>
          )}
        </div>
        <BookingSummary rows={summaryRows(service, slot)} className="w-full" />
        {!sessionEmail && (
          <p className="rounded-2xl bg-soft p-5 text-left">
            Para ver y gestionar tus turnos,{" "}
            <Link href="/sign-in" className="font-bold text-primary underline underline-offset-4">
              iniciá sesión
            </Link>{" "}
            con ese email: te vamos a mandar un código.
          </p>
        )}
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {sessionEmail && (
            <Link href="/dashboard" className={buttonPrimary}>
              Ver mis turnos
            </Link>
          )}
          <Link href="/" className={buttonSecondary}>
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const currentIndex = steps.indexOf(step as Exclude<Step, "done">);
  const showContinueBar = step === "datetime" && slot !== null;

  return (
    <div className={`flex flex-col gap-6 ${showContinueBar ? "pb-28" : ""}`}>
      <StepIndicator steps={steps} currentIndex={currentIndex} />

      <div className="min-h-12">
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={() => goTo(steps[currentIndex - 1])}
            disabled={isBooking}
            className={`${buttonGhost} -ml-4`}
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            Volver
          </button>
        )}
      </div>

      {/* `key` reinicia la animación de entrada en cada cambio de paso */}
      <div key={step} className="step-enter">
        {step === "service" && (
          <section className="flex flex-col gap-5">
            <StepTitle>¿Qué servicio querés?</StepTitle>
            {services.length === 0 ? (
              <p className={`${card} text-center text-muted`}>
                Por el momento no hay servicios disponibles para reservar online.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {services.map((option) => {
                  const selected = option.id === service?.id;
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        onClick={() => chooseService(option)}
                        aria-pressed={selected}
                        className={`${cardInteractive} flex w-full items-center gap-4 ${
                          selected ? "border-primary bg-soft" : "border-line/80 hover:border-primary"
                        }`}
                      >
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="text-xl font-bold">{option.name}</span>
                          {option.description && (
                            <span className="text-muted">{option.description}</span>
                          )}
                          <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span className="text-xl font-bold text-primary">
                              {option.priceLabel}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-muted">
                              <Clock className="size-5" aria-hidden="true" />
                              {option.duration} min
                            </span>
                          </span>
                        </span>
                        <span
                          className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150 ${
                            selected ? "bg-primary text-white" : "bg-soft text-primary"
                          }`}
                          aria-hidden="true"
                        >
                          {selected ? <Check className="size-5" /> : <ArrowRight className="size-5" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {step === "datetime" && service && (
          <section className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <StepTitle>Elegí día y horario</StepTitle>
              <p className="text-lg text-muted">
                {service.name} · {service.duration} min
              </p>
            </div>
            {isLoadingSlots || (!availability && !availabilityError) ? (
              <div role="status" className="flex flex-col gap-4">
                <span className="sr-only">Buscando horarios disponibles…</span>
                <Skeleton className="h-96 rounded-3xl" />
                <Skeleton className="h-14" />
              </div>
            ) : availabilityError || !availability ? (
              <div className={`${card} flex flex-col items-center gap-4 text-center`}>
                <p className="text-lg text-danger">No pudimos cargar los horarios.</p>
                <button
                  type="button"
                  onClick={() => loadAvailability(service.id)}
                  className={buttonSecondary}
                >
                  Reintentar
                </button>
              </div>
            ) : (
              <SlotPicker
                key={service.id}
                availability={availability}
                value={slot}
                onChange={setSlot}
              />
            )}
          </section>
        )}

        {step === "identity" && (
          <section className="flex flex-col gap-5">
            <StepTitle>Tus datos</StepTitle>
            <IdentityForms value={identity} onSubmit={chooseIdentity} />
          </section>
        )}

        {step === "summary" && service && slot && (
          <section className="flex flex-col gap-6">
            <StepTitle>Revisá tu turno</StepTitle>
            <div className="flex flex-col gap-3">
              <BookingSummary rows={summaryRows(service, slot)} />
              <p className="text-muted">
                Reservando como{" "}
                <span className="font-bold break-all text-foreground">
                  {sessionEmail ?? identity?.email}
                </span>
              </p>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-3xl border-2 border-danger/30 bg-danger/5 p-5"
              >
                <p className="text-lg text-danger">{bookingError.message}</p>
                {bookingError.code === "SLOT_TAKEN" && (
                  <button type="button" onClick={pickAnotherSlot} className={buttonSecondary}>
                    Elegir otro horario
                  </button>
                )}
                {bookingError.code === "EMAIL_NOT_FOUND" && (
                  <button type="button" onClick={() => goTo("identity")} className={buttonSecondary}>
                    Volver a mis datos
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-bold">¿Cómo querés pagar?</h3>
              {/* Mercado Pago es la opción principal (D028) */}
              <PaymentOption
                variant="primary"
                icon={CreditCard}
                title="Pagar ahora con Mercado Pago"
                hint="Con tarjeta o dinero en cuenta."
                pendingLabel="Redirigiendo a Mercado Pago…"
                pending={pendingChoice === "mercado-pago"}
                disabled={isBooking}
                describedBy="payment-hold-hint"
                onClick={() => confirm("mercado-pago")}
              />
              <p
                id="payment-hold-hint"
                className="flex items-start gap-2 px-2 text-sm text-muted"
              >
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Te reservamos el horario por {bookingConfig.paymentHoldMinutes} minutos mientras
                  completás el pago. Si no se completa, el horario se libera.
                </span>
              </p>
              <PaymentOption
                variant="secondary"
                icon={Store}
                title="Pagar en el local"
                hint="Pagás el día del turno. Queda reservado ya mismo."
                pendingLabel="Reservando…"
                pending={pendingChoice === "in-store"}
                disabled={isBooking}
                onClick={() => confirm("in-store")}
              />
            </div>
          </section>
        )}
      </div>

      {showContinueBar && slot && (
        <div className="bottom-bar fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-lifted backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-6 py-4">
            <p className="min-w-0 leading-snug">
              <span className="block text-sm text-muted">Elegiste</span>
              <span className="block font-bold first-letter:uppercase">
                {formatLongDate(slot)} · {formatTime(slot)} hs
              </span>
            </p>
            <button type="button" onClick={continueFromSlot} className={`${buttonPrimary} shrink-0`}>
              Continuar
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-3xl font-semibold">{children}</h2>;
}

function StepIndicator({
  steps,
  currentIndex,
}: {
  steps: Exclude<Step, "done">[];
  currentIndex: number;
}) {
  return (
    <nav aria-label="Pasos de la reserva" className="flex flex-col gap-3">
      <p className="text-center font-bold text-muted">
        Paso {currentIndex + 1} de {steps.length}
      </p>
      <ol className="isolate flex items-start">
        {steps.map((step, i) => {
          const done = i < currentIndex;
          const current = i === currentIndex;
          return (
            <li
              key={step}
              aria-current={current ? "step" : undefined}
              className="relative flex flex-1 flex-col items-center gap-2 text-center"
            >
              {/* Línea que une con el paso anterior: se rellena al avanzar */}
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-5 right-1/2 -z-10 h-0.5 w-full bg-line"
                >
                  <span
                    className={`block h-full origin-left bg-primary transition-[scale] duration-300 ease-out-strong ${
                      i <= currentIndex ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </span>
              )}
              <span
                className={`grid size-10 place-items-center rounded-full border-2 font-bold transition-colors duration-200 ${
                  current
                    ? "border-primary bg-primary text-white"
                    : done
                      ? "border-primary bg-soft text-primary"
                      : "border-line bg-surface text-muted"
                }`}
              >
                {done ? <Check className="size-5" aria-label="Completado" /> : i + 1}
              </span>
              <span className={`text-sm leading-tight ${current ? "font-bold text-primary" : "text-muted"}`}>
                {STEP_LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const PAYMENT_OPTION_STYLES = {
  // Rellena en eucalipto: la opción recomendada (D028). Los `!` le ganan al `bg-surface` de
  // `cardInteractive` (si no, la tarjeta queda blanca con texto blanco)
  primary: {
    button:
      "border-primary bg-primary! text-white hover:bg-primary-hover! hover:border-primary-hover disabled:hover:bg-primary! disabled:hover:border-primary focus-visible:outline-offset-4",
    pending: "",
    icon: "bg-white/15 text-white",
    hint: "text-white/85",
    arrow: "text-white",
  },
  secondary: {
    button: "border-line/80 hover:border-primary",
    pending: "border-primary bg-soft",
    icon: "bg-soft text-primary",
    hint: "text-muted",
    arrow: "text-primary",
  },
} as const;

function PaymentOption({
  variant,
  icon: Icon,
  title,
  hint,
  pendingLabel,
  pending,
  disabled,
  describedBy,
  onClick,
}: {
  variant: keyof typeof PAYMENT_OPTION_STYLES;
  icon: LucideIcon;
  title: string;
  hint: string;
  pendingLabel: string;
  pending: boolean;
  disabled: boolean;
  describedBy?: string;
  onClick: () => void;
}) {
  const styles = PAYMENT_OPTION_STYLES[variant];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={pending}
      aria-describedby={describedBy}
      className={`${cardInteractive} flex w-full items-center gap-4 ${styles.button} disabled:cursor-not-allowed disabled:active:scale-100 ${
        disabled && !pending ? "opacity-50" : ""
      } ${pending ? styles.pending : ""}`}
    >
      <span
        className={`grid size-14 shrink-0 place-items-center rounded-full ${styles.icon}`}
      >
        <Icon className="size-7" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-lg font-bold">{pending ? pendingLabel : title}</span>
        <span className={styles.hint}>{hint}</span>
      </span>
      <ArrowRight className={`size-6 shrink-0 ${styles.arrow}`} aria-hidden="true" />
    </button>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  inputMode,
  hint,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  hint?: string;
  defaultValue?: string;
}) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <label className="flex flex-col gap-1.5 font-bold">
      {label}
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        defaultValue={defaultValue}
        aria-describedby={hintId}
        required
        maxLength={type === "email" ? 254 : 60}
        className={`${input} font-normal`}
      />
      {hint && (
        <span id={hintId} className="text-sm font-normal text-muted">
          {hint}
        </span>
      )}
    </label>
  );
}

type IdentityMode = BookingIdentity["mode"];

const IDENTITY_OPTIONS: { mode: IdentityMode; title: string; hint: string; icon: LucideIcon }[] = [
  { mode: "new", title: "Es mi primera vez", hint: "Completá tus datos", icon: UserPlus },
  { mode: "existing", title: "Ya reservé antes", hint: "Solo tu email", icon: UserCheck },
];

// Paso 3 (D006): dos botones y, debajo, el formulario de la opción elegida
function IdentityForms({
  value,
  onSubmit,
}: {
  value: BookingIdentity | null;
  onSubmit: (identity: BookingIdentity) => void;
}) {
  const [mode, setMode] = useState<IdentityMode | null>(value?.mode ?? null);
  const newValue = value?.mode === "new" ? value : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name)).trim();
    onSubmit(
      mode === "new"
        ? {
            mode: "new",
            email: field("email"),
            firstName: field("firstName"),
            lastName: field("lastName"),
            phone: field("phone"),
          }
        : { mode: "existing", email: field("email") },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        {IDENTITY_OPTIONS.map(({ mode: option, title, hint, icon: Icon }) => {
          const selected = option === mode;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setMode(option)}
              aria-pressed={selected}
              className={`${cardInteractive} flex flex-col items-center gap-2 text-center ${
                selected ? "border-primary bg-soft" : "border-line/80 hover:border-primary"
              }`}
            >
              <Icon
                className={`size-8 ${selected ? "text-primary" : "text-accent"}`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="text-lg leading-tight font-bold">{title}</span>
              <span className="text-sm text-muted">{hint}</span>
            </button>
          );
        })}
      </div>

      {mode && (
        // `key` reinicia el formulario al cambiar de opción
        <form key={mode} onSubmit={submit} className={`${card} step-enter flex flex-col gap-5`}>
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            hint={
              mode === "new"
                ? "Te mandamos la confirmación del turno a este email."
                : "El mismo email que usaste la vez anterior."
            }
            defaultValue={value?.mode === mode ? value.email : undefined}
          />
          {mode === "new" && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Nombre"
                  name="firstName"
                  autoComplete="given-name"
                  defaultValue={newValue?.firstName}
                />
                <Field
                  label="Apellido"
                  name="lastName"
                  autoComplete="family-name"
                  defaultValue={newValue?.lastName}
                />
              </div>
              <Field
                label="Teléfono"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                hint="Por si necesitamos avisarte algún cambio."
                defaultValue={newValue?.phone}
              />
            </>
          )}
          <button type="submit" className={`${buttonPrimary} mt-1`}>
            Continuar
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </form>
      )}
    </div>
  );
}
