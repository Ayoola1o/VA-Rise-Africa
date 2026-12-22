import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { defaultCourses } from '../src/course-data.js'

const sessions = new Map()
const sessionLifetime = 8 * 60 * 60 * 1000

function safeEqual(left, right) {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  return a.length === b.length && timingSafeEqual(a, b)
}

function cookieValue(header, name) {
  return (header || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1)
}

function send(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(value))
}

async function bodyJson(req, maxBytes = 1024 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Request is too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

function cleanCourse(input) {
  const title = String(input.title || '').trim()
  const slug = String(input.slug || '').trim().toLowerCase()
  const image = String(input.image || '').trim()
  if (!title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Enter a course title and a valid URL slug.')
  if (input.active !== false && !image) throw new Error('Add a course image before publishing this course.')
  return {
    number: String(input.number || '').trim(), slug, title,
    detail: String(input.detail || '').trim(),
    image,
    modules: Array.isArray(input.modules) ? input.modules.map(String).map(value => value.trim()).filter(Boolean) : [],
    outcomes: Array.isArray(input.outcomes) ? input.outcomes.map(String).map(value => value.trim()).filter(Boolean) : [],
    coachName: String(input.coachName || '').trim(),
    coachRole: String(input.coachRole || '').trim(),
    coachImage: String(input.coachImage || '').trim(),
    active: input.active !== false,
  }
}

function createDatabase(databasePath) {
  mkdirSync(path.dirname(databasePath), { recursive: true })
  const db = new DatabaseSync(databasePath)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  db.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      slug TEXT PRIMARY KEY,
      number TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      course_image TEXT NOT NULL DEFAULT '',
      modules_json TEXT NOT NULL DEFAULT '[]',
      outcomes_json TEXT NOT NULL DEFAULT '[]',
      coach_name TEXT NOT NULL DEFAULT '',
      coach_role TEXT NOT NULL DEFAULT '',
      coach_image TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      location TEXT NOT NULL,
      course TEXT NOT NULL,
      format TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS coaches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `)
  const columns = db.prepare('PRAGMA table_info(courses)').all().map(column => column.name)
  if (!columns.includes('course_image')) {
    db.exec("ALTER TABLE courses ADD COLUMN course_image TEXT NOT NULL DEFAULT ''")
    const backfill = db.prepare('UPDATE courses SET course_image=? WHERE slug=? AND course_image=\'\'')
    for (const course of defaultCourses) backfill.run(course.image || '', course.slug)
  }
  const count = db.prepare('SELECT COUNT(*) AS count FROM courses').get().count
  if (!count) {
    const insert = db.prepare(`INSERT INTO courses (slug, number, title, detail, course_image, modules_json, outcomes_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
    for (const course of defaultCourses) {
      insert.run(course.slug, course.number, course.title, course.detail, course.image || '', JSON.stringify(course.modules), JSON.stringify(course.outcomes))
    }
  }
  const coachCount = db.prepare('SELECT COUNT(*) AS count FROM coaches').get().count
  if (!coachCount) {
    const insertCoach = db.prepare('INSERT INTO coaches (name, role, image) VALUES (?, ?, ?)')
    for (const coach of [
      ['Jesufemi Ogundare', 'Founder · Project Manager / Career Coach', '/images/jesufemi-ogundare-founder.jpg'],
      ['Blossom', 'Coach', '/images/fred-blossom.jpg'],
      ['Blessing Adesina', 'Operations & Team Lead', '/images/blessing-adesina.jpg'],
      ['Chidera Chidebelu', 'Coach', '/images/chidera-chidebelu.jpg'],
      ['Eniola Ige', 'Social Media Manager', '/images/eniola-ige.jpg'],
    ]) insertCoach.run(...coach)
  }
  return db
}

function courseFromRow(row) {
  return {
    number: row.number, slug: row.slug, title: row.title, detail: row.detail, image: row.course_image,
    modules: JSON.parse(row.modules_json), outcomes: JSON.parse(row.outcomes_json), active: Boolean(row.active),
    coach: row.coach_name ? { name: row.coach_name, role: row.coach_role, image: row.coach_image } : null,
  }
}

export function createLocalApi({ databasePath, uploadDirectory, adminUser = 'admin', adminPassword = 'admin' }) {
  const db = createDatabase(databasePath)
  const getCourses = db.prepare('SELECT * FROM courses ORDER BY number, title')
  const getLeads = db.prepare('SELECT * FROM leads ORDER BY created_at DESC, id DESC')
  const getCoaches = db.prepare('SELECT * FROM coaches ORDER BY name COLLATE NOCASE')
  const courseBySlug = db.prepare('SELECT * FROM courses WHERE slug = ?')
  const insertCourse = db.prepare(`INSERT INTO courses (slug, number, title, detail, course_image, modules_json, outcomes_json, coach_name, coach_role, coach_image, active, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`)
  const updateCourse = db.prepare(`UPDATE courses SET number=?, title=?, detail=?, course_image=?, modules_json=?, outcomes_json=?, coach_name=?, coach_role=?, coach_image=?, active=?, updated_at=CURRENT_TIMESTAMP WHERE slug=?`)

  return async function localApi(req, res) {
    try {
      const url = new URL(req.url, 'http://localhost')
      const route = url.pathname.replace(/\/$/, '') || '/'
      if (req.method === 'GET' && route === '/courses') {
        return send(res, 200, getCourses.all().filter(row => row.active).map(courseFromRow))
      }
      if (req.method === 'POST' && route === '/leads') {
        const lead = await bodyJson(req)
        const required = ['name', 'email', 'phone', 'location', 'course', 'format']
        if (required.some(key => !String(lead[key] || '').trim())) return send(res, 400, { error: 'Complete every required field.' })
        db.prepare(`INSERT INTO leads (name,email,phone,location,course,format) VALUES (?,?,?,?,?,?)`)
          .run(...required.map(key => String(lead[key]).trim()))
        return send(res, 201, { saved: true })
      }

      if (req.method === 'POST' && route === '/admin/login') {
        const credentials = await bodyJson(req)
        const userHash = scryptSync(adminUser, 'va-rise-local-login', 32)
        const passHash = scryptSync(adminPassword, 'va-rise-local-login', 32)
        if (!safeEqual(scryptSync(String(credentials.username || ''), 'va-rise-local-login', 32), userHash)
          || !safeEqual(scryptSync(String(credentials.password || ''), 'va-rise-local-login', 32), passHash)) {
          return send(res, 401, { error: 'Username or password is incorrect.' })
        }
        const token = randomBytes(32).toString('hex')
        sessions.set(token, Date.now() + sessionLifetime)
        return send(res, 200, { authenticated: true }, { 'Set-Cookie': `va_rise_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLifetime / 1000}` })
      }

      const token = cookieValue(req.headers.cookie, 'va_rise_admin')
      const expires = token && sessions.get(token)
      if (!expires || expires < Date.now()) {
        if (token) sessions.delete(token)
        return send(res, 401, { error: 'Admin login required.' })
      }

      if (req.method === 'POST' && route === '/admin/logout') {
        sessions.delete(token)
        return send(res, 200, { authenticated: false }, { 'Set-Cookie': 'va_rise_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' })
      }
      if (req.method === 'GET' && route === '/admin/session') return send(res, 200, { authenticated: true })
      if (req.method === 'GET' && route === '/admin/courses') return send(res, 200, getCourses.all().map(courseFromRow))
      if (req.method === 'GET' && route === '/coaches') return send(res, 200, getCoaches.all().filter(row => row.active).map(coach => ({ id: coach.id, name: coach.name, role: coach.role, bio: coach.bio, image: coach.image, email: coach.email })))
      if (req.method === 'GET' && route === '/admin/coaches') return send(res, 200, getCoaches.all().map(coach => ({ ...coach, active: Boolean(coach.active) })))
      if (req.method === 'POST' && route === '/admin/coaches') {
        const input = await bodyJson(req)
        const name = String(input.name || '').trim()
        if (!name) return send(res, 400, { error: 'Enter the coach name.' })
        try {
          const result = db.prepare('INSERT INTO coaches (name, role, bio, image, email, active) VALUES (?, ?, ?, ?, ?, ?)')
            .run(name, String(input.role || '').trim(), String(input.bio || '').trim(), String(input.image || '').trim(), String(input.email || '').trim(), input.active === false ? 0 : 1)
          return send(res, 201, { ...db.prepare('SELECT * FROM coaches WHERE id=?').get(Number(result.lastInsertRowid)), active: input.active !== false })
        } catch (error) {
          if (String(error.message).includes('UNIQUE')) return send(res, 409, { error: 'A coach with that name already exists.' })
          throw error
        }
      }
      const coachMatch = route.match(/^\/admin\/coaches\/(\d+)$/)
      if (coachMatch && req.method === 'PUT') {
        const input = await bodyJson(req)
        const name = String(input.name || '').trim()
        if (!name) return send(res, 400, { error: 'Enter the coach name.' })
        try {
          db.prepare('UPDATE coaches SET name=?, role=?, bio=?, image=?, email=?, active=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
            .run(name, String(input.role || '').trim(), String(input.bio || '').trim(), String(input.image || '').trim(), String(input.email || '').trim(), input.active === false ? 0 : 1, Number(coachMatch[1]))
        } catch (error) {
          if (String(error.message).includes('UNIQUE')) return send(res, 409, { error: 'A coach with that name already exists.' })
          throw error
        }
        const coach = db.prepare('SELECT * FROM coaches WHERE id=?').get(Number(coachMatch[1]))
        return coach ? send(res, 200, { ...coach, active: Boolean(coach.active) }) : send(res, 404, { error: 'Coach not found.' })
      }
      if (coachMatch && req.method === 'DELETE') {
        const coach = db.prepare('SELECT name FROM coaches WHERE id=?').get(Number(coachMatch[1]))
        if (!coach) return send(res, 404, { error: 'Coach not found.' })
        db.prepare('UPDATE courses SET coach_name="", coach_role="", coach_image="" WHERE coach_name=?').run(coach.name)
        db.prepare('DELETE FROM coaches WHERE id=?').run(Number(coachMatch[1]))
        return send(res, 200, { deleted: true })
      }
      if (req.method === 'POST' && route === '/admin/course-images') {
        const upload = await bodyJson(req, 7 * 1024 * 1024)
        const slug = String(upload.slug || '').trim().toLowerCase()
        const match = String(upload.dataUrl || '').match(/^data:image\/(png|jpeg|webp);base64,([a-z0-9+/=]+)$/i)
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !match) return send(res, 400, { error: 'Choose a PNG, JPEG or WebP course image.' })
        const buffer = Buffer.from(match[2], 'base64')
        if (!buffer.length || buffer.length > 5 * 1024 * 1024) return send(res, 400, { error: 'Course images must be 5 MB or smaller.' })
        const extension = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase()
        const filename = `${slug}.${extension}`
        mkdirSync(uploadDirectory, { recursive: true })
        writeFileSync(path.join(uploadDirectory, filename), buffer)
        return send(res, 201, { image: `/images/courses/${filename}` })
      }
      if (req.method === 'POST' && route === '/admin/courses') {
        const course = cleanCourse(await bodyJson(req))
        if (courseBySlug.get(course.slug)) return send(res, 409, { error: 'That course URL is already in use.' })
        insertCourse.run(course.slug, course.number, course.title, course.detail, course.image, JSON.stringify(course.modules), JSON.stringify(course.outcomes), course.coachName, course.coachRole, course.coachImage, Number(course.active))
        return send(res, 201, courseFromRow(courseBySlug.get(course.slug)))
      }
      const courseMatch = route.match(/^\/admin\/courses\/([a-z0-9-]+)$/)
      if (courseMatch && req.method === 'PUT') {
        const course = cleanCourse({ ...await bodyJson(req), slug: courseMatch[1] })
        updateCourse.run(course.number, course.title, course.detail, course.image, JSON.stringify(course.modules), JSON.stringify(course.outcomes), course.coachName, course.coachRole, course.coachImage, Number(course.active), course.slug)
        return courseBySlug.get(course.slug) ? send(res, 200, courseFromRow(courseBySlug.get(course.slug))) : send(res, 404, { error: 'Course not found.' })
      }
      if (courseMatch && req.method === 'DELETE') {
        db.prepare('DELETE FROM courses WHERE slug=?').run(courseMatch[1])
        return send(res, 200, { deleted: true })
      }
      if (req.method === 'GET' && route === '/admin/leads') return send(res, 200, getLeads.all())
      const leadMatch = route.match(/^\/admin\/leads\/(\d+)$/)
      if (leadMatch && req.method === 'PATCH') {
        const update = await bodyJson(req)
        const status = String(update.status || 'New')
        if (!['New', 'Contacted', 'Enrolled', 'Closed'].includes(status)) return send(res, 400, { error: 'Invalid lead status.' })
        db.prepare('UPDATE leads SET status=?, notes=? WHERE id=?').run(status, String(update.notes || '').slice(0, 5000), Number(leadMatch[1]))
        const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(Number(leadMatch[1]))
        return lead ? send(res, 200, lead) : send(res, 404, { error: 'Lead not found.' })
      }
      return send(res, 404, { error: 'Not found.' })
    } catch (error) {
      return send(res, 400, { error: error.message || 'Local API request failed.' })
    }
  }
}
