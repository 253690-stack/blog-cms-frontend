const TECH_STACK = [
  {
    name: 'C',
    category: 'Sistemas & Bajo Nivel',
    level: 'Memoria, punteros y estructuras eficientes',
  },
  {
    name: 'C++',
    category: 'Alto Rendimiento',
    level: 'POO, STL, algoritmos y optimización',
  },
  {
    name: 'Java',
    category: 'Arquitectura Empresarial',
    level: 'Servicios robustos, patrones y concurrencia',
  },
  {
    name: 'Python',
    category: 'Backend & Automatización',
    level: 'APIs modernas, scripting y pipelines de datos',
  },
  {
    name: 'React',
    category: 'Frontend Moderno',
    level: 'Interfaces reactivas, estado y editores visuales',
  },
  {
    name: 'FastAPI',
    category: 'APIs RESTful',
    level: 'Endpoints asíncronos, OpenAPI y validación Pydantic',
  },
  {
    name: 'MySQL',
    category: 'Bases de Datos',
    level: 'Modelado relacional, índices y consultas SQL',
  },
]

const FEATURED_PROJECTS = [
  {
    tag: 'Proyecto Destacado · CMS & SSG',
    title: 'Headless Block CMS + Pipeline SSG',
    description:
      'Plataforma de publicación modular con editor visual de 3 columnas en tiempo real, renderizado desacoplado por bloques JSON y compilación estática automatizada mediante FastAPI.',
    stack: ['React', 'FastAPI', 'JSON Blocks', 'SSG'],
    actionLabel: 'Ver Publicaciones',
    targetView: 'blog',
  },
  {
    tag: 'Arquitectura Backend',
    title: 'Motor de Servicios REST de Alta Concurrencia',
    description:
      'Diseño de microservicios con autenticación Bearer, validación estricta de esquemas, persistencia relacional optimizada en MySQL y documentación automática OpenAPI.',
    stack: ['Python', 'FastAPI', 'MySQL', 'Docker'],
    actionLabel: null,
    targetView: null,
  },
  {
    tag: 'Ingeniería de Sistemas',
    title: 'Simulador de Estructuras de Datos & Compilación',
    description:
      'Implementación en C y C++ de árboles balanceados, tablas hash y gestión manual de memoria enfocada en latencia mínima y análisis asintótico.',
    stack: ['C', 'C++', 'Estructuras', 'CLI'],
    actionLabel: null,
    targetView: null,
  },
  {
    tag: 'Sistemas Orientados a Objetos',
    title: 'Gestor Académico & Control Transaccional',
    description:
      'Aplicación multicapa desarrollada en Java con principios SOLID, manejo de concurrencia y capa de datos transaccional respaldada por MySQL.',
    stack: ['Java', 'MySQL', 'SOLID', 'MVC'],
    actionLabel: null,
    targetView: null,
  },
]

