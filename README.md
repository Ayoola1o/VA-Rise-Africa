# VA-RISE Africa Digital Academy

A responsive React + Vite landing page for the VA-RISE Africa January 2027 virtual assistance cohort.

## Run locally

```sh
npm install
npm run dev
```

The local app uses Node's built-in SQLite database at `data/va-rise-local.sqlite`. The first local run seeds the three current courses. Open `/admin` to edit course content and coach assignments or review cohort enquiries. Local admin sign-in defaults to `admin` / `admin`; change `LOCAL_ADMIN_PASSWORD` in `.env.local` before exposing the development server to another device. The local API and database are for development only and are not included in the static deployment. Applicants and course edits saved locally do not sync to the public site.

For local admin configuration, copy `.env.example` to `.env.local` and set a private password:

```env
LOCAL_ADMIN_USERNAME=admin
LOCAL_ADMIN_PASSWORD=change-this-password
```

Learner applications submitted while the local app is running are saved to the local CRM database. Existing static deployments continue to use their built-in course data until a hosted database and API are added.

## Build and preview

```sh
npm run build
npm run preview
```

## Deployment

This is a static Vite app and can be deployed to Vercel, Netlify or Render Static Sites.

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

Connect this folder as the project root when creating the deployment. No server environment variables are required. The `public` folder contains the coach portrait and academy cohort flyer.

## Content notes

- The next cohort starts 15 January 2027 and tuition is ₦20,000. Set `VITE_PAYSTACK_CHECKOUT_URL` to the academy's ₦20,000 Paystack checkout link in the Vercel project settings to enable direct checkout.
- Three course specialisations are offered. Lead Generation, CRM and Remote Work Mastery are presented as additional skills covered, not separate tracks.
- Learner story is paraphrased and anonymised from the shared WhatsApp screenshot, with identifying information omitted as requested in the screenshot.
