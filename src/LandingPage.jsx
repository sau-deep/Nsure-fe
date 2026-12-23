import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Heart,
  HeartHandshake,
  HeartPulse,
  Plus,
  Minus,
  Menu,
  X,
  Check,
  ArrowDown,
  UserRound,
  Users,
  Infinity as InfinityIcon,
  Landmark,
} from "lucide-react";
import { createScope, createTimeline, stagger } from "animejs";
import Wordmark from "./ui/Wordmark";
import { request } from "./api";
import { useCalmMotion } from "./ui/animated";
import "./landing.css";

// Products name their "need" icon (need_icon in the database); this maps the name to a component.
const needIcons = {
  Users,
  Infinity: InfinityIcon,
  Heart,
  HeartHandshake,
  HeartPulse,
  Landmark,
  ShieldCheck,
};

// The landing cards are the products with a featured_order; the rest are named below the cards.
function splitFeatured(products) {
  const featured = products
    .filter((product) => product.featuredOrder != null)
    .sort((a, b) => a.featuredOrder - b.featuredOrder);
  if (!featured.length)
    return { featured: products.slice(0, 3), others: products.slice(3) };
  return {
    featured,
    others: products.filter((product) => product.featuredOrder == null),
  };
}

function listNames(names) {
  if (names.length < 2) return names.join("");
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}

const questions = [
  [
    "How do I choose the right cover?",
    "Start with what matters most to you: support for your family, funeral costs, or everyday expenses during a hospital stay. Explore the options above, then sign in to see the products available to your account. Always review the product terms, eligibility, exclusions, and waiting periods before buying.",
  ],
  [
    "I’m already a customer. Where do I sign in?",
    "Choose Customer login at the top of this page. Use your username and the password you chose when you set up your account. Your portal brings together the cover available to you and your existing policies.",
  ],
  [
    "What do I need before I can buy cover?",
    "You need a nsurely customer account and a completed identity check. If your identity check is still pending, your nsurely administrator will need to verify it before you can purchase cover.",
  ],
  [
    "Where can the nsurely team access the workspace?",
    "Choose Admin login at the top of the page. The operations workspace uses your staff account. Customers should use Customer login.",
  ],
];

function Brand() {
  return (
    <a className="lp-brand" href="#/home" aria-label="nsurely home">
      <Wordmark />
    </a>
  );
}