export default function LandingPage({ onNavigate }) {
  const scrollToProjects = () => {
    const el = document.getElementById('proyectos')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <main className="landing-container">
      <section id="hero" className="hero-section">
        <div className="hero-content">
          <p className="hero-greeting">Hola, soy Brandon Cruz</p>
          <h1 className="hero-title">Brandon. Build. Scale. Optimize.</h1>
          <p className="hero-description">
            Ingeniero en Sistemas enfocado en diseñar arquitecturas limpias, APIs rápidas y
            experiencias web modernas. Construyo soluciones que combinan rendimiento de sistemas,
            bases de datos sólidas e interfaces intuitivas.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn-cyan-outline" onClick={scrollToProjects}>
              Ver mis proyectos
            </button>
            <button
              type="button"
              className="btn-ghost-link"
              onClick={() => onNavigate('blog')}
            >
              Explorar el Blog →
            </button>
          </div>
        </div>

        <div className="hero-photo-wrapper">
          <div className="profile-frame">
            <div className="profile-card">
              <div className="profile-avatar-box" aria-label="Espacio para fotografía de perfil">
                <svg
                  className="profile-avatar-svg"
                  viewBox="0 0 160 160"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="Retrato estilizado de Brandon Cruz"
                >
                  <circle cx="80" cy="56" r="28" stroke="#64ffda" strokeWidth="2.5" fill="#172a46" />
                  <path
                    d="M32 138C32 110.386 53.4903 88 80 88C106.51 88 128 110.386 128 138"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    fill="#172a46"
                  />
                  <text
                    x="80"
                    y="62"
                    textAnchor="middle"
                    fill="#e6f1ff"
                    fontSize="16"
                    fontWeight="700"
                    fontFamily="Fira Code, monospace"
                  >
                    BC
                  </text>
                </svg>
                <span className="profile-badge">Ingeniero en Sistemas</span>
                <span className="profile-caption">Brandon Cruz · Foto de Perfil</span>
              </div>
            </div>
            <div className="profile-frame-offset" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section id="sobre-mi" className="portfolio-section">
        <div className="section-heading">
          <span className="section-number">01.</span>
          <h2>Sobre mí</h2>
          <div className="section-line" />
        </div>

        <div className="about-grid">
          <div className="about-text">
            <p>
              Soy <strong>Brandon Cruz</strong>, Ingeniero en Sistemas apasionado por entender cómo
              funcionan las aplicaciones desde el nivel más cercano al hardware hasta la experiencia
              final en el navegador.
            </p>
            <p>
              Disfruto diseñar sistemas escalables, optimizar consultas y construir herramientas de
              desarrollo como este <strong>CMS modular con renderizado en vivo</strong> y pipeline
              de generación estática (SSG) conectado a FastAPI.
            </p>
            <p>
              Mi enfoque une la precisión de lenguajes compilados como <code>C</code>,{' '}
              <code>C++</code> y <code>Java</code> con la agilidad de <code>Python</code>,{' '}
              <code>FastAPI</code> y <code>React</code>.
            </p>
          </div>

          <aside className="about-card">
            <p className="about-card-label">Perfil Técnico</p>
            <ul className="about-highlights">
              <li>
                <span className="highlight-dot" />
                <span>Arquitectura Full-Stack (React + FastAPI)</span>
              </li>
              <li>
                <span className="highlight-dot" />
                <span>Diseño de APIs REST y validación de esquemas</span>
              </li>
              <li>
                <span className="highlight-dot" />
                <span>Modelado relacional y tuning en MySQL</span>
              </li>
              <li>
                <span className="highlight-dot" />
                <span>Estructuras de datos y algoritmos en C / C++ / Java</span>
              </li>
            </ul>
          </aside>
        </div>
      </section>

      <section id="lenguajes" className="portfolio-section">
        <div className="section-heading">
          <span className="section-number">02.</span>
          <h2>Lenguajes & Tecnologías</h2>
          <div className="section-line" />
        </div>

        <div className="languages-grid">
          {TECH_STACK.map((tech, idx) => (
            <article key={tech.name} className="language-card">
              <div className="language-card-top">
                <span className="language-index">0{idx + 1}</span>
                <span className="language-category">{tech.category}</span>
              </div>
              <h3 className="language-name">{tech.name}</h3>
              <p className="language-desc">{tech.level}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="proyectos" className="portfolio-section">
        <div className="section-heading">
          <span className="section-number">03.</span>
          <h2>Proyectos Destacados</h2>
          <div className="section-line" />
        </div>

        <div className="projects-grid">
          {FEATURED_PROJECTS.map((project) => (
            <article key={project.title} className="project-card">
              <div className="project-card-header">
                <span className="project-tag">{project.tag}</span>
              </div>
              <h3 className="project-title">{project.title}</h3>
              <p className="project-description">{project.description}</p>
              <div className="project-footer">
                <ul className="project-stack">
                  {project.stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {project.actionLabel && project.targetView && (
                  <button
                    type="button"
                    className="project-action-btn"
                    onClick={() => onNavigate(project.targetView)}
                  >
                    {project.actionLabel} →
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <p>
          Diseñado y construido por <span className="footer-accent">Brandon Cruz</span> · React +
          FastAPI Headless CMS
        </p>
        <button
          type="button"
          className="footer-admin-lock"
          onClick={() => onNavigate('admin')}
          title="Acceso privado al editor"
          aria-label="Acceso privado al editor"
        >
          🔒
        </button>
      </footer>
    </main>
  )
}
