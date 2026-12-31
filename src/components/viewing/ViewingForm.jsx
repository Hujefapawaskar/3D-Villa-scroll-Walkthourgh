"use client";

import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/data/brand";
import { inkHeader } from "@/lib/band";
import { useEntrance } from "@/lib/entrance";
import { FOREVER, gsap } from "@/lib/gsap";
import { COMPACT, ROOMY } from "@/lib/screen";
import { usePick } from "@/lib/store";
import { checkViewing, HOURS } from "@/lib/viewing";
import { cutTo, stage } from "@/three/stage";

const DUSK = 0.885; // the moment in the film the page looks at

const Field = ({ label, error, id, children }) => (
  <div>
    <label htmlFor={id} className="text-sm font-semibold">
      {label}
    </label>
    {children}
    {error && (
      <p id={`${id}-error`} className="mt-1.5 text-sm text-[#a3182f]">
        {error}
      </p>
    )}
  </div>
);
const INPUT = "mt-1.5 block w-full border-b border-burgundy/35 bg-transparent py-2.5 text-lg outline-none transition-colors duration-300 placeholder:text-burgundy/45 focus:border-burgundy aria-invalid:border-[#a3182f]";

const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

/** The booking page. The villa waits at dusk beside the form, and choosing "After dark" relights it. */
export default function ViewingForm() {
  const root = useRef(null);
  const panel = useRef(null);
  const { entered, set } = usePick("entered", "set");
  const [form, setForm] = useState({ name: "", email: "", day: "", hour: "golden", message: "" });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState("idle"); // idle, sending, sent, demo
  const [earliest, setEarliest] = useState("");

  useEffect(() => {
    setEarliest(tomorrow());
    gsap.killTweensOf(stage, "focus");
    stage.focus = 0;
    Object.assign(stage.free, { first: null, last: null });
    cutTo(DUSK);
    set({ paper: false, stop: 2, open: false });

    // Side by side on wide screens the villa keeps to its own column; stacked, the header changes ink over the form
    const media = gsap.matchMedia(root);
    media.add(ROOMY, () => {
      stage.nudge.x = -0.42;
      return () => (stage.nudge.x = 0);
    });
    media.add(COMPACT, () => {
      stage.nudge.y = 0.49;
      inkHeader(panel.current, "dark", FOREVER);
      gsap.utils.toArray("[data-words]").forEach((words) => {
        gsap.to(words, { opacity: 0, ease: "none", scrollTrigger: { trigger: words, start: "clamp(top 150px)", end: "top 56px", scrub: true } });
      });
      return () => (stage.nudge.y = 0);
    });
    return () => media.revert();
  }, [set]);

  useEntrance(root, { wait: 0.55 });

  const change = (name) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors(({ [name]: _, form: __, ...rest }) => rest);
    if (name === "hour") set({ night: value === "dark" });
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = checkViewing(form);
    setErrors(found);
    const wrong = Object.keys(found).map((name) => `[name="${name}"]`);
    if (wrong.length) return root.current.querySelector(wrong.join())?.focus(); // whichever comes first on the page
    setState("sending");
    try {
      const reply = await fetch("/api/viewing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      const result = await reply.json();
      if (result.errors) {
        setErrors(result.errors);
        setState("idle");
      } else setState(result.delivered ? "sent" : "demo");
    } catch {
      setErrors({ form: "You seem to be offline. Your details are still here, so try again in a moment." });
      setState("idle");
    }
  };

  const invalid = (name) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${name}-error` : undefined });
  const finished = state === "sent" || state === "demo";
  const chosen = HOURS.find(({ id }) => id === form.hour);

  return (
    <div ref={root} className={`scene-ui relative grid min-h-svh roomy:grid-cols-[1fr_minmax(30rem,42%)] ${entered ? "" : "opacity-0"}`}>
      <div data-tone="light" className="flex min-h-[58svh] flex-col justify-end bg-linear-to-t from-coal/85 via-transparent to-coal/45 px-gutter pt-32 pb-10 text-mist roomy:sticky roomy:top-0 roomy:h-svh roomy:pb-14">
        <div data-words>
          <h1 data-title className="display max-w-[10ch] text-headline">
            See it at your hour.
          </h1>
        </div>
        <div data-words className="mt-5">
          <p data-text className="max-w-[34ch] text-lead leading-snug">
            Visits are private, one party at a time, and last about ninety minutes.
          </p>
        </div>
      </div>

      <div ref={panel} data-tone="dark" className="bg-mist px-gutter pt-12 pb-16 text-burgundy roomy:pt-28">
        {finished ? (
          <div role="status" className="max-w-lg animate-[arrive_0.9s_var(--ease-glide)_both]">
            <h2 className="display text-title">{state === "sent" ? "Request received." : "Everything checks out."}</h2>
            <p className="mt-5 text-lead leading-relaxed">
              {state === "sent"
                ? `Thank you, ${form.name.trim()}. We will confirm ${chosen.label.toLowerCase()} on ${new Date(`${form.day}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} by email.`
                : "This is a demonstration site, so your request was checked but not sent or stored anywhere."}
            </p>
            <button type="button" onClick={() => setState("idle")} className="label mt-8 border-b border-burgundy pb-1">
              Change the request
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="grid gap-6 roomy:max-w-lg sm:compact:grid-cols-2 sm:compact:gap-x-8">
            <fieldset data-enter className="col-span-full">
              <legend className="text-sm font-semibold">Hour</legend>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {HOURS.map(({ id, label, time, note }) => (
                  <label key={id} className="relative rounded-xl border border-burgundy/20 p-3 transition-colors sm:p-3.5 duration-300 has-checked:border-burgundy has-checked:bg-burgundy has-checked:text-mist has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold">
                    <input type="radio" name="hour" value={id} checked={form.hour === id} onChange={change("hour")} className="sr-only" />
                    <span className="block font-semibold max-sm:text-sm">{label}</span>
                    <span className="block text-sm tabular-nums opacity-75">{time}</span>
                    <span className="mt-2 block text-xs leading-snug opacity-75 max-sm:hidden">{note}</span>
                  </label>
                ))}
              </div>
              {errors.hour && <p className="mt-1.5 text-sm text-[#a3182f]">{errors.hour}</p>}
            </fieldset>
            <div data-enter className="col-span-full">
              <Field label="Day" id="day" error={errors.day}>
                <input id="day" name="day" type="date" min={earliest} value={form.day} onChange={change("day")} className={INPUT} {...invalid("day")} />
              </Field>
            </div>
            <div data-enter>
              <Field label="Name" id="name" error={errors.name}>
                <input id="name" name="name" autoComplete="name" value={form.name} onChange={change("name")} className={INPUT} {...invalid("name")} />
              </Field>
            </div>
            <div data-enter>
              <Field label="Email" id="email" error={errors.email}>
                <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={change("email")} className={INPUT} {...invalid("email")} />
              </Field>
            </div>
            <div data-enter className="col-span-full">
              <Field label="Anything we should prepare? (optional)" id="message" error={errors.message}>
                <textarea id="message" name="message" rows={2} value={form.message} onChange={change("message")} className={`${INPUT} resize-none`} {...invalid("message")} />
              </Field>
            </div>
            <div data-enter className="col-span-full">
              {errors.form && (
                <p role="alert" className="mb-4 text-sm text-[#a3182f]">
                  {errors.form}
                </p>
              )}
              <button type="submit" disabled={state === "sending"} className="label h-13 w-full rounded-full bg-gold text-burgundy transition-colors duration-400 hover:bg-[#ffbd5c] disabled:opacity-60">
                {state === "sending" ? "Requesting…" : "Request viewing"}
              </button>
              <p className="mt-4 text-sm text-burgundy/70">
                Prefer to write? <a href={`mailto:${BRAND.email}`} className="underline underline-offset-4">{BRAND.email}</a>
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
