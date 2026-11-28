# Messier Binder

A place to collect your own photograph of every object in Charles Messier's
catalogue. Each of the 110 objects gets a cell in your binder, and every
photo you take fills one in. A second binder covers the Sun, the Moon and the
planets.

Live at **[messierbinder.com](https://messierbinder.com)**.

![A binder with 15 of the 110 Messier objects photographed](docs/screenshots/binder.jpg)

## The binder

<img src="docs/screenshots/phone.jpg" width="250" align="right" alt="The same binder on a phone">

All 110 objects are on screen at once, on a desktop or a phone, with no
scrolling. The grid works out the cell size from the space it has. Empty
cells show a sketch of the kind of object (galaxy, globular cluster,
nebula and so on), so you can see what's still missing.

Filters narrow the grid by object type, or by where the object sits in the
sky (far north, north, celestial equator, south).

Binders are public at `/u/<username>`, so you can share yours. Signed-in
visitors can like images, and [Top binders](https://messierbinder.com/top)
ranks everyone by how much of the catalogue they've covered.

<br clear="right">

## Object pages

![M1, the Crab Nebula, with its catalogue facts and capture details](docs/screenshots/object.jpg)

Each object has a page with its type, constellation, magnitude and distance.
It also gives an age, with a note on what that means for the type: time since
the explosion for a supernova remnant, the age of the stars for a globular
cluster. It says when and from which hemisphere the object is best placed.

Next to that are the capture details for each photo:

- date and location
- exposure and total integration
- telescope, camera, mount and filters
- focal length and gain
- processing and notes

The telescope, camera and mount carry over to your next upload. The fields
that change with every shot don't.

An object can hold several photos, and you choose which one is its cover. The
full-screen viewer shows the original upload either fitted to the screen or at
1:1, where you can drag to pan around at full resolution.

## Solar System

![The Solar System binder: Sun, Moon and planets](docs/screenshots/solar-system.jpg)

The second binder has the Sun, the Moon and the planets. Earth is left out,
since you can't photograph it from the back garden.

## Letting an AI work with your binder

Every account has an AI key on its profile page. An assistant holding the key
can read your binder and upload, edit and delete images for you, through a
small JSON API. The site publishes a manual for it at
[`/api/ai`](https://messierbinder.com/api/ai).

You can rotate the key, which stops the old one working at once. You can also
switch AI access off for good. Anyone's public binder can be read without a
key at `/api/binder?username=<name>`.

## Built with

- [Next.js](https://nextjs.org) 16 (App Router), React 19 and Tailwind CSS 4
- [Auth.js](https://authjs.dev) with Google sign-in
- [Drizzle ORM](https://orm.drizzle.team) on [Neon](https://neon.tech)
  Postgres
- [Cloudflare R2](https://developers.cloudflare.com/r2/) for images. Browsers
  upload straight to the bucket with a presigned URL.
- [sharp](https://sharp.pixelplumbing.com) for thumbnails
- [Vercel](https://vercel.com) for hosting. Every push to `main` goes to
  production.

## Running it locally

You'll need Node 24, a Neon database, a Google OAuth client and an R2 bucket.

```bash
npm install
cp .env.example .env.local   # fill in the values; the file explains each one
npm run db:push              # create the tables
npm run dev                  # http://localhost:3000
```

Set the Google OAuth client's redirect URI to
`http://localhost:3000/api/auth/callback/google`.

## Limits

To keep storage bounded, each account is limited to:

- 32 MB per file: JPEG, PNG, WebP or TIFF
- 500 MB of storage
- 20 images per object
- 50 uploads in any 24 hours

All of these are in [`lib/limits.ts`](lib/limits.ts).
