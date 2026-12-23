# Movana Rider landing page

A finished static site. There is nothing to build or install.

**Add your links:** open `config.js` and paste in the store links and support email. Until then the store buttons say "Coming soon to".

**See it on your computer:** open `index.html`, or run `npm start`.

**Put it online with Vercel:** run `npx vercel --prod` inside this folder and create a new project (don't link it to an existing one).

**Send people straight to the store:** share your address with `?get` on the end. iPhones go to the App Store, Android phones to Google Play, computers see the page. The QR code uses this link and appears once a store link is set.

| File | What it is |
|---|---|
| `index.html` | The words |
| `style.css` | Colours and layout |
| `city.js` | The 3D city, bridge, vehicles and rides |
| `main.js` | The practice delivery, store buttons and weekly plan. Sample offers are in `OFFERS` |
| `motion.js` | Page animations: headline, money, falling boxes, spinning phone, logo swarm |

Visitors can switch animations off with the button in the footer. People whose device asks for less motion get the still version.
