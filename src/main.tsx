import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Menu,
  X,
  SlidersHorizontal,
  Check,
  Plus,
  Minus,
} from "lucide-react";
import {
  now,
  day,
  types,
  coaches,
  plans,
  compare,
  calendar,
  credits,
  restore,
  cancel,
  reserve,
  check,
  remaining,
  type Session,
  type Booking,
} from "./model";
import "@fontsource-variable/inter";
import "@fontsource/anton/latin.css";
import "./style.css";

function Logo() {
  return (
    <svg aria-label="FORM" role="img" viewBox="0 0 413 100" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M0 2H82V24H27V41H73V62H27V98H0Z M133 0C164 0 185 21 185 50S164 100 133 100 81 79 81 50 102 0 133 0 M133 23C118 23 109 34 109 50S118 77 133 77 157 66 157 50 148 23 133 23 M191 2H241Q280 2 280 35Q280 56 260 64L284 98H252L232 68H218V98H191Z M218 24V47H239Q252 47 252 35Q252 24 239 24Z M288 2H324L351 58L377 2H413V98H387V40L361 98H340L314 40V98H288Z"
      />
    </svg>
  );
}
const links = ["Classes", "Schedule", "Coaches", "Membership", "Studio"];
const time = (s: Session) => s.start.toFormat("h:mm a");
const blank = {
  Type: "",
  Coach: "",
  Time: "",
  Intensity: "",
  open: false,
  easy: false,
};
type Filter = typeof blank;
type Panel =
  | "menu"
  | "bookings"
  | "filters"
  | { coach: number }
  | { session: Session }
  | null;
