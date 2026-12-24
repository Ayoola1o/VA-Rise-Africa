import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import { defaultCourses } from '../src/course-data.js'

const lifetime = 8 * 60 * 60
let schemaReady

function reply(res, status, data, headers = {}) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value)
  res.end(JSON.stringify(data))
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

function cookie(req, name) {
  return String(req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1)
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || `${process.env.LOCAL_ADMIN_USERNAME || 'admin'}:${process.env.LOCAL_ADMIN_PASSWORD || 'admin'}:va-rise-session`
}

function sign(value) {
  return createHmac('sha256', sessionSecret()).update(value).digest('base64url')
}

function isAuthenticated(req) {
  const token = cookie(req, 'va_rise_admin')
  if (!token) return false
  const [expiry, nonce, signature] = token.split('.')
  if (!expiry || !nonce || !signature || Number(expiry) < Math.floor(Date.now() / 1000)) return false
  const expected = Buffer.from(sign(`${expiry}.${nonce}`))
  const supplied = Buffer.from(signature)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

async function ensureSchema(sql) {
  if (!schemaReady) schemaReady = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS courses (
      slug TEXT PRIMARY KEY, number TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
      course_image TEXT NOT NULL DEFAULT '', modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      outcomes_json JSONB NOT NULL DEFAULT '[]'::jsonb, coach_name TEXT NOT NULL DEFAULT '',
      coach_role TEXT NOT NULL DEFAULT '', coach_image TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT true,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`
    await sql`CREATE TABLE IF NOT EXISTS leads (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      location TEXT NOT NULL, course TEXT NOT NULL, format TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'New',
      notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`
    await sql`CREATE TABLE IF NOT EXISTS coaches (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL UNIQUE, role TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT true,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`
    await sql`ALTER TABLE courses ADD COLUMN IF NOT EXISTS course_image TEXT NOT NULL DEFAULT ''`
    const rows = await sql`SELECT count(*)::int AS count FROM courses`
    if (!rows[0].count) for (const item of defaultCourses) {
      await sql`INSERT INTO courses (slug, number, title, detail, course_image, modules_json, outcomes_json)
        VALUES (${item.slug}, ${item.number}, ${item.title}, ${item.detail}, ${item.image || ''}, ${JSON.stringify(item.modules)}::jsonb, ${JSON.stringify(item.outcomes)}::jsonb) ON CONFLICT (slug) DO NOTHING`
    }
    const coachRows = await sql`SELECT count(*)::int AS count FROM coaches`
    if (!coachRows[0].count) for (const [name, role, image] of [
      ['Jesufemi Ogundare', 'Founder · Project Manager / Career Coach', '/images/jesufemi-ogundare-founder.jpg'],
      ['Blossom', 'Coach', '/images/fred-blossom.jpg'], ['Blessing Adesina', 'Operations & Team Lead', '/images/blessing-adesina.jpg'],
      ['Chidera Chidebelu', 'Coach', '/images/chidera-chidebelu.jpg'], ['Eniola Ige', 'Social Media Manager', '/images/eniola-ige.jpg'],
    ]) await sql`INSERT INTO coaches (name, role, image) VALUES (${name}, ${role}, ${image}) ON CONFLICT (name) DO NOTHING`
  })().catch(error => { schemaReady = null; throw error })
  return schemaReady
}

function courseFromRow(row) {
  return { number: row.number, slug: row.slug, title: row.title, detail: row.detail, image: row.course_image,
    modules: row.modules_json || [], outcomes: row.outcomes_json || [], active: row.active,
    coach: row.coach_name ? { name: row.coach_name, role: row.coach_role, image: row.coach_image } : null }
}

function cleanCourse(input, slugOverride) {
  const slug = String(slugOverride ?? input.slug ?? '').trim().toLowerCase()
  const title = String(input.title || '').trim()
  const image = String(input.image || '').trim()
  if (!title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Enter a course title and a valid URL slug.')
  if (input.active !== false && !image) throw new Error('Add a course image before publishing this course.')
  return { number: String(input.number || '').trim(), slug, title, detail: String(input.detail || '').trim(), image,
    modules: Array.isArray(input.modules) ? input.modules.map(String).map(s => s.trim()).filter(Boolean) : [],
    outcomes: Array.isArray(input.outcomes) ? input.outcomes.map(String).map(s => s.trim()).filter(Boolean) : [],
    coachName: String(input.coachName || '').trim(), coachRole: String(input.coachRole || '').trim(), coachImage: String(input.coachImage || '').trim(), active: input.active !== false }
}

export default async function handler(req, res) {
  try {
    if (!process.env.DATABASE_URL) return reply(res, 503, { error: 'The hosted database is not connected. Add DATABASE_URL to the Vercel project environment.' })
    const sql = neon(process.env.DATABASE_URL)
    await ensureSchema(sql)
    const requestUrl = new URL(req.url, 'https://localhost')
    const routedPath = requestUrl.searchParams.get('path')
    const route = (routedPath !== null ? `/${routedPath}` : requestUrl.pathname.replace(/^\/api(?:\/entry)?/, '')).replace(/\/$/, '') || '/'

    if (req.method === 'GET' && route === '/courses') {
      const rows = await sql`SELECT * FROM courses WHERE active=true ORDER BY number, title`
      return reply(res, 200, rows.map(courseFromRow))
    }
    if (req.method === 'GET' && route === '/coaches') {
      const rows = await sql`SELECT id, name, role, bio, image, email FROM coaches WHERE active=true ORDER BY name`
      return reply(res, 200, rows)
    }
    if (req.method === 'POST' && route === '/leads') {
      const body = await readBody(req)
      const fields = ['name', 'email', 'phone', 'location', 'course', 'format']
      if (fields.some(key => !String(body[key] || '').trim())) return reply(res, 400, { error: 'Complete every required field.' })
      await sql`INSERT INTO leads (name, email, phone, location, course, format) VALUES (${body.name.trim()}, ${body.email.trim()}, ${body.phone.trim()}, ${body.location.trim()}, ${body.course.trim()}, ${body.format.trim()})`
      return reply(res, 201, { saved: true })
    }
    if (req.method === 'POST' && route === '/admin/login') {
      const body = await readBody(req)
      const username = process.env.LOCAL_ADMIN_USERNAME || 'admin'
      const password = process.env.LOCAL_ADMIN_PASSWORD || 'admin'
      const userOk = timingSafeEqual(Buffer.from(String(body.username || '').padEnd(username.length, '\0').slice(0, username.length)), Buffer.from(username))
      const passOk = timingSafeEqual(Buffer.from(String(body.password || '').padEnd(password.length, '\0').slice(0, password.length)), Buffer.from(password))
      if (!userOk || !passOk || String(body.username || '').length !== username.length || String(body.password || '').length !== password.length) return reply(res, 401, { error: 'Username or password is incorrect.' })
      const expiry = String(Math.floor(Date.now() / 1000) + lifetime)
      const data = `${expiry}.${randomBytes(24).toString('base64url')}`
      const secure = process.env.VERCEL ? '; Secure' : ''
      return reply(res, 200, { authenticated: true }, { 'Set-Cookie': `va_rise_admin=${data}.${sign(data)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${lifetime}${secure}` })
    }
    if (!isAuthenticated(req)) return reply(res, 401, { error: 'Admin login required.' })
    if (req.method === 'POST' && route === '/admin/logout') return reply(res, 200, { authenticated: false }, { 'Set-Cookie': 'va_rise_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' })
    if (req.method === 'GET' && route === '/admin/session') return reply(res, 200, { authenticated: true })
    if (req.method === 'GET' && route === '/admin/courses') return reply(res, 200, (await sql`SELECT * FROM courses ORDER BY number, title`).map(courseFromRow))
    if (req.method === 'GET' && route === '/admin/coaches') return reply(res, 200, await sql`SELECT * FROM coaches ORDER BY name`)
    if (req.method === 'POST' && route === '/admin/course-images') {
      const body = await readBody(req)
      const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|webp);base64,([a-z0-9+/=]+)$/i)
      if (!match) return reply(res, 400, { error: 'Choose a PNG, JPEG or WebP course image.' })
      const image = Buffer.from(match[2], 'base64')
      if (!image.length || image.length > 3 * 1024 * 1024) return reply(res, 400, { error: 'Hosted course images must be 3 MB or smaller.' })
      return reply(res, 201, { image: body.dataUrl })
    }
    if (req.method === 'POST' && route === '/admin/coaches') {
      const body = await readBody(req)
      const name = String(body.name || '').trim()
      if (!name) return reply(res, 400, { error: 'Enter the coach name.' })
      const rows = await sql`INSERT INTO coaches (name, role, bio, image, email, active) VALUES (${name}, ${String(body.role || '').trim()}, ${String(body.bio || '').trim()}, ${String(body.image || '').trim()}, ${String(body.email || '').trim()}, ${body.active !== false}) RETURNING *`
      return reply(res, 201, rows[0])
    }
    const coachMatch = route.match(/^\/admin\/coaches\/(\d+)$/)
    if (coachMatch && req.method === 'PUT') {
      const body = await readBody(req)
      const rows = await sql`UPDATE coaches SET name=${String(body.name || '').trim()}, role=${String(body.role || '').trim()}, bio=${String(body.bio || '').trim()}, image=${String(body.image || '').trim()}, email=${String(body.email || '').trim()}, active=${body.active !== false}, updated_at=now() WHERE id=${Number(coachMatch[1])} RETURNING *`
      return rows[0] ? reply(res, 200, rows[0]) : reply(res, 404, { error: 'Coach not found.' })
    }
    if (coachMatch && req.method === 'DELETE') {
      const rows = await sql`DELETE FROM coaches WHERE id=${Number(coachMatch[1])} RETURNING name`
      if (!rows[0]) return reply(res, 404, { error: 'Coach not found.' })
      await sql`UPDATE courses SET coach_name='', coach_role='', coach_image='' WHERE coach_name=${rows[0].name}`
      return reply(res, 200, { deleted: true })
    }
    const courseMatch = route.match(/^\/admin\/courses\/([a-z0-9-]+)$/)
    if (req.method === 'POST' && route === '/admin/courses') {
      const item = cleanCourse(await readBody(req))
      const rows = await sql`INSERT INTO courses (slug, number, title, detail, course_image, modules_json, outcomes_json, coach_name, coach_role, coach_image, active)
        VALUES (${item.slug}, ${item.number}, ${item.title}, ${item.detail}, ${item.image}, ${JSON.stringify(item.modules)}::jsonb, ${JSON.stringify(item.outcomes)}::jsonb, ${item.coachName}, ${item.coachRole}, ${item.coachImage}, ${item.active}) RETURNING *`
      return reply(res, 201, courseFromRow(rows[0]))
    }
    if (courseMatch && req.method === 'PUT') {
      const item = cleanCourse(await readBody(req), courseMatch[1])
      const rows = await sql`UPDATE courses SET number=${item.number}, title=${item.title}, detail=${item.detail}, course_image=${item.image}, modules_json=${JSON.stringify(item.modules)}::jsonb, outcomes_json=${JSON.stringify(item.outcomes)}::jsonb, coach_name=${item.coachName}, coach_role=${item.coachRole}, coach_image=${item.coachImage}, active=${item.active}, updated_at=now() WHERE slug=${item.slug} RETURNING *`
      return rows[0] ? reply(res, 200, courseFromRow(rows[0])) : reply(res, 404, { error: 'Course not found.' })
    }
    if (courseMatch && req.method === 'DELETE') {
      await sql`DELETE FROM courses WHERE slug=${courseMatch[1]}`
      return reply(res, 200, { deleted: true })
    }
    if (req.method === 'GET' && route === '/admin/leads') return reply(res, 200, await sql`SELECT * FROM leads ORDER BY created_at DESC, id DESC`)
    const leadMatch = route.match(/^\/admin\/leads\/(\d+)$/)
    if (leadMatch && req.method === 'PATCH') {
      const body = await readBody(req)
      const status = String(body.status || 'New')
      if (!['New', 'Contacted', 'Enrolled', 'Closed'].includes(status)) return reply(res, 400, { error: 'Invalid lead status.' })
      const rows = await sql`UPDATE leads SET status=${status}, notes=${String(body.notes || '').slice(0, 5000)} WHERE id=${Number(leadMatch[1])} RETURNING *`
      return rows[0] ? reply(res, 200, rows[0]) : reply(res, 404, { error: 'Learner record not found.' })
    }
    return reply(res, 404, { error: 'API route not found.' })
  } catch (error) {
    console.error('VA-RISE API error:', error)
    if (error.code === '23505') return reply(res, 409, { error: 'A record with that name or URL already exists.' })
    return reply(res, 500, { error: 'The app could not complete this request. Check the database configuration and try again.' })
  }
}
