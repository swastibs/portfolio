const projects = [
  { name: "Nivaas", type: "PROPERTY MARKETPLACE", image: "/images/portfolio/Nivaas.png", href: "https://nivaas-lac.vercel.app/listings", note: "A home discovery experience with listing search." },
  { name: "CineScope", type: "MOVIE DISCOVERY", image: "/images/portfolio/CineScope.png", href: "https://cine-scop.netlify.app/", note: "Explore films through a focused, cinematic interface." },
  { name: "Tulasi Wear", type: "COMMERCE", image: "/images/portfolio/TulasiWear.png", href: "https://tulasi-wear.netlify.app/", note: "A modern storefront for a clothing brand." },
];

const skills = ["React", "JavaScript", "Node.js", "Express", "MongoDB", "HTML & CSS", "Python", "AI / ML"];

export function WelcomeScreen({ onPortfolio, onGame }) {
  return (
    <section className="welcome-screen" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <p className="welcome-kicker"><i /> SWASTISUNDER BADATYA <span>·</span> DIGITAL PORTFOLIO</p>
        <h1 id="welcome-title">A little world<br />of <em>things I build.</em></h1>
        <p className="welcome-description">Pick your pace. Get the straight story, or take the long way through the city.</p>
      </div>
      <div className="experience-choices">
        <button className="experience-choice normal-choice" onClick={onPortfolio}>
          <span className="choice-index">01 / THE QUICK TOUR</span>
          <span className="choice-title">Explore my<br />normal portfolio</span>
          <span className="choice-bottom"><span>INTRO · WORK · CONTACT</span><i>↗</i></span>
        </button>
        <button className="experience-choice game-choice" onClick={onGame}>
          <span className="choice-index">02 / THE LONG WAY ROUND</span>
          <span className="choice-title">I’m a gamer.<br />Enter the open world.</span>
          <span className="choice-bottom"><span>EXPLORE · DRIVE · DISCOVER</span><i>↗</i></span>
        </button>
      </div>
      <div className="welcome-foot"><span>BUILT WITH CURIOSITY IN SURAT, INDIA</span><span>SCROLL LESS, EXPLORE MORE <b>↓</b></span></div>
    </section>
  );
}

export function LoadingScreen() {
  return <section className="transition-screen" aria-live="polite"><div className="loading-mark">SW<span>.</span></div><p>SETTING THE SCENE</p><div className="loading-track"><i /></div><small>WAKING UP THE CITY…</small></section>;
}

export function GameIntro({ onStart, onBack }) {
  return <section className="game-intro-screen"><div className="intro-card"><p className="welcome-kicker"><i /> WELCOME TO SW · 01</p><h2>City’s waking up.<br /><em>Make it yours.</em></h2><p>Four neighborhoods, a few things tucked off the road, and nowhere you need to be in a hurry.</p><div className="intro-instructions"><span><b>W A S D</b> WALK</span><span><b>SHIFT</b> SPRINT</span><span><b>SPACE</b> JUMP</span><span><b>F</b> DRIVE</span><span><b>MOUSE</b> LOOK AROUND</span></div><button className="primary-game-button" onClick={onStart}>START EXPLORING <span>↗</span></button><button className="back-to-welcome" onClick={onBack}>BACK TO EXPERIENCE SELECT</button></div></section>;
}

export function PauseMenu({ onResume, onHome, clockRunning, onClockToggle, weather, onWeatherToggle, cameraSensitivity, onSensitivityChange }) {
  return <section className="pause-screen" aria-labelledby="pause-title"><div className="pause-card"><p className="welcome-kicker">SW · 01 <span> / </span> PAUSED</p><h2 id="pause-title">Take a breather.</h2><button className="primary-game-button" onClick={onResume}>BACK TO THE CITY <span>↗</span></button><div className="pause-settings"><button onClick={onClockToggle}><span>CITY CLOCK</span><b>{clockRunning ? "RUNNING" : "PAUSED"}</b></button><button onClick={onWeatherToggle}><span>WEATHER</span><b>{weather.toUpperCase()} ↻</b></button></div><label className="sensitivity-control"><span>CAMERA SENSITIVITY <b>{cameraSensitivity.toFixed(1)}×</b></span><input type="range" min="0.5" max="2" step="0.1" value={cameraSensitivity} onChange={(event) => onSensitivityChange(Number(event.target.value))} /></label><button className="back-to-welcome" onClick={onHome}>LEAVE CITY</button></div></section>;
}