function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("form:" + key) || "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
function persist(key: string, data: unknown) {
  try {
    localStorage.setItem("form:" + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
const options = {
  Type: types.map((t) => t.name),
  Coach: coaches.map((c) => c[0]),
  Time: ["Morning", "Afternoon", "Evening"],
  Intensity: ["Low", "Moderate", "High"],
};
function App() {
  const [clock, tick] = useState(now),
    [date, setDate] = useState(now),
    [list, setList] = useState<Booking[]>(() => read("bookings", [])),
    [filters, setFilters] = useState<Filter>(() => read("filters", blank)),
    [draft, edit] = useState(blank),
    [panel, setPanel] = useState<Panel>(null),
    [notice, say] = useState(""),
    [active, select] = useState(0),
    [room, setRoom] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  function open(p: Panel) {
    say("");
    setPanel(p);
  }
  useEffect(() => {
    const id = setInterval(() => tick(now()), 10000);
    const sync = () => {
      setList(read("bookings", []));
      tick(now());
    };
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      clearInterval(id);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);
  useEffect(() => {
    const el = dialog.current!;
    if (panel) {
      el.showModal();
      el.scrollTop = 0;
      el.querySelector("button")?.focus();
    } else el.close();
  }, [panel]);
  const future = Array.from({ length: 15 }, (_, i) =>
    day(clock.plus({ days: i })),
  )
    .flat()
    .filter((s) => s.id > +clock);
  const next =
    future.find((s) => s.left && !check(s, list, clock)) ??
    future.find((s) => s.left)!;
  const upcoming = list
    .filter((b) => b.id > +clock)
    .sort((a, b) => a.id - b.id);
  const today = clock.startOf("day");
  const offset = Math.max(
    0,
    Math.floor(date.startOf("day").diff(today, "days").days / 7),
  );
  const days = Array.from({ length: 7 }, (_, i) =>
    today.plus({ days: i + offset * 7 }),
  );
  const chosen = +date < +today ? today : date;
  const count = Object.values(filters).filter(Boolean).length;
  const visible = (s: Session) =>
    s.id > +clock &&
    (!filters.Type || s.info.name === filters.Type) &&
    (!filters.Coach || coaches[s.coach][0] === filters.Coach) &&
    (!filters.Time || s.period === filters.Time) &&
    (!filters.Intensity || s.info.intensity === filters.Intensity) &&
    (!filters.easy || s.info.level !== "Intermediate") &&
    (!filters.open || remaining(s, list) > 0);
  function apply(f: Filter) {
    setFilters(f);
    persist("filters", f);
    open(null);
  }
  function goto(f: Partial<Filter>, s: Session) {
    apply({ ...blank, ...f });
    setDate(s.start);
    location.hash = "schedule";
    document.getElementById("schedule")?.scrollIntoView();
  }
  function save(items: Booking[], message: string) {
    if (!persist("bookings", items)) {
      say("Storage unavailable. Enable browser storage to reserve.");
      return;
    }
    setList(items);
    say(message);
  }
  const nav = links.map((l) => (
    <a key={l} href={"#" + l.toLowerCase()} onClick={() => open(null)}>
      {l}
    </a>
  ));
  const training = types[active],
    sessions = future.filter((s) => s.t === active);
  const coach =
    panel && typeof panel === "object" && "coach" in panel ? panel.coach : -1;
  const current =
    panel && typeof panel === "object" && "session" in panel
      ? panel.session
      : null;
  const booked = list.find((b) => b.id === current?.id);
  const profileSessions = future.filter((s) => s.coach === coach);
  function rows(items: Session[]) {
    return items.map((s) => (
      <button className="row" key={s.id} onClick={() => open({ session: s })}>
        <span>
          {s.start.toFormat("ccc d LLL")} · {time(s)}
          <small>
            FORM {s.info.name} / {coaches[s.coach][0]}
          </small>
        </span>
        {list.some((b) => b.id === s.id)
          ? "Manage"
          : s.left
            ? s.left + (s.left === 1 ? " spot" : " spots")
            : "Waitlist"}
        <ArrowUpRight />
      </button>
    ));
  }
  const rooms = [
    "Training floor",
    "Equipment",
    "Locker rooms",
    "Recovery",
    "Movement studio",
  ];
  return (
    <>
      <header>
        <a href="#home" aria-label="FORM home" className="brand">
          <Logo />
        </a>
        <nav>{nav}</nav>
        <div className="actions">
          <button
            className="account"
            aria-label="My bookings"
            onClick={() => open("bookings")}
          >
            <CalendarDays size={19} />
            <span>My bookings</span>
            {upcoming.length > 0 && <b>{upcoming.length}</b>}
          </button>
          <a className="btn" href="#schedule">
            Book a class <ArrowUpRight />
          </a>
          <button
            className="hamb"
            aria-label="Menu"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <section id="home">
          <div className="campaign">
            <div className="label">
              <i />
              Strength &amp; Movement <em /> Austin, TX
            </div>
            <Logo />
            <h1>
              Built through
              <br />
              movement<span>.</span>
            </h1>
            <div className="ctas">
              <a className="btn" href="#schedule">
                Book your first class <ArrowUpRight />
              </a>
              <a href="#studio" className="under">
                Explore the studio <ArrowDown size={17} />
              </a>
            </div>
          </div>
          <div className="ticker">
            <button onClick={() => open({ session: next })}>
              <span className="label">
                <b />
                Next class
              </span>
              <strong>FORM {next.info.name}</strong>
              <span>
                {next.start.hasSame(clock, "day")
                  ? "Today"
                  : next.start.hasSame(clock.plus({ days: 1 }), "day")
                    ? "Tomorrow"
                    : next.start.toFormat("ccc")}{" "}
                · {time(next)} CT
              </span>
              <ArrowUpRight size={19} />
            </button>
            <a className="label" href="#about">
              Scroll to explore <ArrowDown size={17} />
            </a>
          </div>
        </section>
        <section id="about">
          <img
            loading="lazy"
            src="./class5.webp"
            alt="Chalked hand on the bar"
          />
          <div>
            <div className="label">01 / Philosophy</div>
            <h2>Movement with intention.</h2>
            <p>
              FORM is a small-group training studio in Austin, Texas. We pair
              progressive strength work with the quieter practice of control,
              mobility and recovery.
            </p>
            <p>
              With ten to sixteen places per class, your coach has time to watch
              each rep, adjust your setup and get to know how you move.
            </p>
          </div>
        </section>
        <section id="classes" className="dark">
          <div className="label">02 / Training collection</div>
          <div className="split">
            <div>
              {types.map((t, i) => (
                <button
                  key={i}
                  className="directory"
                  aria-pressed={active === i}
                  onClick={() => select(i)}
                >
                  FORM {t.name}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            <div key={active} className="feature">
              <img
                loading="lazy"
                src={"./class" + active + ".webp"}
                alt={"FORM " + training.name}
              />
              <p>{training.description}</p>
              <strong>
                {training.minutes} min · {training.intensity} intensity ·{" "}
                {training.level}
              </strong>
              <p>
                {training.equipment}
                <br />
                {training.staff.map((i) => coaches[i][0]).join(" / ")}
              </p>
              {rows(sessions.slice(0, 2))}
              <button
                className="btn"
                onClick={() => goto({ Type: training.name }, sessions[0])}
              >
                All {training.name} sessions <ArrowRight />
              </button>
            </div>
          </div>
        </section>
        <section id="schedule">
          <div className="label">03 / Austin, TX · Central time</div>
          <div className="between">
            <h2>Schedule</h2>
            <button className="under" onClick={() => open("bookings")}>
              My bookings · {credits(list)} credits <CalendarDays />
            </button>
          </div>
          <div className="tools">
            <button
              aria-label="Previous week"
              disabled={offset === 0}
              onClick={() => setDate(chosen.minus({ weeks: 1 }))}
            >
              <ChevronLeft />
            </button>
            <strong>
              {days[0].toFormat("LLL d")} – {days[6].toFormat("LLL d, yyyy")}
            </strong>
            <button
              aria-label="Next week"
              onClick={() => setDate(chosen.plus({ weeks: 1 }))}
            >
              <ChevronRight />
            </button>
            <button onClick={() => setDate(now())}>Today</button>
            <button
              onClick={() => {
                edit(filters);
                open("filters");
              }}
            >
              <SlidersHorizontal size={17} /> Filters {count || ""}
            </button>
          </div>
          {count > 0 && (
            <div className="tags">
              {[
                filters.Type,
                filters.Coach,
                filters.Time,
                filters.Intensity,
                filters.open && "Available",
                filters.easy && "Beginner-friendly",
              ]
                .filter(Boolean)
                .join(" · ")}{" "}
              <button onClick={() => apply(blank)}>Reset all ×</button>
            </div>
          )}
          <div className="week">
            {days.map((d) => (
              <button
                key={+d}
                aria-label={d.toFormat("cccc LLLL d")}
                aria-pressed={chosen.hasSame(d, "day")}
                onClick={() => setDate(d)}
              >
                {d.toFormat("ccc")}
                <strong>{d.day}</strong>
              </button>
            ))}
          </div>
          <div className="grid">
            {days.map((d) => {
              const items = day(d).filter(visible);
              return (
                <div
                  key={+d}
                  className={chosen.hasSame(d, "day") ? "selected" : ""}
                >
                  {items.map((s) => {
                    const mine = list.find((b) => b.id === s.id);
                    return (
                      <button
                        className="slot"
                        aria-label={
                          d.toFormat("ccc LLL d") +
                          " " +
                          time(s) +
                          " " +
                          s.info.name +
                          " with " +
                          coaches[s.coach][0] +
                          (mine ? " Manage" : s.left ? " Book" : " Waitlist")
                        }
                        key={s.id}
                        onClick={() => open({ session: s })}
                      >
                        <strong>{time(s)}</strong>
                        <span>
                          {s.info.name}
                          <small>
                            {coaches[s.coach][0]} · {s.info.minutes} min
                          </small>
                        </span>
                        <small>
                          {mine
                            ? mine.wait
                              ? "Waitlisted"
                              : "Booked"
                            : s.left
                              ? s.left + (s.left === 1 ? " spot" : " spots")
                              : "Sold out"}
                          <b>
                            {mine ? "Manage" : s.left ? "Book" : "Waitlist"} ↗
                          </b>
                        </small>
                      </button>
                    );
                  })}
                  {!items.length && (
                    <div className="empty">
                      {+d.endOf("day") < +clock ? "Past date" : "No sessions"}
                      {count > 0 && (
                        <button onClick={() => apply(blank)}>
                          Reset filters
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button
            className="under"
            onClick={() => setDate(chosen.plus({ weeks: 1 }))}
          >
            Next week <ArrowRight />
          </button>
        </section>
        <section id="coaches" className="dark">
          <div className="label">04 / The team</div>
          <h2>Coaches</h2>
          <div className="portraits">
            {coaches.map(([name], i) => (
              <button key={i} onClick={() => open({ coach: i })}>
                <img loading="lazy" src={"./coach" + i + ".webp"} alt="" />
                <strong>
                  {name} <ArrowUpRight />
                </strong>
                <small>
                  {types
                    .filter((t) => t.staff.includes(i))
                    .map((t) => t.name)
                    .join(" / ")}
                </small>
              </button>
            ))}
          </div>
        </section>
        <Membership />
        <section id="studio">
          <div className="label">06 / East Austin</div>
          <h2>The studio</h2>
          <div className="rooms">
            {rooms.map((r, i) => (
              <button
                key={i}
                aria-pressed={room === i}
                onClick={() => setRoom(i)}
              >
                {r}
              </button>
            ))}
          </div>
          <img
            loading="lazy"
            key={room}
            src={room === 4 ? "./class2.webp" : "./studio" + room + ".webp"}
            alt={rooms[room]}
          />
          <div className="details">
            <p>
              1408 E. Sixth Street
              <br />
              Austin, TX 78702
            </p>
            <p>
              Mon – Fri · 5:30 AM – 8 PM
              <br />
              Sat – Sun · 7 AM – 5 PM
            </p>
            <p>
              Towels, showers &amp; secure lockers
              <br />
              Filtered water, sauna &amp; cold plunge
            </p>
          </div>
        </section>
        <section id="faq">
          <h2>FAQs</h2>
          {[
            [
              "Where should I start?",
              "Try Foundations for a guided introduction. Arrive 15 minutes early to meet your coach.",
            ],
            [
              "What should I bring?",
              "Bring water and clean trainers. Pilates requires grip socks. Towels and equipment are included.",
            ],
            [
              "How do credits work?",
              "You start with eight demo credits. Reservations use one each. Waitlists use none and do not automatically convert. Cancel before class to restore a credit.",
            ],
            [
              "Is my booking real?",
              "This is a fictional studio. Bookings stay in this browser. No payment or personal details are collected.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="dark">
        <a className="footer-logo" href="#home" aria-label="FORM home">
          <Logo />
        </a>
        <nav aria-label="Footer">
          {nav}
          <a href="#faq">FAQs</a>
        </nav>
        <p>
          hello@form.example <span>(512) 555-0148</span>
        </p>
        <div className="footer-base">
          <small>
            FORM © {clock.year} · Fictional portfolio project. All reservations
            and memberships are simulated.
          </small>
          <a href="#home">
            Back to top <ArrowDown size={15} />
          </a>
        </div>
      </footer>
      <dialog
        ref={dialog}
        aria-label="FORM studio"
        onCancel={() => open(null)}
        onClick={(e) => {
          if (e.target === dialog.current) open(null);
        }}
      >
        <article>
          <button
            className="close"
            aria-label="Close"
            onClick={() => open(null)}
          >
            <X />
          </button>
          {panel === "menu" && (
            <nav>
              {nav}
              <a href="#faq" onClick={() => open(null)}>
                FAQs
              </a>
            </nav>
          )}
          {panel === "bookings" && (
            <>
              <h3>My bookings</h3>
              <p>{credits(list)} demo credits remaining · Austin time</p>
              {upcoming.length ? (
                upcoming.map((b) => (
                  <div key={b.id}>
                    <div className="label">
                      {b.wait ? "Waitlisted" : "Confirmed"}
                    </div>
                    {rows([restore(b.id)])}
                  </div>
                ))
              ) : (
                <p>No upcoming reservations.</p>
              )}
              <a className="btn" href="#schedule" onClick={() => open(null)}>
                Browse schedule <ArrowRight />
              </a>
            </>
          )}
          {panel === "filters" && (
            <>
              <h3>Filters</h3>
              {(Object.keys(options) as (keyof typeof options)[]).map((k) => (
                <fieldset key={k}>
                  <legend>{k}</legend>
                  {options[k].map((v) => (
                    <button
                      key={v}
                      aria-pressed={draft[k] === v}
                      onClick={() =>
                        edit({ ...draft, [k]: draft[k] === v ? "" : v })
                      }
                    >
                      {v}
                    </button>
                  ))}
                </fieldset>
              ))}
              <label>
                <input
                  type="checkbox"
                  checked={draft.open}
                  onChange={() => edit({ ...draft, open: !draft.open })}
                />{" "}
                Available spaces only
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={draft.easy}
                  onChange={() => edit({ ...draft, easy: !draft.easy })}
                />{" "}
                Beginner-friendly
              </label>
              <div className="between">
                <button onClick={() => edit(blank)}>Reset all</button>
                <button className="btn" onClick={() => apply(draft)}>
                  Apply filters <Check />
                </button>
              </div>
            </>
          )}
          {coach >= 0 && (
            <>
              <img
                className="portrait"
                src={"./coach" + coach + ".webp"}
                alt=""
              />
              <h3>{coaches[coach][0]}</h3>
              <strong>
                {types
                  .filter((t) => t.staff.includes(coach))
                  .map((t) => t.name)
                  .join(" / ")}
              </strong>
              <p>
                {coaches[coach][1]} {coaches[coach][2]}
              </p>
              <div className="label">Upcoming · Central time</div>
              {rows(profileSessions.slice(0, 3))}
              <button
                className="btn"
                onClick={() =>
                  goto({ Coach: coaches[coach][0] }, profileSessions[0])
                }
              >
                View coach schedule <ArrowRight />
              </button>
            </>
          )}
          {current && (
            <>
              <img src={"./class" + current.t + ".webp"} alt="" />
              <h3>FORM {current.info.name}</h3>
              <strong>
                {current.start.toFormat("ccc, LLL d · h:mm a")} CT ·{" "}
                {current.info.minutes} min
              </strong>
              <p>{current.info.description}</p>
              <button
                className="coach"
                onClick={() => open({ coach: current.coach })}
              >
                <img src={"./coach" + current.coach + ".webp"} alt="" />
                <span>
                  {coaches[current.coach][0]}
                  <small>{coaches[current.coach][2]}</small>
                </span>
                <ArrowUpRight />
              </button>
              <p>
                Bring water and{" "}
                {current.t === 2 ? "grip socks" : "clean trainers"}.<br />
                {remaining(current, list)} of {current.capacity} spaces left ·{" "}
                {credits(list)} demo credits
              </p>
              {notice && (
                <p role="status" className="notice">
                  {notice}
                </p>
              )}
              {booked ? (
                <>
                  <strong>
                    {booked.wait ? "On the waitlist" : "Booking confirmed"}
                  </strong>
                  <div className="between">
                    {!booked.wait && (
                      <a
                        className="under"
                        href={
                          "data:text/calendar;charset=utf-8," +
                          encodeURIComponent(calendar(current))
                        }
                        download="form.ics"
                      >
                        Download ICS <ArrowDown size={16} />
                      </a>
                    )}
                    <button
                      className="under"
                      onClick={() =>
                        save(
                          cancel(current.id, list),
                          booked.wait
                            ? "Removed from waitlist."
                            : "Booking cancelled. Credit restored.",
                        )
                      }
                    >
                      {booked.wait ? "Leave waitlist" : "Cancel booking"}
                    </button>
                  </div>
                </>
              ) : check(current, list, clock) ? (
                <p>{check(current, list, clock)}</p>
              ) : (
                <button
                  className="btn"
                  onClick={() => {
                    try {
                      save(
                        reserve(current, list),
                        current.left
                          ? "You’re booked. One credit used."
                          : "Waitlist joined. No credits used.",
                      );
                    } catch (e) {
                      say(String(e));
                    }
                  }}
                >
                  {current.left
                    ? "Confirm booking · 1 credit"
                    : "Join waitlist"}{" "}
                  <ArrowUpRight />
                </button>
              )}
              <small>Simulated only · Saved on this device</small>
            </>
          )}
        </article>
      </dialog>
    </>
  );
}
function Membership() {
  const [weekly, set] = useState(2),
    visits = weekly * 4,
    { costs, best } = compare(visits);
  return (
    <section id="membership">
      <div className="label">05 / Membership</div>
      <h2>Find your form.</h2>
      <div className="between">
        <strong>How often do you want to train?</strong>
        <div className="step">
          <button
            aria-label="Decrease attendance"
            disabled={weekly === 0.5}
            onClick={() => set(weekly - 0.5)}
          >
            <Minus />
          </button>
          {weekly}× / week
          <button
            aria-label="Increase attendance"
            disabled={weekly === 7}
            onClick={() => set(weekly + 0.5)}
          >
            <Plus />
          </button>
        </div>
      </div>
      <p aria-live="polite">
        For {visits} visits in four weeks, <strong>{plans[best][0]}</strong>{" "}
        costs the least at ${costs[best]}. Each extra visit costs $28.
      </p>
      <div className="plans">
        {plans.map(([name, price, n], i) => (
          <div key={name} className={i === best ? "best" : ""}>
            <div className="label">
              {i === best
                ? "Recommended"
                : n === 0
                  ? "Pay as you go"
                  : price + " USD / month"}
            </div>
            <h3>{name}</h3>
            {!n
              ? "$28 per class"
              : "$" +
                price +
                " / " +
                (isFinite(n) ? n : "unlimited") +
                " classes"}
            <hr />
            <strong>${costs[i]} estimated</strong>
            <small>
              ${(costs[i] / visits).toFixed(2)} / class ·{" "}
              {Math.max(0, visits - n)} drop-ins
            </small>
          </div>
        ))}
      </div>
      <a href="#schedule" className="btn">
        Try a class <ArrowUpRight />
      </a>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
