"use client";

import Image from "next/image";
import { useRef } from "react";
import { BRAND, COMMUNITIES, MENU, PRESS } from "@/data/brand";
import { FLOORS } from "@/data/residence";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { scrollTo } from "@/lib/scroll";
import Back from "./Back";
import Band from "./Band";
import Go from "./Go";
import Hairline from "./Hairline";
import Roll from "./Roll";
import Wordmark from "./Wordmark";

const Column = ({ title, children, className = "", list = "space-y-2.5" }) => (
  <div data-column className={className}>
    <h3 className="label rise-mask mb-5 text-mist/65">
      <span data-line className="block">{title}</span>
    </h3>
    <ul className={`text-[0.95rem] ${list}`}>{children}</ul>
  </div>
);
const Item = ({ href, children }) => (
  <li className="rise-mask">
    <Go data-line href={href} className="group flex w-fit items-center">
      <span className="h-px w-0 bg-gold transition-[width,margin] duration-500 ease-glide group-hover:mr-2 group-hover:w-5" />
      <Roll className="leading-normal!">{children}</Roll>
    </Go>
  </li>
);

export default function Footer() {
  const root = useRef(null);

  useGSAP(
    () => {
      if (prefersStill()) return;
      for (const column of gsap.utils.toArray("[data-column]"))
        gsap.from(column.querySelectorAll("[data-line]"), { yPercent: 118, stagger: 0.06, duration: 1.1, scrollTrigger: { trigger: column, start: "clamp(top 92%)", toggleActions: "play none none reverse" } });
      gsap.fromTo("[data-backdrop]", { yPercent: -14 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true } });
    },
    { scope: root },
  );

  return (
    <Band data-place="Contact" tone="light" className="overflow-hidden bg-black text-mist">
      <footer ref={root} className="flex min-h-svh flex-col">
        <div data-backdrop aria-hidden="true" className="absolute inset-0">
          <Image src="/stills/footer.webp" alt="" fill sizes="100vw" className="object-cover opacity-90" />
          <div className="absolute inset-0 bg-linear-to-b from-black via-black/30 to-black/70" />
        </div>

        <div className="relative flex grow flex-col px-gutter pt-24 md:pt-36 squat:pt-28">
          <div className="grid grid-cols-2 gap-x-6 gap-y-14 sm:grid-cols-4 lg:grid-cols-[2fr_2fr_2fr_3fr_auto] squat:gap-y-10">
            <Column title="Explore">
              {MENU.map(({ label, href }) => (
                <Item key={label} href={href}>
                  {label}
                </Item>
              ))}
            </Column>
            <Column title="Villa 07">
              {FLOORS.map(({ id, name }) => (
                <Item key={id} href={`/residence/${id}`}>
                  {name}
                </Item>
              ))}
            </Column>
            <Column title="Communities">
              {COMMUNITIES.map(({ id, name }) => (
                <Item key={id} href={`/#${id}`}>
                  {name}
                </Item>
              ))}
            </Column>
            <Column title="Press">
              {PRESS.map((title) => (
                <li key={title} className="rise-mask">
                  <span data-line className="block">{title}</span>
                </li>
              ))}
            </Column>
            {/* Between a phone and a laptop the last column is a row of its own */}
            <Column title="Contact" className="max-lg:col-span-full" list="max-sm:space-y-2.5 sm:max-lg:grid sm:max-lg:grid-cols-4 sm:max-lg:gap-x-6 lg:space-y-2.5">
              <li className="rise-mask sm:max-lg:col-span-2">
                <a data-line href={`mailto:${BRAND.email}`} className="inline-block border-b border-mist/30 pb-0.5 transition-colors duration-400 hover:border-gold">
                  {BRAND.email}
                </a>
              </li>
              <li className="rise-mask">
                <span data-line className="block">{BRAND.phone}</span>
              </li>
              <li className="text-mist/70 max-sm:pt-3 lg:pt-3">
                {BRAND.office.map((line) => (
                  <span key={line} className="rise-mask block">
                    <span data-line className="block">{line}</span>
                  </span>
                ))}
              </li>
            </Column>
          </div>

          <div className="mt-auto pt-24 md:pt-36 squat:pt-14">
            <div data-column className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pb-6 text-sm text-mist/70">
              <p className="rise-mask">
                <span data-line className="block">
                  © {new Date().getFullYear()} {BRAND.name}
                </span>
              </p>
              <p className="rise-mask max-lg:order-last max-lg:basis-full">
                <span data-line className="block">A concept project. People, prices and places are illustrative.</span>
              </p>
              <Back up onClick={() => scrollTo(0, { duration: 3.2 })}>
                Back to the door
              </Back>
            </div>
            <Hairline className="bg-mist/25" />
          </div>
        </div>

        <Wordmark />
      </footer>
    </Band>
  );
}
