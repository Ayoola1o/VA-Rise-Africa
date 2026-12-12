# VA-RISE Africa Digital Academy

A responsive React + Vite landing page for the VA-RISE Africa January 2027 virtual assistance cohort.

## Run locally

```sh
npm install
npm run dev
```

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
