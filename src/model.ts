import { DateTime } from "luxon";
export const zone = "America/Chicago";
export const now = () => DateTime.now().setZone(zone).setLocale("en-US");
export const coaches = [
  [
    "Marcus Reed",
    "A former collegiate sprinter, Marcus brings track precision to the weight room.",
    "Technical, with short cues between sets.",
  ],
  [
    "Elena Cruz",
    "Elena came to coaching through trail running in the Hill Country. She helps members find a sustainable pace.",
    "Upbeat, with clear options for every interval.",
  ],
  [
    "Mina Park",
    "A former dancer, Mina teaches the relationship between breath and stability.",
    "Quiet, precise and attentive to alignment.",
  ],
  [
    "Theo Brooks",
    "Theo started lifting in a garage in East Austin. His sessions build confidence under the bar.",
    "Patient demonstrations and individual feedback.",
  ],
  [
    "Nia Ellis",
    "Nia pairs classical Pilates with joint mobility work drawn from years of climbing.",
    "Deliberate pacing and playful variations.",
  ],
  [
    "Rafael Ortiz",
    "Rafael moved from competitive swimming to coaching adults returning to exercise.",
    "Conversational, with frequent check-ins.",
  ],
];
export const types = [
  {
    name: "Strength",
    minutes: 55,
    intensity: "High",
    level: "Intermediate",
    equipment: "Barbells, plates & benches",
    staff: [0, 3],
    description:
      "Build strength through progressive resistance. Revisit a small set of compound lifts each week and add load as your technique develops.",
  },
  {
    name: "Conditioning",
    minutes: 45,
    intensity: "High",
    level: "Intermediate",
    equipment: "Treadmills, bikes & rowers",
    staff: [1, 0],
    description:
      "Alternate short, measured efforts with active recovery. Learn how to pace intervals across the treadmill, bike and rower.",
  },
  {
    name: "Pilates",
    minutes: 50,
    intensity: "Moderate",
    level: "All levels",
    equipment: "Reformer & straps",
    staff: [2, 4],
    description:
      "Use spring resistance and controlled tempo to develop core stability. Each sequence links breath to precise movement.",
  },
  {
    name: "Mobility",
    minutes: 40,
    intensity: "Low",
    level: "All levels",
    equipment: "Mats, blocks & bands",
    staff: [4, 5],
    description:
      "Explore range of motion in the hips, spine and shoulders through active stretches and slow, supported positions.",
  },
  {
    name: "Foundations",
    minutes: 50,
    intensity: "Moderate",
    level: "Beginner",
    equipment: "Kettlebells & dumbbells",
    staff: [5, 3, 1],
    description:
      "Start with the squat, hinge and press. A coach walks you through setup and technique before a short guided circuit.",
  },
];
export function day(date: DateTime) {
  const d = date.setZone(zone),
    seed = Math.floor(
      d.startOf("day").diff(DateTime.fromISO("2020-01-01", { zone }), "days")
        .days,
    ),
    weekend = d.weekday > 5;
  return (
    weekend
      ? [480, 540, 600, 615, 720, 900]
      : [360, 450, 540, 720, 990, 1050, 1065, 1140]
  ).map((minute, i) => {
    const t =
      i === (weekend ? 3 : 6)
        ? 2
        : [0, 1, 4, 3][(seed + i - Number(weekend && i > 3)) % 4];
    const info = types[t],
      coach =
        t === 2 && [0, 1, 4, 3][(seed + i - 1) % 4] === 3
          ? 2
          : info.staff[(Math.floor(seed / 4) + i) % info.staff.length];
    const start = d
      .startOf("day")
      .set({ hour: Math.floor(minute / 60), minute: minute % 60 });
    return {
      id: start.toMillis(),
      start,
      end: start.plus({ minutes: info.minutes }),
      coach,
      t,
      info,
      left: (seed * 3 + i * 5) % 9,
      capacity: t === 2 ? 10 : 16,
      period:
        minute < 720 ? "Morning" : minute < 1020 ? "Afternoon" : "Evening",
    };
  });
}
export type Session = ReturnType<typeof day>[number];
export type Booking = { id: number; wait: boolean };
export const restore = (id: number) =>
  day(DateTime.fromMillis(id, { zone, locale: "en-US" })).find(
    (s) => s.id === id,
  )!;
export const credits = (list: Booking[]) =>
  8 - list.filter((b) => !b.wait).length;
export const remaining = (s: Session, list: Booking[]) =>
  Math.max(0, s.left - Number(list.some((b) => b.id === s.id && !b.wait)));
export function check(s: Session, list: Booking[], time = now()) {
  if (s.id <= +time) return "This class has already started.";
  if (list.some((b) => b.id === s.id)) return "Already reserved or waitlisted.";
  if (list.some((b) => b.id < +s.end && +restore(b.id).end > s.id))
    return "This overlaps another reservation or waitlist entry.";
  if (s.left && credits(list) <= 0)
    return "No credits left. Cancel a reservation to free a credit.";
  return "";
}
export function reserve(s: Session, list: Booking[], time = now()) {
  const error = check(s, list, time);
  if (error) throw Error(error);
  return [...list, { id: s.id, wait: !s.left }];
}
export const cancel = (id: number, list: Booking[]) =>
  list.filter((b) => b.id !== id);
export const plans = [
  ["Drop-in", 0, 0],
  ["Essential", 99, 4],
  ["Regular", 169, 8],
  ["Unlimited", 219, Infinity],
] as const;
export function compare(visits: number) {
  const costs = plans.map(
    ([, base, count]) => base + Math.max(0, visits - count) * 28,
  );
  return { costs, best: costs.indexOf(Math.min(...costs)) };
}
export function calendar(s: Session) {
  const stamp = (d: DateTime) => d.toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FORM//Austin//EN",
    "BEGIN:VEVENT",
    "UID:" + s.id + "@form.example",
    "DTSTAMP:" + stamp(now()),
    "DTSTART:" + stamp(s.start),
    "DTEND:" + stamp(s.end),
    "SUMMARY:FORM " + s.info.name + " with " + coaches[s.coach][0],
    "LOCATION:FORM Austin TX",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
