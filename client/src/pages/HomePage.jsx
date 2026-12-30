import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getProducts } from "../api/products.js";
import ProductCarousel from "../components/product/ProductCarousel.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

const slides = [
  {
    id: "morning",
    label: "Morning brews",
    eyebrow: "Indian Coffee & Chai",
    headline: (
      <>
        Roasted fresh,
        <br />
        brewed <em>simply.</em>
      </>
    ),
    note: "Single-estate filter roasts and small-lot Assam teas, packed to order.",
    cta: "Shop All",
    to: "/shop",
    image: "/morning.webp",
    alt: "South Indian filter coffee in a steel tumbler beside a glass of cutting chai",
  },
  {
    id: "coffee",
    label: "Single-estate coffee",
    eyebrow: "Chikmagalur & Coorg",
    headline: (
      <>
        Single-estate
        <br />
        <em>Indian coffee.</em>
      </>
    ),
    note: "Light, medium and dark roasts for pour-over, moka pot and filter.",
    cta: "Explore Coffee",
    to: "/shop?category=coffee",
    image: "/hero-coffee.webp",
    alt: "Pour-over coffee carafe beside roasted whole Arabica beans in morning sunlight",
  },
  {
    id: "tea",
    label: "Small-lot chai",
    eyebrow: "Assam, Darjeeling & Spices",
    headline: (
      <>
        Small-lot tea &amp;
        <br />
        <em>masala chai.</em>
      </>
    ),
    note: "Whole-leaf harvests and hand-blended spices for everyday cups.",
    cta: "Explore Tea & Chai",
    to: "/shop?category=tea",
    image: "/hero-tea.webp",
    alt: "Terracotta teapot beside loose black tea leaves, green cardamom and cinnamon",
  },
];

const brews = [
  ["South Indian filter", "Medium dark & dark roasts", "category=coffee&roastLevel=Medium+Dark,Dark"],
  ["French press", "Medium & medium dark roasts", "category=coffee&roastLevel=Medium,Medium+Dark"],
  ["Moka pot", "Dark roasts", "category=coffee&roastLevel=Dark"],
  ["Pour-over", "Light & medium roasts", "category=coffee&roastLevel=Light,Medium"],
];

// Soft dotted print that fades out at the edges (decorative only)
function Dots({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`dots pointer-events-none absolute [mask-image:radial-gradient(closest-side,black,transparent)] ${className}`}
    />
  );
}

