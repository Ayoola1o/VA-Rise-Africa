import { useEffect, useState } from 'react'

const blankCoach = { name: '', role: '', bio: '', email: '', image: '', active: true }
const statuses = ['New', 'Contacted', 'Enrolled', 'Closed']
const Arrow = () => <span aria-hidden="true">↗</span>

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [checking, setChecking] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [section, setSection] = useState('overview')
  const [courses, setCourses] = useState([])
  const [coaches, setCoaches] = useState([])
  const [leads, setLeads] = useState([])
  const [course, setCourse] = useState(null)
  const [coach, setCoach] = useState(null)
  const [search, setSearch] = useState('')
  const [leadStatus, setLeadStatus] = useState('All statuses')
  const [busy, setBusy] = useState(false)

  async function api(path, options = {}) {
    const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options })
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) throw new Error(`Admin API unavailable (HTTP ${response.status}). Redeploy the Vercel project with its API functions enabled.`)
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Request failed')
    return data
  }
  async function refresh() {
    const [c, t, l] = await Promise.all([api('/admin/courses'), api('/admin/coaches'), api('/admin/leads')])
    setCourses(c); setCoaches(t); setLeads(l)
  }
  useEffect(() => { api('/admin/session').then(() => setLoggedIn(true)).catch(() => {}).finally(() => setChecking(false)) }, [])
  useEffect(() => { if (loggedIn) refresh().catch(e => setNotice(e.message)) }, [loggedIn])

  async function login(event) {
    event.preventDefault(); setError('')
    try { await api('/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }); setLoggedIn(true); setPassword('') }
    catch (e) { setError(e.message) }
  }
  async function saveCoach(event) {
    event.preventDefault(); setBusy(true)
    try {
      await api(coach.id ? `/admin/coaches/${coach.id}` : '/admin/coaches', { method: coach.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(coach) })
      setCoach(null); await refresh(); setNotice('Coach saved.')
    } catch (e) { setNotice(e.message) } finally { setBusy(false) }
  }
  async function removeCoach(person) {
    if (!confirm(`Remove ${person.name}? Their courses will become unassigned.`)) return
    try { await api(`/admin/coaches/${person.id}`, { method: 'DELETE' }); await refresh(); setNotice('Coach removed.') } catch (e) { setNotice(e.message) }
  }
  async function saveCourse(event) {
    event.preventDefault(); setBusy(true)
    const payload = { ...course, modules: String(course.modulesText || '').split('\n').map(s => s.trim()).filter(Boolean), outcomes: String(course.outcomesText || '').split('\n').map(s => s.trim()).filter(Boolean), coachName: course.coachName || '', coachRole: course.coachRole || '', coachImage: course.coachImage || '' }
    try {
      await api(course.originalSlug ? `/admin/courses/${course.originalSlug}` : '/admin/courses', { method: course.originalSlug ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      setCourse(null); await refresh(); setNotice('Course saved.')
    } catch (e) { setNotice(e.message) } finally { setBusy(false) }
  }
  async function uploadImage(event, target) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return
    if (file.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setNotice('Choose a PNG, JPEG or WebP image up to 5 MB.')
    const reader = new FileReader(); reader.onload = async () => {
      try { const result = await api('/admin/course-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: target.slug || target.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), dataUrl: reader.result }) }); target.setter({ ...target.value, [target.field]: result.image }) }
      catch (e) { setNotice(e.message) }
    }; reader.readAsDataURL(file)
  }
  async function saveLead(lead, status, notes) {
    try { await api(`/admin/leads/${lead.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, notes }) }); await refresh(); setNotice('Learner record saved.') } catch (e) { setNotice(e.message) }
  }

  if (checking) return <main className="admin-login-page">Checking local admin session…</main>
  if (!loggedIn) return <><header className="admin-login-header"><a href="/">VA-RISE AFRICA · Back to academy</a></header><main className="admin-login-page"><form className="admin-login-card" onSubmit={login}><span className="eyebrow">ADMIN WORKSPACE</span><h1>Welcome back.</h1><p>Manage your courses, coaches and learner enquiries.</p><label>Username<input value={username} onChange={e => setUsername(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>{error && <p className="form-error">{error}</p>}<button className="button button-green">Sign in <Arrow /></button><small>Local development workspace · SQLite data stays on this computer.</small></form></main></>

  const nav = ['overview', 'courses', 'coaches', 'learners', 'settings']
  const visibleCoaches = coaches.filter(c => `${c.name} ${c.role} ${c.email}`.toLowerCase().includes(search.toLowerCase()))
  const visibleCourses = courses.filter(c => `${c.title} ${c.coach?.name || ''}`.toLowerCase().includes(search.toLowerCase()))
  const visibleLeads = leads.filter(l => (leadStatus === 'All statuses' || l.status === leadStatus) && `${l.name} ${l.email} ${l.course}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="admin-app-shell"><aside className="admin-sidebar"><a className="admin-sidebar-brand" href="/">VA-RISE<small>ADMIN</small></a><nav className="admin-side-nav" aria-label="Admin navigation">{nav.map(item => <button key={item} className={section === item ? 'is-active' : ''} onClick={() => { setSection(item); setSearch('') }}>{item[0].toUpperCase() + item.slice(1)}{item === 'coaches' ? ` (${coaches.length})` : ''}</button>)}</nav><button onClick={async () => { await api('/admin/logout', { method: 'POST' }).catch(() => {}); setLoggedIn(false) }}>Sign out</button></aside>
    <main className="admin-main"><header className="admin-topbar"><div>VA-RISE AFRICA <b>/ {section}</b></div><a href="/">View public site <Arrow /></a></header><div className="admin-main-content"><div className="admin-page-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>{section === 'overview' ? 'Good to see you.' : section === 'coaches' ? 'Coach directory' : section === 'learners' ? 'Learner CRM' : section === 'settings' ? 'Workspace settings' : 'Course library'}</h1><p>Manage your academy from this local workspace.</p></div></div>{notice && <p className="admin-notice">{notice}</p>}
      {section === 'overview' && <div className="admin-stat-grid"><article><span>COURSES</span><b>{courses.length}</b></article><article><span>COACHES</span><b>{coaches.length}</b></article><article><span>NEW ENQUIRIES</span><b>{leads.filter(l => l.status === 'New').length}</b></article><article><span>ENROLLED</span><b>{leads.filter(l => l.status === 'Enrolled').length}</b></article></div>}
      {section === 'courses' && <section className="admin-panel admin-course-manager"><div className="admin-panel-heading"><div><h2>Courses</h2><p>Edit course details, images and assigned coaches.</p></div><button className="button button-green" onClick={() => setCourse({ number: String(courses.length + 1).padStart(2, '0'), slug: '', title: '', detail: '', image: '', modulesText: '', outcomesText: '', active: true })}>Add course</button></div><input className="admin-search" placeholder="Search courses" value={search} onChange={e => setSearch(e.target.value)} /><div className="admin-course-grid">{visibleCourses.map(c => <article className="admin-course-card" key={c.slug}><div className="admin-course-card-image">{c.image && <img src={c.image} alt="" />}</div><div className="admin-course-card-body"><h3>{c.title}</h3><p>{c.detail}</p><small>{c.coach?.name || 'No coach assigned'}</small><div className="admin-card-actions"><a href={`/courses/${c.slug}`} target="_blank">Preview</a><button onClick={() => setCourse({ ...c, originalSlug: c.slug, coachName: c.coach?.name || '', coachRole: c.coach?.role || '', coachImage: c.coach?.image || '', modulesText: c.modules.join('\n'), outcomesText: c.outcomes.join('\n') })}>Edit</button><button onClick={async () => { if (confirm(`Delete ${c.title}?`)) { await api(`/admin/courses/${c.slug}`, { method: 'DELETE' }); refresh() } }}>Delete</button></div></div></article>)}</div></section>}
      {section === 'coaches' && <section className="admin-panel admin-coach-manager"><div className="admin-panel-heading"><div><h2>Coaches</h2><p>Add and manage profiles available for course assignments.</p></div><button className="button button-green" onClick={() => setCoach(blankCoach)}>Add a coach</button></div><input className="admin-search" placeholder="Search coaches" value={search} onChange={e => setSearch(e.target.value)} /><div className="admin-coach-grid">{visibleCoaches.map(person => <article className="admin-coach-card" key={person.id}><div className="admin-coach-photo">{person.image && <img src={person.image} alt={person.name} />}</div><div className="admin-coach-body"><h3>{person.name}</h3><p>{person.role}</p>{person.email && <a href={`mailto:${person.email}`}>{person.email}</a>}<small>{courses.filter(c => c.coach?.name === person.name).length} assigned course(s) · {person.active ? 'Active' : 'Hidden'}</small><div className="admin-card-actions"><button onClick={() => setCoach({ ...person })}>Edit</button><button onClick={() => removeCoach(person)}>Remove</button></div></div></article>)}</div></section>}
      {section === 'learners' && <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Learner enquiries</h2><p>Update enquiry status and follow-up notes.</p></div></div><div className="admin-crm-toolbar"><input className="admin-search" placeholder="Search learners" value={search} onChange={e => setSearch(e.target.value)} /><select value={leadStatus} onChange={e => setLeadStatus(e.target.value)}><option>All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></div><div className="admin-table-wrap"><table className="admin-crm-table"><thead><tr><th>Learner</th><th>Course</th><th>Status</th><th>Notes</th><th>Save</th></tr></thead><tbody>{visibleLeads.map(lead => <tr key={lead.id}><td>{lead.name}<a href={`mailto:${lead.email}`}>{lead.email}</a></td><td>{lead.course}</td><td><select defaultValue={lead.status} id={`status-${lead.id}`}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td><td><textarea defaultValue={lead.notes} id={`notes-${lead.id}`} /></td><td><button onClick={() => saveLead(lead, document.getElementById(`status-${lead.id}`).value, document.getElementById(`notes-${lead.id}`).value)}>Save</button></td></tr>)}</tbody></table></div></section>}
      {section === 'settings' && <section className="admin-panel"><h2>Local database</h2><p>Data is stored in data/va-rise-local.sqlite on this computer.</p></section>}
    </div></main>
    {course && <div className="admin-editor-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setCourse(null) }}><section className="admin-editor-drawer" role="dialog" aria-modal="true" aria-labelledby="course-editor-title"><form onSubmit={saveCourse}>
      <header className="admin-editor-top"><div><span className="eyebrow"><span className="eyebrow-line" /> COURSE CONTENT</span><h2 id="course-editor-title">{course.originalSlug ? 'Edit course' : 'Add a course'}</h2><p>Update what learners see before they enrol.</p></div><button type="button" className="admin-close-button" onClick={() => setCourse(null)} aria-label="Close course editor">×</button></header>
      <div className="admin-editor-scroll">
        <section className="admin-editor-group"><div className="admin-editor-group-heading"><span>01</span><div><h3>Course basics</h3><p>Set the title, public URL and short description.</p></div></div><div className="admin-form-grid"><label>Course title<input required value={course.title} onChange={e => { const title = e.target.value; setCourse({ ...course, title, ...(!course.originalSlug ? { slug: title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') } : {}) }) }} /></label><label>URL slug<input required disabled={Boolean(course.originalSlug)} value={course.slug} onChange={e => setCourse({ ...course, slug: e.target.value })} /></label><label>Course number<input required value={course.number} onChange={e => setCourse({ ...course, number: e.target.value })} /></label><label className="admin-checkbox-label"><input type="checkbox" checked={course.active} onChange={e => setCourse({ ...course, active: e.target.checked })} /> Publish on public site</label></div><label className="admin-field-label">Short description<textarea required rows="3" value={course.detail} onChange={e => setCourse({ ...course, detail: e.target.value })} /></label></section>
        <section className="admin-editor-group"><div className="admin-editor-group-heading"><span>02</span><div><h3>Course image</h3><p>Use a clear PNG, JPEG or WebP image. Maximum file size: 3 MB.</p></div></div><div className="admin-image-editor"><div className="admin-image-preview">{course.image ? <img src={course.image} alt={`${course.title || 'Course'} image preview`} /> : <span>COURSE IMAGE</span>}</div><div><label className="admin-upload-button">{course.image ? 'Replace image' : 'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => uploadImage(e, { slug: course.slug, value: course, setter: setCourse, field: 'image' })} /></label>{course.image && <button type="button" className="admin-remove-image" onClick={() => setCourse({ ...course, image: '' })}>Remove image</button>}<small>Images appear on the course card and detail page.</small></div></div></section>
        <section className="admin-editor-group"><div className="admin-editor-group-heading"><span>03</span><div><h3>Learning plan</h3><p>Enter one topic or outcome per line.</p></div></div><div className="admin-course-plan-grid"><label className="admin-field-label">Course outline<textarea rows="8" value={course.modulesText} onChange={e => setCourse({ ...course, modulesText: e.target.value })} placeholder="One course topic per line" /></label><label className="admin-field-label">Learner outcomes<textarea rows="8" value={course.outcomesText} onChange={e => setCourse({ ...course, outcomesText: e.target.value })} placeholder="One practical outcome per line" /></label></div></section>
        <section className="admin-editor-group"><div className="admin-editor-group-heading"><span>04</span><div><h3>Assigned coach</h3><p>Choose who will teach or support this course.</p></div></div><div className="admin-form-grid"><label>Coach<select value={course.coachName || ''} onChange={e => { const c = coaches.find(x => x.name === e.target.value); setCourse({ ...course, coachName: c?.name || '', coachRole: c?.role || '', coachImage: c?.image || '' }) }}><option value="">Not assigned</option>{coaches.filter(c => c.active).map(c => <option key={c.id}>{c.name}</option>)}</select></label>{course.coachName && <div className="admin-assigned-coach-preview">{course.coachImage && <img src={course.coachImage} alt="" />}<span><b>{course.coachName}</b><small>{course.coachRole || 'Assigned coach'}</small></span></div>}</div></section>
        <aside className="admin-course-preview"><div><span className="eyebrow">PUBLIC PREVIEW</span><h3>{course.title || 'Your course title'}</h3><p>{course.detail || 'Your short course description will appear here.'}</p><small>{(course.modulesText || '').split('\n').filter(line => line.trim()).length} outline topics · {course.coachName || 'Coach to be assigned'}</small></div>{course.image && <img src={course.image} alt="" />}</aside>
      </div>
      <footer className="admin-editor-footer"><button type="button" className="admin-cancel-button" onClick={() => setCourse(null)}>Cancel</button><button className="button button-green" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button></footer>
    </form></section></div>}
    {coach && <div className="admin-editor-backdrop"><section className="admin-editor-drawer"><form onSubmit={saveCoach}><header className="admin-editor-top"><h2>{coach.id ? 'Edit coach' : 'Add a coach'}</h2><button type="button" onClick={() => setCoach(null)}>×</button></header><div className="admin-editor-scroll"><label>Name<input required value={coach.name} onChange={e => setCoach({ ...coach, name: e.target.value })} /></label><label>Role or specialty<input value={coach.role} onChange={e => setCoach({ ...coach, role: e.target.value })} /></label><label>Email<input type="email" value={coach.email || ''} onChange={e => setCoach({ ...coach, email: e.target.value })} /></label><label>Photo URL<input value={coach.image || ''} onChange={e => setCoach({ ...coach, image: e.target.value })} placeholder="/images/coach.jpg" /></label>{coach.image && <img className="admin-coach-photo-preview" src={coach.image} alt="Coach portrait" />}<label>Short bio<textarea rows="5" value={coach.bio || ''} onChange={e => setCoach({ ...coach, bio: e.target.value })} /></label><label><input type="checkbox" checked={coach.active !== false} onChange={e => setCoach({ ...coach, active: e.target.checked })} /> Active for course assignments</label></div><footer className="admin-editor-footer"><button type="button" onClick={() => setCoach(null)}>Cancel</button><button className="button button-green" disabled={busy}>{busy ? 'Saving…' : 'Save coach'}</button></footer></form></section></div>}</div>
}
