import { useEffect, useState } from 'react'
import { defaultCourses, courseDuration } from './course-data.js'
import AdminPage from './AdminPage.jsx'

const whatsapp = 'https://wa.me/2349121751214'
const academyEmail = 'variseafrica@gmail.com'
const speakingEmail = 'femi4web3@gmail.com'
const applyPath = '/apply'
const paymentPath = '/payment'
const coursesPath = '/courses'
const whyPath = '/why-va-rise'
const productsPath = '/digital-products'
const coachPath = '/coach'
const cohortStart = '15 January 2027'
const cohortFee = '₦20,000'
const paystackCheckoutUrl = import.meta.env.VITE_PAYSTACK_CHECKOUT_URL || ''

const teamMembers = [
  {
    name: 'Blessing Adesina',
    role: 'Operations & Team Lead',
    bio: 'Coordinates day-to-day operations and supports the team in delivering a smooth learning experience.',
    image: '/images/blessing-adesina.jpg',
    linkedin: 'https://www.linkedin.com/in/blessing-adesina-596139315',
  },
  {
    name: 'Silverlyn Itsere',
    role: 'Executive Assistant',
    bio: 'Supports executive coordination, communication and the administrative details that keep work moving.',
    image: '/images/silverlyn-itsere.png',
    linkedin: 'https://www.linkedin.com/in/silverlyn-itsere-446359426',
  },
  {
    name: 'Eniola Ige',
    role: 'Social Media Manager',
    bio: 'Helps VA-RISE share useful updates and connect with learners and the wider digital skills community.',
    image: '/images/eniola-ige.jpg',
    linkedin: 'https://www.linkedin.com/in/ibukun-eniola-6450b7398',
  },
  {
    name: 'Fred Blossom',
    role: 'Community Manager 1',
    bio: 'Helps learners stay connected, find the information they need and take part in the VA-RISE community.',
    image: '/images/fred-blossom.jpg',
    linkedin: 'https://www.linkedin.com/in/blossom-fred',
  },
  {
    name: 'Chidera Chidebelu',
    role: 'Community Manager 2',
    bio: 'Supports learner communication and helps create a welcoming, organized community experience.',
    image: '/images/chidera-chidebelu.jpg',
    linkedin: 'https://www.linkedin.com/in/chidera-chidebelu-086740382',
  },
]

const benefits = [
  ['01', 'Learn online or in person', 'Join online from anywhere or arrange a physical class in Akure, Ondo State.'],
  ['02', 'Four weekends of practical training', 'Learn Friday to Sunday at 8pm, designed to fit around your week.'],
  ['03', 'Build proof of your skills', 'Complete at least five assignments and projects you can share with prospective clients.'],
  ['04', 'Keep your class recordings', 'We email recordings after each class. You can revisit them whenever you need.'],
  ['05', 'Personal mentorship', 'Get practical guidance from a coach with experience across executive assistance, digital marketing, project management and growth strategy.'],
  ['06', 'A cohort that makes room for you', 'We cap each cohort at 30 learners so everyone can be supported.'],
  ['07', 'Certificate and recommendation', 'Complete the training and receive a certificate. We can also recommend learners when employers ask.'],
  ['08', 'A chance to get real experience', 'Two top-performing learners in each cohort receive internship opportunities.'],
]

const faqs = [
  ['When does the next cohort start?', `The next cohort starts on ${cohortStart}. The programme runs for four weekends.`],
  ['What courses can I choose from?', 'Choose one specialisation: Executive / Administrative Assistance, Customer Support or Project Management. Training also introduces skills and tools such as lead generation, CRM and remote work mastery.'],
  ['Can I attend from outside Akure?', 'Yes. Online classes are available from anywhere. Physical classes are held in Akure, Ondo State; message the academy to arrange an in-person seat.'],
  ['What time are classes?', 'Classes are scheduled Friday to Sunday at 8pm. Contact the academy for the detailed cohort timetable.'],
  ['How much is tuition? Can I pay in instalments?', `Tuition for the next cohort is ${cohortFee}. Message the academy to ask about instalment options.`],
  ['Are scholarships available?', 'Two full scholarships are offered per cohort: one for a woman living with diabetes (proof required) and one for a single mother of at least two children. Contact the academy to ask about eligibility and applying.'],
  ['What if I miss a class?', 'Classes are recorded and sent to your email after each session. You keep access to recordings for your learning. Please do not transfer or resell them; they are VA-RISE intellectual property.'],
  ['How do I apply?', 'Complete the online cohort form. You will then continue to the payment page, where you can contact the academy for Paystack checkout details.'],
]

