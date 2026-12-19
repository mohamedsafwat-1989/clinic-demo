SMILE CLINIC — DENTAL CLINIC DEMO WEBSITE
==========================================

WHAT THIS IS
------------
A 13-page static website for a dental clinic, in Arabic (RTL only).
Plain HTML, CSS and JavaScript: no framework, no build step, no server,
no database. The booking page builds a ready-to-send WhatsApp message.

Everything is demo content: the clinic name, doctor names, prices, reviews,
opening hours, phone number and email address are placeholders. Replace them
with real data before using this for an actual clinic.


PAGES (13)
-----------
index.html             Home
about.html             About the clinic
services.html          Services and prices
service-check.html     Check-up and consultation
service-filling.html   Fillings and root canal treatment
service-ortho.html     Orthodontics (braces)
service-implant.html   Dental implants
service-cosmetic.html  Cosmetic dentistry and whitening
service-kids.html      Kids' dentistry
doctors.html           The team
booking.html           Booking (calendar + WhatsApp message)
reviews.html           Patient reviews
contact.html           Contact, address, opening hours, map link


FILES
-----
css/main.css           The stylesheet the pages actually load (compiled)
scss/                  Same styles, split into abstracts / base / layout /
                       components / pages, plus main.scss
js/data.js             All clinic data: name, phone, address, hours, services,
                       prices. This is the single source for those values.
js/booking.js          Calendar, available slots and the WhatsApp message
js/main.js             Mobile menu, open/closed status, hours table, prices
assets/img/            Photos (WebP) + og-image.jpg for link previews
assets/favicon.svg     Favicon
llms.txt               Short structured summary of the site (pages, address,
                       hours, booking)
robots.txt             Crawler rules + sitemap location
sitemap.xml            13 URLs
.nojekyll              Tells GitHub Pages to serve the files as-is


RUN IT LOCALLY
--------------
Option 1: open index.html in a browser (double click). Everything works.
Option 2 (recommended, closest to production): serve the folder over HTTP:

    cd dental-clinic-site
    python3 -m http.server 8000

Then open http://localhost:8000/ in a browser.

The pages load Cairo and IBM Plex Sans Arabic from Google Fonts, so an
internet connection is needed for the exact typography. All images are local.


DEPLOY TO GITHUB PAGES
----------------------
Live URL: https://mohamedsafwat-1989.github.io/clinic-demo

1. Create a public repository on GitHub named: clinic-demo
2. Upload the CONTENTS of this folder to the repository root
   (index.html must end up at the root, not inside a subfolder).
   - Web: Add file > Upload files, then drag the files and folders.
   - CLI: git init && git add . && git commit -m "clinic demo" && git push
3. Open Settings > Pages.
4. Under "Build and deployment": Source = Deploy from a branch,
   Branch = main, Folder = / (root).
5. Save and wait about a minute. The site appears at the URL above.

Notes:
- All paths are relative (css/main.css, assets/img/hero.webp), so the site
  works from a subfolder without any changes.
- .nojekyll is included and must stay, otherwise GitHub Pages will skip
  files and folders that start with an underscore (the scss/ partials).
- If the repository name or the GitHub username changes, update the base URL:
  canonical, og:url, og:image, twitter:image, sitemap.xml and robots.txt all
  point to https://mohamedsafwat-1989.github.io/clinic-demo.
  Find and replace mohamedsafwat-1989.github.io/clinic-demo in the 13 HTML
  files, sitemap.xml and robots.txt.


EDITING CONTENT
---------------
- Clinic name, doctor name, address, phone/WhatsApp, opening hours, services
  and prices all live in js/data.js. Change them there only.
- The header and the footer are repeated in all 13 HTML files (no includes).
  Any change to them has to be made in every page.
- Prices are shown as "starting from" and are filled from js/data.js.
- The page titles, descriptions and structured data are in each page's <head>.


STYLING
-------
Edit the SCSS, then recompile:

    npm install -g sass
    sass scss/main.scss css/main.css --style=compressed --no-source-map

The HTML loads css/main.css, not the SCSS, so a change is not visible until
the CSS is recompiled.


BOOKING FLOW
------------
1. The visitor picks a day in the calendar (past days, closed days and full
   days are disabled).
2. Slots are built from the opening hours in js/data.js: 30 minutes per
   slot, minus the lunch break (14:00-15:00), minus slots that already passed.
3. The visitor picks a slot, enters name and phone, and chooses a service.
4. The "Confirm on WhatsApp" button opens wa.me with a pre-filled message
   containing name, phone, service, day, time and a confirmation request.
5. The "Message preview" section shows the exact text before sending.

Limits of this demo:
- No live calendar sync and no instant confirmation: the clinic confirms on
  WhatsApp.
- Busy slots are simulated (demoBusySlots in js/data.js).
- For a real calendar, connect Google Calendar Appointment Schedule, Calendly,
  or a form plus a sheet; each needs one extra setup step.


IMAGES
------
All photos are free stock from Pexels (commercial use allowed, no attribution
required). They are demo photos, not a real clinic:
  hero.webp      https://www.pexels.com/photo/6627836/
  doctor.webp    https://www.pexels.com/photo/7803051/
  clinic-1.webp  https://www.pexels.com/photo/6812461/
  clinic-2.webp  https://www.pexels.com/photo/6809634/
  clinic-3.webp  https://www.pexels.com/photo/6627469/
  clinic-4.webp  https://www.pexels.com/photo/6502336/

All page images are WebP, quality 81, maximum width 1600px.
og-image.jpg is the only JPG: it is the 1200x630 social preview card used by
WhatsApp, Facebook and Twitter link previews.


SEO AND METADATA
----------------
- Every page has its own title and meta description (13 unique of each).
- canonical, meta robots, Open Graph (title, description, url, image plus
  image type/width/height/alt) and Twitter summary_large_image tags.
- One JSON-LD block per page with a @graph containing:
  Dentist + MedicalClinic + Organization (name, description, address, geo,
  phone, opening hours, price range, specialty), WebSite, WebPage,
  BreadcrumbList on every inner page, FAQPage on the services pages (the same
  questions shown on the page), and Service on each service page.
- sitemap.xml (13 URLs) and robots.txt.
- Before publishing, check that the social preview image opens at
  https://mohamedsafwat-1989.github.io/clinic-demo/assets/img/og-image.jpg