function CoverCard({ item, flipped, setFlipped }) {
  const frontAction = useRef(null);
  const backAction = useRef(null);
  const returnFocus = useRef(false);
  useEffect(() => {
    if (flipped) {
      returnFocus.current = false;
      backAction.current?.focus({ preventScroll: true });
    } else if (returnFocus.current)
      frontAction.current?.focus({ preventScroll: true });
  }, [flipped]);
  const Icon = needIcons[item.icon] || ShieldCheck;
  const headline = (item.tagline || item.highlight || item.name).split("\n");
  return (
    <article
      id={"cover-" + encodeURIComponent(item.name)}
      aria-label={item.name}
      className={`lp-flip-card ${flipped ? "is-flipped" : ""}`}
    >
      <div className="lp-flip-inner">
        <div
          className="lp-card-face lp-card-front"
          inert={flipped ? true : undefined}
          aria-hidden={flipped}
        >
          <div className="lp-card-top">
            <span>
              <Icon size={17} />
              {item.name}
            </span>
          </div>
          <h3>
            {headline.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </h3>
          <div className="lp-card-image">
            {item.image ? (
              <img
                src={item.image}
                alt=""
                loading="lazy"
                style={{ objectPosition: item.imageFocus || "center" }}
              />
            ) : (
              <div className="product-fallback" aria-hidden="true">
                <Icon size={52} />
              </div>
            )}
          </div>
          <button
            ref={frontAction}
            className="lp-card-action"
            onClick={() => setFlipped(true)}
            aria-label={`Explore ${item.name}`}
            aria-expanded={flipped}
          >
            <span>
              Explore cover
              {item.premium && (
                <small className="lp-card-price">{item.premium} / month</small>
              )}
            </span>
            <span className="lp-round-arrow">
              <ArrowUpRight size={19} />
            </span>
          </button>
        </div>
        <div
          className="lp-card-face lp-card-back"
          inert={!flipped ? true : undefined}
          aria-hidden={!flipped}
        >
          {item.highlight && (
            <span className="lp-kicker">{item.highlight}</span>
          )}
          <h3>{item.name}</h3>
          <p>{item.summary}</p>
          <ul>
            {item.benefits.map((point) => (
              <li key={point}>
                <Check size={16} />
                {point}
              </li>
            ))}
          </ul>
          <small>
            {item.cover && "Cover " + item.cover + ". "}
            Eligibility, exclusions and policy terms apply.
          </small>
          <a
            ref={backAction}
            className="lp-button lp-button-dark"
            href="#/login/customer"
          >
            View in customer portal <ArrowUpRight size={17} />
          </a>
          <button
            className="lp-text-button"
            onClick={() => {
              returnFocus.current = true;
              setFlipped(false);
            }}
            aria-label={`Back to ${item.name}`}
          >
            <ArrowLeft size={16} /> Back to cover
          </button>
        </div>
      </div>
    </article>
  );
}

function CoverPlaceholder() {
  return (
    <div className="lp-flip-card lp-card-loading" aria-hidden="true">
      <div className="lp-card-face" />
    </div>
  );
}

export default function LandingPage({ section = "home" }) {
  const root = useRef(null);
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState(false);
  const [openQuestion, setOpenQuestion] = useState(0);
  const calm = useCalmMotion();
  // null while loading; the public endpoint needs no sign-in.
  const [products, setProducts] = useState(null);
  const { featured, others } = splitFeatured(products || []);

  useEffect(() => {
    let live = true;
    request(null, "/public/products")
      .then(({ data }) => live && setProducts(Array.isArray(data) ? data : []))
      .catch(() => live && setProducts([]));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (calm) return;
    const scope = createScope({ root }).add(() => {
      createTimeline({ defaults: { ease: "out(3)", duration: 580 } }).add(
        ".lp-hero-reveal",
        {
          opacity: { from: 0.25, to: 1 },
          y: { from: 14, to: 0 },
          delay: stagger(75),
        },
      );
    });
    return () => scope.revert();
  }, [calm]);

  useEffect(() => {
    setMenu(false);
    if (["cover", "how-it-works", "questions"].includes(section)) {
      document
        .getElementById(section)
        ?.scrollIntoView({ behavior: calm ? "instant" : "smooth" });
    } else window.scrollTo({ top: 0, behavior: "instant" });
  }, [section]);

  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <div
      className="lp"
      ref={root}
      role="document"
      onClick={(event) => {
        const anchor = event.target.closest("a");
        const href = anchor?.getAttribute("href");
        if (
          href === location.hash &&
          /^#\/(home|cover|how-it-works|questions)$/.test(href)
        ) {
          event.preventDefault();
          if (href === "#/home")
            window.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
          else
            document
              .getElementById(href.slice(2))
              ?.scrollIntoView({ behavior: calm ? "instant" : "smooth" });
          setMenu(false);
        }
      }}
    >
      <a
        className="lp-skip"
        href="#lp-main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("lp-main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="lp-header">
        <div className="lp-nav-wrap">
          <Brand />
          <button
            className="lp-menu-toggle"
            aria-label={menu ? "Close navigation" : "Open navigation"}
            aria-expanded={menu}
            aria-controls="landing-navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav
            className={"lp-navigation " + (menu ? "is-open" : "")}
            id="landing-navigation"
            aria-label="Main navigation"
          >
            <div className="lp-nav-links">
              <a href="#/cover">Our cover</a>
              <a href="#/how-it-works">How it works</a>
              <a href="#/questions">Good to know</a>
            </div>
            <div className="lp-nav-actions">
              <a
                className="lp-button lp-button-dark lp-login"
                href="#/login/admin"
              >
                <UserRound size={17} /> Admin login
              </a>
              <a
                className="lp-button lp-button-dark lp-login"
                href="#/login/customer"
              >
                Customer login <ArrowUpRight size={17} />
              </a>
            </div>
          </nav>
        </div>
      </header>

      <main id="lp-main" tabIndex={-1}>
        <section className="lp-hero" data-enter="">
          <div className="lp-hero-visual">
            <img src="/brand/family.jpg" alt="" fetchPriority="high" />
            <div className="lp-container">
              <div className="lp-hero-copy">
                <h1 className="lp-hero-reveal">
                  Life happens.
                  <br />
                  <em>Live it fully.</em>
                </h1>
                <p className="lp-hero-reveal lp-hero-description">
                  Find insurance that fits your life, from protecting your
                  family’s future to covering a hospital stay.
                </p>
                <div className="lp-hero-actions lp-hero-reveal">
                  <a className="lp-button lp-button-sun" href="#/cover">
                    Find your cover <ArrowRight size={20} />
                  </a>
                  <a
                    className="lp-button lp-button-plain"
                    href="#/how-it-works"
                  >
                    How it works <ArrowDown size={17} />
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div
            className="lp-shortcuts lp-container"
            role="group"
            aria-label="Featured cover"
          >
            {featured.slice(0, 3).map((item) => {
              const Icon = needIcons[item.icon] || ShieldCheck;
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setSelected(item.name);
                    const card = document.getElementById(
                      "cover-" + encodeURIComponent(item.name),
                    );
                    card?.scrollIntoView({
                      block: "center",
                      behavior: calm ? "instant" : "smooth",
                    });
                    if (selected === item.name)
                      card
                        ?.querySelector(".lp-card-back a")
                        ?.focus({ preventScroll: true });
                  }}
                >
                  <Icon size={28} strokeWidth={1.55} />
                  <span>
                    {item.name}
                    {item.premium && <small>{item.premium} / month</small>}
                  </span>
                  <ArrowUpRight size={19} />
                </button>
              );
            })}
            {products && !featured.length && (
              <a href="#/login/customer">
                See cover in your customer portal <ArrowRight size={18} />
              </a>
            )}
          </div>
        </section>

        <section className="lp-cover lp-container" id="cover">
          <div className="lp-section-heading">
            <h2>
              Explore our <em>cover</em>
            </h2>
            <p>
              Compare monthly premiums and see what each plan covers before you
              apply.
            </p>
          </div>
          {products && !featured.length ? (
            <p className="lp-cover-empty" role="status">
              Our cover options are not available to show right now. Sign in to
              see the products available to your account.
            </p>
          ) : (
            <div className="lp-cover-grid" aria-busy={!products}>
              {products
                ? featured.map((item) => (
                    <CoverCard
                      key={item.name}
                      item={item}
                      flipped={selected === item.name}
                      setFlipped={(open) =>
                        setSelected(open ? item.name : null)
                      }
                    />
                  ))
                : [0, 1, 2].map((key) => <CoverPlaceholder key={key} />)}
            </div>
          )}
          <div className="lp-cover-bottom">
            <p>
              {!products
                ? null
                : others.length
                  ? `Your portal also lists ${listNames(others.map((p) => p.name))}.`
                  : "Sign in to see all the cover available to your account."}
            </p>
            <a href="#/login/customer">
              See all cover <ArrowUpRight size={17} />
            </a>
          </div>
        </section>

        <section className="lp-how" id="how-it-works">
          <div className="lp-container lp-how-grid">
            <div className="lp-how-heading">
              <h2>
                How to <em>get covered</em>
              </h2>
              <a className="lp-button lp-button-dark" href="#/signup">
                Create an account <ArrowUpRight size={18} />
              </a>
            </div>
            <div className="lp-steps">
              {[
                [
                  "01",
                  "Compare cover",
                  "Check the monthly premium, benefits and exclusions for the people you want to insure.",
                ],
                [
                  "02",
                  "Verify your identity",
                  "Sign in or create an account. Upload your identity document for the team to check.",
                ],
                [
                  "03",
                  "Request your cover",
                  "Review the terms and submit your application. You can follow its progress in your portal.",
                ],
              ].map(([number, title, text]) => (
                <div className="lp-step" key={number}>
                  <span>{number}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-faq lp-container" id="questions">
          <div>
            <h2>
              Good to <em>know</em>
            </h2>
          </div>
          <div className="lp-faq-list">
            {questions.map(([q, a], i) => (
              <div
                className={
                  "lp-faq-item " + (openQuestion === i ? "is-open" : "")
                }
                key={q}
              >
                <h3>
                  <button
                    aria-expanded={openQuestion === i}
                    aria-controls={`answer-${i}`}
                    onClick={() =>
                      setOpenQuestion(openQuestion === i ? null : i)
                    }
                  >
                    {q}
                    {openQuestion === i ? (
                      <Minus size={18} />
                    ) : (
                      <Plus size={18} />
                    )}
                  </button>
                </h3>
                <div id={`answer-${i}`} hidden={openQuestion !== i}>
                  <p>{a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-final">
          <div className="lp-container">
            <h2>
              Already have <em>cover?</em>
            </h2>
            <a className="lp-button lp-button-sun" href="#/login/customer">
              Manage your policies <ArrowUpRight size={19} />
            </a>
          </div>
        </section>
      </main>

      <footer className="lp-footer lp-container">
        <div className="lp-footer-top">
          <div>
            <Brand />
          </div>
          <div className="lp-footer-links">
            <a href="#/cover">Our cover</a>
            <a href="#/login/customer">Customer login</a>
            <a href="#/login/admin">Admin login</a>
          </div>
        </div>
        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} nsurely. Insurance services.</span>
          <p>Cover is subject to eligibility and policy terms.</p>
          <a href="#/home">
            Back to top <ArrowUpRight size={16} />
          </a>
        </div>
      </footer>
    </div>
  );
}