function Brand({ light = false }) {
  return <a className={'brand ' + (light ? 'brand-light' : '')} href="/#home" aria-label="VA-RISE Africa home">
    <span className="brand-logo"><img src="/variselogo.png" alt="" /></span>
    <span className="brand-name">VA-RISE <b>AFRICA</b><small>DIGITAL ACADEMY</small></span>
  </a>
}

function Arrow() { return <span aria-hidden="true">↗</span> }

function SiteHeader({ compact = false }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <header className="site-header"><div className="container nav-row">
    <Brand />
    {compact ? <a className="plain-link" href="/#home">Back to the academy</a> : <>
      <button className="nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(!menuOpen)}>
        <span>{menuOpen ? 'Close' : 'Menu'}</span><span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
      </button>
      <nav id="site-navigation" className={menuOpen ? 'is-open' : ''} aria-label="Main navigation">
        <a href={coursesPath}>Courses</a>
        <a href={whyPath}>Why VA-RISE</a>
        <a href={productsPath}>Digital Products</a>
        <a href={coachPath}>Your coach</a>
        <a className="nav-cta" href={applyPath}>Join the next cohort <Arrow /></a>
      </nav>
    </>}
  </div></header>
}

function ApplyPage({ courses }) {
  const requestedCourse = new URLSearchParams(window.location.search).get('course')
  const selectedCourse = courses.some(course => course.title === requestedCourse) ? requestedCourse : ''
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setSubmitting(true)
    const formData = new FormData(event.currentTarget)
    const application = Object.fromEntries(formData.entries())
    try {
      const response = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(application) })
      if (response.status !== 404) {
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Could not save your registration. Please try again.')
      }
      sessionStorage.setItem('vaRiseApplication', JSON.stringify(application))
      const course = courses.find(item => item.title === application.course)
      window.location.assign(`${paymentPath}${course ? `?course=${course.slug}` : ''}`)
    } catch (error) {
      setSubmitError(error.message || 'Could not save your registration. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <SiteHeader compact />
    <main className="apply-page">
      <div className="apply-layout container">
        <section className="apply-intro">
          <div className="eyebrow"><span className="eyebrow-line"/> NEXT COHORT · {cohortStart.toUpperCase()}</div>
          <h1>Take the first step toward your <em>next opportunity.</em></h1>
          <p>Share a few details to start your application. We’ll send them to the VA-RISE team on WhatsApp so they can confirm availability and guide you through registration.</p>
          <div className="apply-facts"><span><b>Starts</b> {cohortStart}</span><span><b>Tuition</b> {cohortFee}</span><span><b>Format</b> Online or in person in Akure</span></div>
        </section>
        <form className="apply-form" onSubmit={handleSubmit}>
          <h2>Cohort application</h2>
          <p>All fields are required.</p>
          <label htmlFor="app-name">Full name</label>
          <input id="app-name" name="name" autoComplete="name" required />
          <label htmlFor="app-email">Email address</label>
          <input id="app-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="app-phone">Phone number (WhatsApp)</label>
          <input id="app-phone" name="phone" type="tel" autoComplete="tel" required />
          <label htmlFor="app-location">City and country</label>
          <input id="app-location" name="location" autoComplete="address-level2" required />
          <label htmlFor="app-course">Preferred specialisation</label>
          <select id="app-course" name="course" defaultValue={selectedCourse} required>
            <option value="" disabled>Select a course</option>
            {courses.map(course => <option key={course.number}>{course.title}</option>)}
          </select>
          <label htmlFor="app-format">How would you like to attend?</label>
          <select id="app-format" name="format" defaultValue="" required>
            <option value="" disabled>Select a learning format</option>
            <option>Online</option><option>In person in Akure</option><option>Not sure yet</option>
          </select>
          {submitError && <p className="form-error" role="alert">{submitError}</p>}
          <button className="button button-green apply-submit" type="submit" disabled={submitting}>{submitting ? 'Saving your registration…' : 'Continue to payment'} {!submitting && <Arrow />}</button>
          <small>Your details are kept in this browser for the next step. You can choose to send them to the academy on WhatsApp from the payment page.</small>
        </form>
      </div>
    </main>
    <footer className="footer"><div className="container footer-bottom"><span>© {new Date().getFullYear()} VA-RISE Africa Digital Academy</span><a href={'mailto:' + academyEmail}>Contact the academy</a></div></footer>
  </>
}

function PaymentPage({ courses }) {
  const requestedSlug = new URLSearchParams(window.location.search).get('course')
  const requestedCourse = courses.find(course => course.slug === requestedSlug)
  let application = null
  try {
    application = JSON.parse(sessionStorage.getItem('vaRiseApplication') || 'null')
  } catch {
    application = null
  }

  const message = [
    application
      ? `Hello VA-RISE Africa, I have completed the cohort registration form and would like to pay for the ${cohortStart} cohort.`
      : `Hello VA-RISE Africa, I would like information about paying for the ${cohortStart} cohort.`,
    application?.name ? `Name: ${application.name}` : null,
    application?.email ? `Email: ${application.email}` : null,
    application?.phone ? `Phone: ${application.phone}` : null,
    application?.location ? `Location: ${application.location}` : null,
    application?.course ? `Course: ${application.course}` : null,
    application?.format ? `Learning preference: ${application.format}` : null,
    `Tuition: ${cohortFee}`,
  ].filter(Boolean).join('\n')
  const whatsappPaymentUrl = `${whatsapp}?text=${encodeURIComponent(message)}`

  return <>
    <SiteHeader compact />
    <main className="payment-page">
      <div className="payment-layout container">
        <section className="payment-intro">
          <div className="eyebrow"><span className="eyebrow-line"/> REGISTRATION · {cohortStart.toUpperCase()}</div>
          <h1>{application?.name ? `Thanks, ${application.name.split(' ')[0]}.` : requestedCourse ? 'Your course is selected.' : 'Complete your application first.'}</h1>
          <p>{application ? 'Your form is ready. Review the cohort details and continue to the Paystack checkout link from VA-RISE Africa.' : requestedCourse ? 'Complete the short registration form to confirm your place and continue with payment.' : 'The cohort fee is shown below. Complete the short lead form to select your course and continue with registration.'}</p>
          <div className="payment-summary">
            <div><span>Next cohort</span><b>{cohortStart}</b></div>
            <div><span>Selected course</span><b>{application?.course || requestedCourse?.title || 'Choose during application'}</b></div>
            <div><span>Attendance</span><b>{application?.format || 'Online or in person in Akure'}</b></div>
            <div className="payment-total"><span>Total tuition</span><b>{cohortFee}</b></div>
          </div>
        </section>
        <section className="payment-card">
          <span className="global-guide-label">COHORT PAYMENT</span>
          <h2>Complete your cohort payment</h2>
          <p>Use the Paystack checkout link supplied by VA-RISE Africa. Your registration details can be sent with your request so the team can match your payment to your application.</p>
          {!application ? <a className="button button-green payment-button" href={`${applyPath}${requestedCourse ? `?course=${encodeURIComponent(requestedCourse.title)}` : ''}`}>Complete the cohort form <Arrow /></a> : paystackCheckoutUrl ? <a className="button button-green payment-button" href={paystackCheckoutUrl}>Pay {cohortFee} with Paystack <Arrow /></a> : <a className="button button-green payment-button" href={whatsappPaymentUrl} target="_blank" rel="noreferrer">Request your Paystack link <Arrow /></a>}
          <small>{!application ? 'Your course selection will be carried into the registration form.' : paystackCheckoutUrl ? 'You will be redirected to Paystack to complete payment.' : 'The Paystack link is not connected yet. This opens WhatsApp with your form details so you can request it from the academy.'}</small>
        </section>
      </div>
    </main>
    <footer className="footer"><div className="container footer-bottom"><span>© {new Date().getFullYear()} VA-RISE Africa Digital Academy</span><a href={'mailto:' + academyEmail}>Contact the academy</a></div></footer>
  </>
}

function CourseDetailPage({ course }) {
  return <>
    <SiteHeader compact />
    <main className="course-detail-page">
      <section className="course-detail-hero">
        <div className="container course-detail-hero-inner">
          <div>
            <a className="course-back-link" href={coursesPath}>← All courses</a>
            <div className="eyebrow"><span className="eyebrow-line"/> COURSE {course.number} · NEXT COHORT {cohortStart.toUpperCase()}</div>
            <h1>{course.title}</h1>
            <p>{course.detail} Build practical skills through guided lessons, weekly assignments and a final project you can show to prospective clients or employers.</p>
            <div className="course-detail-meta"><span><b>Duration</b>{courseDuration}</span><span><b>Format</b>Online or in person in Akure</span><span><b>Tuition</b>{cohortFee}</span></div>
          </div>
          <aside className="course-enroll-card">
            <span className="global-guide-label">JANUARY 2027 COHORT</span>
            {course.image && <img className="course-detail-image" src={course.image} alt={`${course.title} course`} />}
            <h2>Ready to get started?</h2>
            <p>Join the next four-weekend cohort. Class recordings are provided, and you’ll complete practical assignments as you learn.</p>
            <a className="button button-green course-payment-button" href={`${paymentPath}?course=${course.slug}`}>Continue to payment <Arrow /></a>
            <small>Payment and registration details are confirmed with the VA-RISE team.</small>
          </aside>
        </div>
      </section>
      <section className="container course-detail-content">
        <div className="course-detail-main">
          <section aria-labelledby="course-expect-heading">
            <span className="eyebrow">WHAT TO EXPECT</span>
            <h2 id="course-expect-heading">A practical course with work to show.</h2>
            <p>Classes run Friday to Sunday at 8pm over four weekends. Expect demonstrations, guided practice, assignments and feedback. You’ll work toward a practical capstone project and can revisit emailed class recordings after each session.</p>
          </section>
          <section aria-labelledby="course-modules-heading">
            <span className="eyebrow">COURSE OUTLINE</span>
            <h2 id="course-modules-heading">What you’ll cover</h2>
            <ol className="course-module-list">{course.modules.map((module, index) => <li key={module}><span>{String(index + 1).padStart(2, '0')}</span><p>{module}</p></li>)}</ol>
          </section>
          <section aria-labelledby="course-outcomes-heading">
            <span className="eyebrow">BY THE END</span>
            <h2 id="course-outcomes-heading">Skills you can put to work</h2>
            <ul className="course-outcome-list">{course.outcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>
          </section>
        </div>
        <aside className="course-coach-card" aria-label="Assigned course coach">
          <span className="eyebrow">YOUR ASSIGNED COACH</span>
          {course.coach ? <>
            <img src={course.coach.image} alt={course.coach.name} />
            <h2>{course.coach.name}</h2>
            <p>{course.coach.role}</p>
          </> : <>
            <div className="course-coach-empty" aria-hidden="true">VA</div>
            <h2>Coach assignment coming soon</h2>
            <p>The VA-RISE team will confirm your coach for this specialisation.</p>
          </>}
          <a href={coachPath}>Meet the VA-RISE team <Arrow /></a>
        </aside>
      </section>
      <section className="course-detail-footer-cta"><div className="container"><div><span className="final-kicker">COHORT STARTS {cohortStart.toUpperCase()}</span><h2>Take your next step in {course.title}.</h2></div><a className="button button-lime course-payment-button" href={`${paymentPath}?course=${course.slug}`}>Continue to payment <Arrow /></a></div></section>
    </main>
    <SimpleFooter />
  </>
}

const digitalLearning = [
  ['01', 'Lead Generation', 'Learn practical ways to find, qualify and organise potential clients for businesses.'],
  ['02', 'CRM Tools', 'Explore how customer relationship tools help teams manage contacts and follow-ups.'],
  ['03', 'Remote Work Mastery', 'Build communication, organisation and collaboration habits for remote teams.'],
]

function SimpleFooter() {
  return <footer className="footer"><div className="container footer-top"><Brand light/><div className="footer-contact"><a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp · +234 912 175 1214</a><a href={'mailto:' + academyEmail}>{academyEmail}</a></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} VA-RISE Africa Digital Academy</span><a href="/#home">Back to home ↑</a></div></footer>
}

function CoursesPage({ courses }) {
  return <>
    <SiteHeader />
    <main className="directory-page">
      <section className="directory-heading container">
        <div className="eyebrow"><span className="eyebrow-line"/> VA-RISE AFRICA COURSES</div>
        <h1>Choose a skill path.<br/><em>Build with practice.</em></h1>
        <p>Explore the current virtual assistant specialisations and the additional digital skills covered by VA-RISE Africa.</p>
      </section>
      <section className="container catalog-section" aria-labelledby="specialisations-heading">
        <div className="catalog-section-heading"><span className="eyebrow">COHORT SPECIALISATIONS</span><h2 id="specialisations-heading">Choose one course for the cohort.</h2></div>
        <div className="catalog-grid">
          {courses.map(course => <article className="catalog-card" key={course.number}>
            <div className="course-card-image">{course.image ? <img src={course.image} alt={`${course.title} course`} loading="lazy" decoding="async" /> : <span>{course.number}</span>}</div>
            <span className="catalog-number">{course.number} · SPECIALISATION</span>
            <h3>{course.title}</h3>
            <p>{course.detail}</p>
            <a className="button button-green catalog-enroll-button" href={`${coursesPath}/${course.slug}`}>Enroll now <Arrow /></a>
          </article>)}
        </div>
      </section>
      <section className="catalog-extra">
        <div className="container catalog-extra-inner">
          <div><span className="eyebrow">ALSO INCLUDED</span><h2>Digital skills for your day-to-day work.</h2><p>These topics complement the main specialisation. Visit Digital Products for additional learning options.</p></div>
          <div className="catalog-tags">{digitalLearning.map(([number,title]) => <span key={number}>{title}</span>)}</div>
          <a className="button button-green" href={productsPath}>Explore digital products <Arrow /></a>
        </div>
      </section>
    </main>
    <SimpleFooter />
  </>
}

function TestimonialCards() {
  const testimonials = [
    {
      quote: 'I can tell that the rest of the class will be life transforming from the first class. I was educated and my mind is so determined to utilise all we will be taught as a tool for financial independence.',
      name: 'Blessing Awojinmi',
      initials: 'BA',
    },
    {
      quote: 'The class was very transparent and practical. We genuinely appreciate all the knowledge, guidance, and support you gave us throughout the training.',
      name: 'Matthew',
      initials: 'M',
    },
  ]

  return <div className="testimonial-grid">{testimonials.map(({quote,name,initials}) => <article className="story-card" key={name}>
    <p>“{quote}”</p>
    <div className="story-foot"><span className="anonymous-avatar">{initials}</span><span><b>{name}</b><small>VA-RISE learner · 2026 cohort</small></span><span className="story-tag">LEARNER STORY</span></div>
  </article>)}</div>
}

function WhyPage() {
  return <>
    <SiteHeader />
    <main className="directory-page">
      <section className="directory-heading container">
        <div className="eyebrow"><span className="eyebrow-line"/> ABOUT VA-RISE AFRICA</div>
        <h1>A platform for practical learning and <em>career growth.</em></h1>
        <p>VA-RISE Africa Digital Academy helps learners build useful digital skills, practise them through projects and prepare for opportunities in a changing world of work.</p>
      </section>
      <section className="container platform-grid" aria-label="The VA-RISE learning experience">
        {benefits.slice(0, 6).map(([number,title,detail]) => <article className="platform-card" key={number}><span>{number}</span><div><h2>{title}</h2><p>{detail}</p></div></article>)}
      </section>
      <section className="platform-story">
        <div className="container platform-story-layout">
          <div><span className="eyebrow">LEARNER EXPERIENCE</span><h2>Hear it from our <em>learners.</em></h2><p>Real reflections from people who have experienced VA-RISE training.</p></div>
          <TestimonialCards />
        </div>
      </section>
    </main>
    <SimpleFooter />
  </>
}

function DigitalProductsPage() {
  return <>
    <SiteHeader />
    <main className="directory-page">
      <section className="directory-heading container">
        <div className="eyebrow"><span className="eyebrow-line"/> LEARN BEYOND THE COHORT</div>
        <h1>Digital products and <em>short courses.</em></h1>
        <p>Explore additional learning from VA-RISE Africa in the practical skills that support virtual assistance and remote work.</p>
      </section>
      <section className="container catalog-section" aria-label="Additional digital learning">
        <div className="catalog-grid product-grid">
          {digitalLearning.map(([number,title,detail]) => <article className="catalog-card product-card" key={number}>
            <span className="catalog-number">DIGITAL LEARNING · {number}</span>
            <h2>{title}</h2>
            <p>{detail}</p>
            <a className="catalog-link" href={whatsapp + '?text=' + encodeURIComponent(`Hello VA-RISE Africa, please share details about your ${title} digital course or product.`)} target="_blank" rel="noreferrer">Ask about this course <Arrow /></a>
          </article>)}
        </div>
      </section>
      <section className="catalog-extra"><div className="container catalog-extra-inner"><div><span className="eyebrow">NEED HELP CHOOSING?</span><h2>We can help you find the right next step.</h2><p>Message the academy for current course availability, format and pricing.</p></div><a className="button button-green" href={whatsapp + '?text=' + encodeURIComponent('Hello VA-RISE Africa, please share your current digital products and short course options.')} target="_blank" rel="noreferrer">Chat with VA-RISE <Arrow /></a></div></section>
    </main>
    <SimpleFooter />
  </>
}

function CoachPage() {
  return <>
    <SiteHeader />
    <main className="directory-page coach-page">
      <section className="container coach-layout">
        <div className="coach-image-wrap"><img src="/images/jesufemi-ogundare-founder.jpg" alt="Jesufemi Ogundare, founder of VA-RISE Africa"/><div className="coach-photo-caption"><b>JESUFEMI OGUNDARE</b><span>FOUNDER · PROFESSIONAL CAREER COACH / TRAINER</span></div></div>
        <div className="coach-content"><div className="eyebrow"><span className="eyebrow-line"/> MEET YOUR COACHES</div><h1>Meet the people behind <em>VA-RISE Africa.</em></h1><p className="coach-intro">Jesufemi Ogundare · Founder &amp; Lead Coach</p><p>I’m a Project Manager and Growth Strategist for a US-based PropTech brand, and a Career Coach and founder at VA-RISE Africa. My work spans Executive Assistance, Digital Marketing, project management and growth strategy.</p><p>I built VA-RISE to help people move from learning skills to applying them with confidence — and pursuing opportunities in the changing world of work.</p><div className="coach-pill-row"><span>Project Manager</span><span>Growth Strategist</span><span>Career Coach</span></div><a className="button button-green" href={'mailto:' + speakingEmail + '?subject=' + encodeURIComponent('Invite Jesufemi to speak')}>Invite Jesufemi to speak <Arrow /></a></div>
      </section>
      <section className="team-section" aria-labelledby="team-heading">
        <div className="container">
          <div className="team-heading"><div className="eyebrow"><span className="eyebrow-line"/> OUR TEAM</div><h2 id="team-heading">A team here to <em>support your rise.</em></h2><p>Meet the people who help deliver the VA-RISE learning and community experience.</p></div>
          <div className="team-grid">{teamMembers.map((member) => <article className="team-card" key={member.name}>
            <div className="team-portrait"><img src={member.image} alt={`${member.name}, ${member.role}`} loading="lazy" decoding="async" /></div>
            <div className="team-card-copy"><div className="team-role">{member.role}</div><h3>{member.name}</h3><p>{member.bio}</p><a href={member.linkedin} target="_blank" rel="noopener noreferrer">View LinkedIn profile <Arrow /></a></div>
          </article>)}</div>
        </div>
      </section>
    </main>
    <SimpleFooter />
  </>
}

function App() {
  const [openFaq, setOpenFaq] = useState(null)
  const [courses, setCourses] = useState(defaultCourses)
  useEffect(() => {
    fetch('/api/courses').then(response => response.ok ? response.json() : Promise.reject())
      .then(items => Array.isArray(items) && items.length && setCourses(items))
      .catch(() => {})
  }, [])
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const detailSlug = path.startsWith(`${coursesPath}/`) ? path.slice(coursesPath.length + 1) : ''
  const detailCourse = courses.find(course => course.slug === detailSlug)
  if (detailCourse) return <CourseDetailPage course={detailCourse} />
  if (path === '/admin') return <AdminPage coaches={[{ name: 'Jesufemi Ogundare', role: 'Founder · Project Manager / Career Coach', image: '/images/jesufemi-ogundare-founder.jpg' }, ...teamMembers]} />
  if (path === applyPath) return <ApplyPage courses={courses} />
  if (path === paymentPath) return <PaymentPage courses={courses} />
  if (path === coursesPath) return <CoursesPage courses={courses} />
  if (path === whyPath) return <WhyPage />
  if (path === productsPath) return <DigitalProductsPage />
  if (path === coachPath) return <CoachPage />
  return <>
    <SiteHeader />

    <main>
      <section className="hero" id="home"><div className="hero-grid">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> NEXT COHORT · {cohortStart.toUpperCase()}</div>
          <h1>Become a skilled, confident &amp; <em>job-ready</em> Virtual Assistant.</h1>
          <p className="hero-lede">Build high-demand digital skills and practical experience in four weekends. Learn from home, grow your confidence and get ready to pursue remote opportunities.</p>
        </div>
        <div className="hero-visual"><div className="portrait-frame"><img src="/images/va-rise-hero.jpg" alt="Professional woman holding a laptop" /></div><div className="hero-tag"><span className="tag-spark">✳</span><span>Practical learning.<br/><b>Real-world confidence.</b></span></div><div className="hero-side-label">YOUR REMOTE WORK JOURNEY STARTS HERE</div></div>
      </div><div className="hero-bottom container"><span>LEARN WITH PURPOSE</span><span className="hero-bottom-line"/><span>GROW WITH CONFIDENCE</span><span className="hero-bottom-line"/><span>RISE INTO YOUR NEXT ROLE</span></div></section>

      <section className="cohort-strip"><div className="container strip-inner"><div className="strip-date"><span className="calendar-icon">▦</span><span><small>NEXT COHORT STARTS</small><b>{cohortStart}</b></span></div><div className="strip-divider"/><div className="strip-item"><small>PROGRAMME</small><b>4 weekends · Friday–Sunday · 8pm</b></div><div className="strip-divider"/><div className="strip-item"><small>COHORT FEE</small><b>{cohortFee}</b></div><a href={applyPath} className="strip-link">Save my place <Arrow /></a></div></section>

      <section className="global-work-section" aria-labelledby="global-work-title">
        <div className="container global-work-layout">
          <div className="global-work-copy">
            <div className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT OPPORTUNITY CAN BE GLOBAL</div>
            <h2 id="global-work-title">Build skills for global work—and <em>more financial freedom.</em></h2>
            <p>When you can solve real business problems remotely, your opportunities aren’t limited to your location. Learn in-demand VA and digital skills, show what you can do, and pursue work with local and international companies. It’s a practical step toward greater financial independence—built through skill, consistency and experience.</p>
            <div className="global-work-benefits">
              <span><b>01</b> Find opportunities beyond your local market</span>
              <span><b>02</b> Offer practical services businesses need</span>
              <span><b>03</b> Build toward more income choices and independence</span>
            </div>
          </div>
          <aside className="global-guide-card" aria-label="Free global virtual assistant starter guide">
            <span className="global-guide-label">YOUR FREE FIRST STEP</span>
            <h3>Start building your global-work plan.</h3>
            <p>Get a practical guide to choosing a service, proving your skills and introducing yourself to companies at home and abroad.</p>
            <a className="button button-green" href={whatsapp + '?text=' + encodeURIComponent('Hello VA-RISE Africa, please send me the free starter guide to building virtual assistant skills and pursuing local and international work.')} target="_blank" rel="noreferrer">Get my free starter guide <Arrow /></a>
            <small>Message us on WhatsApp and we’ll share the guide with you.</small>
          </aside>
        </div>
      </section>

      <section className="section reasons-section" id="why-us"><div className="container"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> THE VA-RISE EXPERIENCE</div><h2>Training built for the <em>real world.</em></h2></div><p>We focus on practical learning, personal support and a community where you can grow into the work.</p></div>
        <div className="benefit-grid">{benefits.map(([num,title,desc])=><article className="benefit-card" key={num}><span className="benefit-num">{num}</span><div><h3>{title}</h3><p>{desc}</p></div></article>)}</div>
        <p className="recording-note">Class recordings are provided for your personal learning. They are VA-RISE intellectual property and must not be transferred or resold.</p>
      </div></section>

      <section className="section courses-section" id="courses"><div className="container"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR SPECIALISATION</div><h2>Choose your path.<br/><em>Learn by doing.</em></h2></div><p>Choose one area to focus on, then put your learning into practice through assignments, projects and mentorship.</p></div>
        <div className="course-grid">{courses.map(course => <article className="course-card" key={course.number}><div className="course-card-image">{course.image ? <img src={course.image} alt={`${course.title} course`} loading="lazy" decoding="async" /> : <span>{course.number}</span>}</div><div className="course-card-content"><div className="course-top"><span>{course.number}</span><span className="course-arrow">↗</span></div><h3>{course.title}</h3><p>{course.detail}</p><a className="button button-green course-enroll-button" href={`${coursesPath}/${course.slug}`}>Enroll now <Arrow /></a></div></article>)}</div>
        <div className="toolkit"><span className="toolkit-label">ALSO EXPLORE</span><span>Lead Generation</span><i/><span>CRM tools</span><i/><span>Remote Work Mastery</span></div>
      </div></section>

      <section className="section coach-section" id="coach"><div className="container coach-layout"><div className="coach-image-wrap"><img src="/images/jesufemi-ogundare-founder.jpg" alt="Jesufemi Ogundare"/><div className="coach-photo-caption"><b>JESUFEMI OGUNDARE</b><span>FOUNDER · PROFESSIONAL CAREER COACH / TRAINER</span></div></div><div className="coach-content"><div className="eyebrow eyebrow-light"><span className="eyebrow-line"/> MEET YOUR COACH</div><h2>Guidance grounded in <em>doing the work.</em></h2><p className="coach-intro">Hello, I’m Jesufemi.</p><p>I’m a Project Manager and Growth Strategist for a US-based PropTech brand, and a Career Coach and founder at VA-RISE Africa. My work spans Executive Assistance, Digital Marketing, project management and growth strategy.</p><p>I built VA-RISE to help people move from learning skills to applying them with confidence — and pursuing opportunities in the changing world of work.</p><div className="coach-pill-row"><span>Project Manager</span><span>Growth Strategist</span><span>Career Coach</span></div><a className="button button-lime" href={'mailto:' + speakingEmail + '?subject=' + encodeURIComponent('Invite Jesufemi to speak')}>Invite Jesufemi to speak <Arrow /></a></div></div></section>

      <section className="section outcome-section"><div className="container outcome-layout"><div className="outcome-label"><div className="eyebrow"><span className="eyebrow-line"/> LEARNER STORIES</div><h2>Hear it from our <em>learners.</em></h2><p>Real reflections from people who have experienced VA-RISE training.</p></div><TestimonialCards /></div></section>

      <section className="section invest-section" id="investment"><div className="container investment-layout"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT STEP</div><h2>Invest in skills<br/>you can <em>put to work.</em></h2><p>Tuition for the next cohort is {cohortFee}. Instalment options may be available — complete the form to continue to payment and contact the academy for the current options.</p><div className="scholarship-card"><span className="scholarship-star">✳</span><div><b>Full scholarship opportunities</b><p>Two learners per cohort: a woman living with diabetes (proof required) and a single mother of at least two children. Reach out to ask about applying.</p></div></div></div>
        <div className="price-card"><div className="price-label">JANUARY 2027 COHORT</div><div className="price-row"><strong>{cohortFee}</strong></div><p className="price-sub">Four weeks of focused training</p><ul><li>Choose one course specialisation</li><li>Online learning or in-person in Akure</li><li>5+ assignments and practical projects</li><li>Recorded sessions and certificate</li><li>Ask about instalment options</li></ul><a className="button button-green price-button" href={applyPath}>Apply for the cohort <Arrow /></a><small>Continue to the payment page after submitting your form.</small></div>
      </div></section>

      <section className="section speaking-section"><div className="container speaking-layout"><div><div className="eyebrow eyebrow-light"><span className="eyebrow-line"/> FOR ORGANISATIONS</div><h2>Bring future-of-work skills to your community.</h2><p>Jesufemi is available to speak and teach at churches, schools, workplaces, community programmes and social gatherings — in person or virtually. Sessions can be tailored to your audience.</p></div><div className="speaking-topics"><h3>Speaking topics include</h3><ul><li>Building professional identity and positioning</li><li>Personal branding for the world of work</li><li>Understanding remote work and in-demand skills</li><li>Finding global opportunities and becoming job-ready</li><li>Using digital tools and AI for career growth</li><li>Turning skills into income and opportunity</li></ul><a href={'mailto:' + speakingEmail + '?subject=' + encodeURIComponent('Speaking invitation for Jesufemi Ogundare')} className="plain-link light-link">Invite Jesufemi to your event <Arrow /></a></div></div></section>

      <section className="section faq-section"><div className="container faq-layout"><div><div className="eyebrow"><span className="eyebrow-line"/> GOOD TO KNOW</div><h2>Questions people ask.</h2><p>Need more details? The academy can help with the timetable, payment plan and registration.</p><a className="plain-link" href={'mailto:' + academyEmail}>Email the academy <Arrow /></a></div><div className="faq-list">{faqs.map(([question,answer],i)=><article className={'faq-item ' + (openFaq===i?'is-open':'')} key={question}><button className="faq-question" aria-expanded={openFaq===i} onClick={()=>setOpenFaq(openFaq===i?null:i)}><span>{question}</span><span className="faq-plus">+</span></button>{openFaq===i&&<p className="faq-answer">{answer}</p>}</article>)}</div></div></section>

      <section className="final-cta"><div className="container final-inner"><div className="final-copy"><span className="final-kicker">COHORT STARTS {cohortStart.toUpperCase()}</span><h2>Your next opportunity<br/>could start <em>with one skill.</em></h2><p>Take the first step. Complete the form and continue to payment.</p></div><div className="final-actions"><a className="button button-lime" href={applyPath}>Join the cohort <Arrow /></a><a href={'mailto:' + academyEmail} className="final-email">or email {academyEmail}</a></div></div></section>
    </main>

    <footer className="footer"><div className="container footer-top"><Brand light/><div className="footer-contact"><a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp · +234 912 175 1214</a><a href={'mailto:' + academyEmail}>{academyEmail}</a><a href={'mailto:' + speakingEmail}>Speaking · {speakingEmail}</a></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} VA-RISE Africa Digital Academy</span><span>Learn with purpose. Grow with confidence.</span><a href="#home">Back to top ↑</a></div></footer>
    <div className="mobile-bar"><div><b>{cohortFee}</b><small>Next cohort · 15 Jan</small></div><a href={applyPath}>Join the cohort <Arrow /></a></div>
  </>
}

export default App
