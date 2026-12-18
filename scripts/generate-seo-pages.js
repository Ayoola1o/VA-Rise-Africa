import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const siteOrigin = 'https://varise.netlify.app'

const seoPages = [
  {
    route: '/courses',
    title: 'Virtual Assistant Courses & Training | VA-RISE Africa',
    description: 'Explore VA-RISE Africa cohort courses in executive and administrative assistance, customer support and project management, with practical assignments and mentorship.',
    indexable: true,
  },
  {
    route: '/why-va-rise',
    title: 'About VA-RISE Africa | Practical Digital Skills Academy',
    description: 'Learn about VA-RISE Africa’s practical training, mentorship and learner community, designed to help people build skills for a changing world of work.',
    indexable: true,
  },
  {
    route: '/digital-products',
    title: 'Digital Products & Short Courses | VA-RISE Africa',
    description: 'Explore digital products and short courses from VA-RISE Africa, with practical learning resources for remote work and career growth.',
    indexable: true,
  },
  {
    route: '/coach',
    title: 'Meet Jesufemi Ogundare | VA-RISE Africa Founder',
    description: 'Meet Jesufemi Ogundare, VA-RISE Africa founder, project manager, growth strategist and career coach supporting learners to build practical digital skills.',
    indexable: true,
  },
  {
    route: '/apply',
    title: 'Apply for VA-RISE Africa Training',
    description: 'Submit your application for practical virtual assistant and digital skills training with VA-RISE Africa.',
    indexable: false,
  },
  {
    route: '/payment',
    title: 'VA-RISE Africa Cohort Payment',
    description: 'Continue your VA-RISE Africa cohort registration and payment.',
    indexable: false,
  },
]

const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')

function replaceRequired(html, pattern, replacement, field) {
  if (!pattern.test(html)) throw new Error(`Could not find ${field} in dist/index.html`)
  const updated = html.replace(pattern, replacement)
  return updated
}

function withRouteSeo(template, page) {
  const canonicalUrl = `${siteOrigin}${page.route}`
  const description = escapeHtml(page.description)
  const title = escapeHtml(page.title)

  let html = template
  html = replaceRequired(html, /<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`, 'title')
  html = replaceRequired(html, /<meta name="description" content="[^"]*"\s*\/?\s*>/i, `<meta name="description" content="${description}" />`, 'description')
  html = replaceRequired(html, /<link rel="canonical" href="[^"]*"\s*\/?\s*>/i, `<link rel="canonical" href="${canonicalUrl}" />`, 'canonical URL')
  html = replaceRequired(html, /<meta name="robots" content="[^"]*"\s*\/?\s*>/i, `<meta name="robots" content="${page.indexable ? 'index,follow' : 'noindex,follow'}" />`, 'robots directive')
  html = replaceRequired(html, /<meta property="og:title" content="[^"]*"\s*\/?\s*>/i, `<meta property="og:title" content="${title}" />`, 'Open Graph title')
  html = replaceRequired(html, /<meta property="og:description" content="[^"]*"\s*\/?\s*>/i, `<meta property="og:description" content="${description}" />`, 'Open Graph description')
  html = replaceRequired(html, /<meta property="og:url" content="[^"]*"\s*\/?\s*>/i, `<meta property="og:url" content="${canonicalUrl}" />`, 'Open Graph URL')
  html = replaceRequired(html, /<meta name="twitter:title" content="[^"]*"\s*\/?\s*>/i, `<meta name="twitter:title" content="${title}" />`, 'social card title')
  html = replaceRequired(html, /<meta name="twitter:description" content="[^"]*"\s*\/?\s*>/i, `<meta name="twitter:description" content="${description}" />`, 'social card description')

  html = html.replace(/\s*<script id="organization-schema" type="application\/ld\+json">[\s\S]*?<\/script>/i, '')
  return html
}

const template = await readFile(join('dist', 'index.html'), 'utf8')

for (const page of seoPages) {
  const outputPath = join('dist', page.route.slice(1), 'index.html')
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, withRouteSeo(template, page), 'utf8')
}

console.log(`Generated SEO HTML for ${seoPages.length} routes.`)