export default function HomePage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["products", "bestsellers"],
    queryFn: () => getProducts({ sort: "popular", limit: 8 }),
  });

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((prev) => (prev + 1) % slides.length), 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const current = slides[active];
  const go = (step) => setActive((i) => (i + step + slides.length) % slides.length);
  const roundButton =
    "grid h-10 w-10 place-items-center rounded-full border border-ink/10 bg-surface/90 text-ink transition-colors hover:bg-surface";

  return (
    <>
      {/* Hero: perforated stamp frame with crossfading slides */}
      <section
        aria-roledescription="carousel"
        aria-label="Featured collections"
        className="page-shell pt-5 md:pt-8"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="stamp bg-mist">
          <div className="relative overflow-hidden bg-bg-warm md:aspect-[12/5] md:min-h-[400px]">
            {slides.map((slide, idx) => (
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.alt}
                width="2172"
                height="724"
                fetchPriority={idx === 0 ? "high" : undefined}
                loading={idx === 0 ? undefined : "lazy"}
                decoding="async"
                className={`aspect-[16/10] w-full object-cover object-[85%_center] transition-opacity duration-500 md:absolute md:inset-0 md:aspect-auto md:size-full md:object-[65%_center] ${
                  idx === active ? "opacity-100" : "pointer-events-none hidden opacity-0 md:block"
                }`}
              />
            ))}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-3/5 bg-gradient-to-r from-bg-warm/90 via-bg-warm/60 to-transparent md:block"
            />
            <div className="relative z-10 flex h-full flex-col justify-center px-6 py-8 text-center md:max-w-[36rem] md:px-14 md:text-left">
              <p className="caps text-muted">{current.eyebrow}</p>
              <h1 className="mt-3 font-display text-display-lg font-medium leading-[1.08] md:text-[clamp(40px,4.4vw,62px)]">
                {current.headline}
              </h1>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft md:mx-0 md:text-base">
                {current.note}
              </p>
              <div className="mt-7">
                <Link
                  to={current.to}
                  className="inline-flex items-center justify-center bg-ink px-7 py-3.5 font-sans text-nav font-medium uppercase tracking-caps text-surface hover:bg-ink-soft"
                >
                  {current.cta}
                </Link>
              </div>
            </div>
            <div className="absolute right-5 bottom-5 z-10 hidden gap-2 md:flex">
              <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className={roundButton}>
                <ChevronLeft size={18} strokeWidth={1.5} />
              </button>
              <button type="button" aria-label="Next slide" onClick={() => go(1)} className={roundButton}>
                <ChevronRight size={18} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show slide ${idx + 1}: ${slide.label}`}
              aria-current={idx === active ? "true" : undefined}
              onClick={() => setActive(idx)}
              className={`h-2 rounded-full transition-all duration-200 ${
                idx === active ? "w-7 bg-ink" : "w-2 bg-ink/20 hover:bg-ink/40"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Bestsellers carousel */}
      <section className="relative mx-auto max-w-page overflow-hidden">
        <Dots className="top-6 -right-10 h-56 w-56" />
        <div className="page-shell relative py-12 md:py-section">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="caps text-muted">Most ordered</p>
              <h2 className="mt-2 text-display md:text-[2.6rem]">Bestsellers</h2>
            </div>
            <Link
              to="/shop?sort=popular"
              className="caps inline-flex items-center gap-1.5 text-ink-soft hover:text-ink"
            >
              View all <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>
          {error ? (
            <ErrorMessage message={error.message} />
          ) : (
            <ProductCarousel products={data?.products || []} loading={isLoading} label="Bestsellers" />
          )}
          {data?.products?.length === 0 && <p>Our shelves are empty today.</p>}
        </div>
      </section>

      {/* Brew guide: honest pairing of brew methods to real roast filters */}
      <section className="relative mx-auto max-w-page overflow-hidden bg-bg-warm">
        <Dots className="bottom-10 -left-14 h-60 w-60" />
        <div className="page-shell relative grid items-center gap-10 py-12 md:grid-cols-2 md:gap-14 md:py-section lg:gap-16">
          <div>
            <p className="caps text-ink-soft">New to specialty coffee?</p>
            <h2 className="mt-3 text-[2.25rem] leading-[1.1] text-ink md:text-[2.75rem] lg:text-[3.25rem]">
              Find the roast that fits <em>your brew.</em>
            </h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink">
              Start with how you make coffee at home. Each method tastes best with a different roast.
            </p>
            <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
              {brews.map(([method, roast, query], i) => (
                <li key={method}>
                  <Link to={"/shop?" + query} className="group flex items-center gap-5 py-4 md:py-5">
                    <span className="w-7 font-display text-xl italic text-ink-soft">0{i + 1}</span>
                    <span className="flex-1">
                      <span className="block text-lg font-semibold text-ink">{method}</span>
                      <span className="block text-[0.9375rem] text-ink-soft">{roast}</span>
                    </span>
                    <ArrowRight
                      size={20}
                      strokeWidth={1.5}
                      className="text-ink-soft transition-colors group-hover:text-ink"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/shop?category=coffee&roastLevel=Medium" className="action mt-8">
              Start with a medium roast
            </Link>
          </div>
          <img
            src="/feature-brew.webp"
            alt="French press, moka pot, steel filter and pour-over dripper on a linen cloth"
            width="1152"
            height="864"
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full rounded-t-full object-cover sm:aspect-[5/4] md:aspect-[5/6]"
          />
        </div>
      </section>

      {/* Estate story */}
      <section className="relative mx-auto max-w-page overflow-hidden">
        <Dots className="top-24 -left-10 h-72 w-72" />
        <Dots className="-right-16 bottom-24 h-80 w-80" />
        <div className="page-shell relative py-12 text-center md:py-section">
          <p className="caps text-muted">From the estates</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-display md:text-[2.6rem]">
            Grown in the hills, roasted <em>close to home.</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-soft">
            Our coffees come from estates in Chikmagalur, Coorg and the Nilgiris, and our teas from
            gardens in Assam and Darjeeling, roasted and packed in small batches.
          </p>
          <div className="scallop-bottom mt-10 overflow-hidden bg-bg-linen">
            <img
              src="/estate-story.webp"
              alt="Coffee cherries drying on raised beds at a misty Western Ghats estate"
              width="1344"
              height="756"
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover md:aspect-[21/9]"
            />
          </div>
          <Link to="/shop" className="action mt-10">
            Explore the collection
          </Link>
        </div>
      </section>
    </>
  );
}
