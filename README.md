# FORM — Strength & Movement

[View the live site](https://carinasylvester.github.io/form-studio/)

A responsive portfolio site for a fictional studio in Austin. React, TypeScript, Vite, Luxon, Lucide and CSS. All images and fonts load locally. The demo has no API, analytics, payment processing or account system.

![FORM campaign](public/preview.jpg)

## Run locally

Use Node 22.13+ and npm. From this directory run:

```sh
npm ci
npm run dev
```

Follow the printed localhost URL. Run `npm test` for domain tests and `npm run build` for a strict TypeScript check and static production bundle. Run `npm run preview` to serve that bundle over HTTP. Opening the HTML from the filesystem directly will not load ES modules reliably.

## Publishing

1. Put the files at the root of a GitHub repository such as `form-studio`. Include the hidden .github directory and the lockfile.
2. In Settings → Pages select GitHub Actions as the deployment source.
3. Push to main or run Deploy FORM manually. The workflow installs locked dependencies, runs tests, builds the site, sets the Open Graph image URL and deploys dist.
4. Check the deployment URL from the Actions summary. For another static host, upload dist and set og:image in its index.html to the absolute public preview.jpg URL.

Relative Vite paths support project subdirectories. Hash anchors such as #schedule work without server rewrites. No environment variables are needed at runtime.

## Studio model

- src/model.ts contains training formats, coaches, plan pricing, availability, reservation rules and calendar serialization. The weekly view starts on the studio date and uses America/Chicago civil time. Epoch milliseconds identify slots. This demo schedules no two classes at exactly the same instant. If adding identical starts, extend the ID with the room.
- The main floor and Pilates room can run concurrently. A reservation or waitlist entry blocks overlapping sessions. Each simulated booking spends one of eight initial credits. Cancelling before the start returns the credit. Completed visits stay charged. Waitlists cost zero and never promote automatically. There is no billing cycle or renewal.
- Browser storage keys are form:bookings and form:filters. Clear those keys to reset the demo. Availability is deterministic, private to each browser and not synced across devices. Calendar downloads use UTC times with a stable event UID. Cancelling in the demo does not remove an imported calendar event.
- The calculator models a four-week month. Weekly attendance changes by half a visit, so 0.5 means every other week. Each plan costs its base fee plus $28 per uncovered visit. The lowest total wins, with ties going to the first plan. Pricing does not change demo credits.
- src/main.tsx contains the page, native modal dialogs and controls. src/style.css defines typography, reduced motion, focus states and responsive layouts. The agenda replaces the desktop grid at 1150px and below.
- The custom wordmark and favicon are vector artwork. The 17 WebP campaign photographs are AI-generated for this fictional project. Inter and Anton are bundled through Fontsource under their accompanying open font licenses. People, business details and availability are fictional.

## Verification

The automated suite in tests/model.test.ts covers capacity, duplicate and conflicting reservations, cancellation, waitlists, credits, pricing, expired sessions, both DST transitions, calendar timestamps and coach assignments.

For a browser regression pass, check the hero and timetable at 375, 430, 768, 1440 and 1920 pixels. Navigate weeks and dates, toggle each filter, reload and reset. Open a coach schedule and a class detail. Reserve a weekday 5:30 PM class, try the overlapping 5:45 PM session, download the ICS, then cancel through My bookings. Join and leave a sold-out waitlist. Test Tab, Enter and Escape in dialogs. Check weekly frequencies of 0.5, 1, 2 and 3 for the four recommendations.