export function NormalPortfolio({ onBack }) {
  return (
    <section className="portfolio-mode" aria-label="Traditional portfolio">
      <header className="portfolio-header"><a className="portfolio-monogram" href="#portfolio-home" aria-label="Back to top">SB</a><nav aria-label="Portfolio sections"><a href="#portfolio-about">About</a><a href="#portfolio-work">Work</a><a href="#portfolio-skills">Skills</a><a href="#portfolio-path">Experience</a><a href="#portfolio-contact">Contact</a></nav><button onClick={onBack} aria-label="Return to experience selector">↗ <span>OPEN THE CITY</span></button></header>
      <main>
        <section className="portfolio-hero" id="portfolio-home"><div><p className="portfolio-eyebrow"><i /> FULL-STACK DEVELOPER <span>·</span> SURAT, INDIA</p><h1>Thoughtful software.<br /><em>Made with curiosity.</em></h1><p>I’m Swastisunder Badatya. I build responsive web experiences from the interface down to the data layer, and I’m currently exploring Python and AI/ML.</p><div className="portfolio-hero-actions"><a href="mailto:swasti2g@gmail.com">LET’S TALK ↗</a><a href="images/Swastisunder Badatya - Resume.pdf" target="_blank" rel="noreferrer">VIEW RESUME ↗</a></div></div><div className="portfolio-hero-aside"><span>BASED IN</span><strong>Surat, India</strong><span>FOCUS</span><strong>React · Node · MongoDB</strong><span>OPEN TO</span><strong>Good problems & good people</strong></div></section>
        <section className="portfolio-section about-section" id="portfolio-about"><div className="section-label"><span>01</span> A LITTLE ABOUT ME</div><div className="about-columns"><h2>Curiosity is<br />part of the craft.</h2><div><p>I enjoy making the complicated feel simple. From shaping a clear interface to connecting APIs and data, I like owning the full path from idea to working product.</p><p>My foundation is in computer science, with a hands-on practice built through personal projects and a habit of learning by building.</p></div></div></section>
        <section className="portfolio-section work-section" id="portfolio-work"><div className="section-label"><span>02</span> SELECTED WORK</div><div className="work-heading"><h2>Made real,<br />one build at a time.</h2><p>Three projects, each with a different problem to solve.</p></div><div className="portfolio-projects">{projects.map((project, index) => <a className="portfolio-project" href={project.href} target="_blank" rel="noreferrer" key={project.name}><div className="portfolio-project-image"><img src={project.image} alt={`${project.name} website screenshot`} /><span>0{index + 1}</span><b>↗</b></div><div className="project-caption"><span>{project.type}</span><h3>{project.name}</h3><p>{project.note}</p></div></a>)}</div></section>
        <section className="portfolio-section skills-section" id="portfolio-skills"><div className="section-label"><span>03</span> THE TOOLKIT</div><div className="skills-columns"><h2>Useful tools.<br />Always evolving.</h2><div className="portfolio-skill-list">{skills.map((skill, index) => <div key={skill}><span>0{index + 1}</span><b>{skill}</b><i>↗</i></div>)}</div></div></section>
        <section className="portfolio-section path-section" id="portfolio-path"><div className="section-label"><span>04</span> THE PATH SO FAR</div><div className="path-grid"><article><span>2021 — 2025</span><h3>B.Sc. Computer Science</h3><p>Veer Narmad South Gujarat University, Surat</p><b>SGPA 8.55 · First Class</b></article><article><span>2019 — 2021</span><h3>Science, Group A</h3><p>Gujarat Secondary & Higher Secondary Education Board</p><b>Physics · Chemistry · Mathematics</b></article><article><span>NOW</span><h3>Independent projects</h3><p>Building full-stack products, testing ideas, and learning through delivery.</p><b>React · Node.js · MongoDB</b></article></div></section>
        <section className="portfolio-section achievement-section"><div className="section-label"><span>05</span> SMALL WINS</div><div className="achievement-strip"><strong>03<span>rd</span></strong><div><b>University rank</b><p>Computer Science · First Class</p></div><strong>8.55</strong><div><b>SGPA</b><p>B.Sc. Computer Science</p></div><a href="images/Swastisunder Badatya - Resume.pdf" target="_blank" rel="noreferrer">FULL STORY IN MY RESUME ↗</a></div></section>
        <footer className="portfolio-contact" id="portfolio-contact"><div className="section-label"><span>06</span> YOUR TURN</div><h2>Have something<br /><em>good in mind?</em></h2><a className="contact-email" href="mailto:swasti2g@gmail.com">swasti2g@gmail.com ↗</a><div className="contact-socials"><a href="https://www.linkedin.com/in/swastisunder/" target="_blank" rel="noreferrer">LINKEDIN ↗</a><a href="https://github.com/swastisunder" target="_blank" rel="noreferrer">GITHUB ↗</a><a href="https://x.com/swastisundr" target="_blank" rel="noreferrer">X ↗</a><a href="https://www.instagram.com/swasti.305/" target="_blank" rel="noreferrer">INSTAGRAM ↗</a></div><span className="copyright">© SWASTISUNDER BADATYA · BUILT WITH CURIOSITY</span></footer>
      </main>
    </section>
  );
}
