import { useEffect, useRef, useState } from "react";
import { LightPathSim } from "./LightPathSim";
import { SimVsFovSim } from "./SimVsFovSim";
import { MicrofluidicSim } from "./MicrofluidicSim";
import { AutofocusSim } from "./AutofocusSim";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Menu, X, Mail, ExternalLink, Download, Send, ScanLine } from "lucide-react";
import axios from "axios";
import Lenis from "lenis";
import "@/App.css";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const images = {
  hero: `${process.env.PUBLIC_URL}/extended-fov.png`,
  optics: "https://images.unsplash.com/photo-1572884267966-02340ebc90ac?q=85&fm=jpg&crop=entropy&cs=srgb",
  wave: "https://images.unsplash.com/photo-1758073519996-6d3c63b4922c?q=85&fm=jpg&crop=entropy&cs=srgb",
  compute: "https://images.unsplash.com/photo-1644088379091-d574269d422f?q=85&fm=jpg&crop=entropy&cs=srgb",
};

const projects = [
  { no: "03", year: "2023", sim: "micro", title: "Holographic cytometry using 3D hydrodynamic focusing", type: "Bringing cells into focus through hydrodynamic control.", image: images.wave, copy: "Developed a microfluidic holographic cytometry approach combining digital holographic microscopy with 3D hydrodynamic focusing for label-free imaging, classification, and counting of cells and particles. The microfluidic device aligns the flowing samples in a single file near the channel bottom, enabling high-magnification imaging in a common focal plane without computationally intensive numerical refocusing. Reconstructed phase values are used to distinguish unstained red blood cells from polystyrene particles, even when they are indistinguishable under brightfield microscopy." },
  { no: "04", year: "2020", sim: "focus", title: "Autofocusing in digital holographic microscopy", type: "Finding focus through amplitude modulation.", image: images.compute, copy: "Developed a hologram-domain autofocusing method for digital holographic microscopy of unstained cells. The method identifies the best-focus plane by quantifying amplitude modulation in low-pass-filtered holograms, without requiring numerical propagation of the object wave during image acquisition." },
];

const publications = [
  ["01", "Perspectives on Emerging Computational Imaging Methods Expanding Capabilities in Biomedical Optics", "Discover Imaging · Manuscript under review · 2026", "IN REVIEW", null],
  ["02", "A data domain information measure for incoherent computational imaging", "Optica Open · Preprint · 2024", "PREPRINT", "https://preprints.opticaopen.org/articles/preprint/A_data_domain_information_measure_for_incoherent_computational_imaging/27023830"],
  ["03", "Single-shot extended FOV imaging using point spread function engineering", "J. Opt. Soc. Am. A · 40, 1066–1075 · 2023", "JOSA A", "https://doi.org/10.1364/josaa.484734"],
  ["04", "Accurate holographic cytometry using three-dimensional hydrodynamic focusing", "J. Micromech. Microeng. · 33, 024003 · 2023", "JMM", "https://doi.org/10.1088/1361-6439/acad0f"],
  ["05", "Computational imaging with an extended field of view", "Journal of Optics · 23, 085703 · 2021", "JOURNAL", "https://doi.org/10.1088/2040-8986/ac0ff6"],
  ["06", "A practical criterion for focusing unstained cell samples using a digital holographic microscope", "Journal of Microscopy · 279, 114–122 · 2020", "JOURNAL", "https://doi.org/10.1111/jmi.12924"],
];


const conferences = [
  ["01", "Quantum Sensing and Metrology School 2025", "Bogolyubov Institute for Theoretical Physics & Kyiv Academic University · Kyiv, Ukraine · March 24–28, 2025", "ONLINE SCHOOL", null],

  ["02", "Point Spread Function Engineering for Extended FOV Imaging", "PMRF Annual Symposium · IIT Indore · 2024", "SYMPOSIUM", null],

  ["03", "Exploring PSF engineering for enhanced FOV in computational imaging systems while overcoming practical constraints", "Unconventional Optical Imaging IV · SPIE Photonics Europe · 1299606 · 2024", "SPIE", null],

  ["04", "Computational imaging with extended FOV", "International Conference on Advanced Biomedical Imaging · IIT Madras · 2023", "BEST ORAL PRESENTATION", null],

  ["05", "A computational imaging system that can see outside the sensor boundary", "Workshop on Recent Advances in Photonics (WRAP) · IIT Bombay · 2022", "WORKSHOP", null],

  ["06", "A Practical Criterion for Focusing on Unstained Cell Samples Using a Digital Holographic Microscope", "International OSA Network of Students (IONS 2020) · IIT Delhi · 2020", "CONFERENCE", null],
];

function Mark() { return <svg className="mark" viewBox="0 0 42 42" aria-label="Ritika Malik research mark"><path d="M21 2v38M2 21h38M7.5 7.5l27 27M34.5 7.5l-27 27"/><circle cx="21" cy="21" r="7"/></svg>; }
function Reveal({ children, delay = 0, className = "" }) { return <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: .75, delay, ease: [.22, 1, .36, 1] }}>{children}</motion.div>; }

export default function App() {
  const [menu, setMenu] = useState(false); const [sent, setSent] = useState(false); const [submitError, setSubmitError] = useState(false); const [form, setForm] = useState({name:"", email:"", message:""});
  const heroRef = useRef(null); const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] }); const orbY = useTransform(scrollYProgress, [0,1], [0,180]);
  useEffect(() => { const lenis = new Lenis({ duration: 1.15, smoothWheel: true }); let frame; const loop=(time)=>{lenis.raf(time);frame=requestAnimationFrame(loop)}; frame=requestAnimationFrame(loop); return()=>{cancelAnimationFrame(frame);lenis.destroy()}; }, []);
  const submit = async (e) => { e.preventDefault(); setSubmitError(false); try { await axios.post(`${API}/inquiries`, form); setSent(true); setForm({name:"",email:"",message:""}); } catch { setSent(false); setSubmitError(true); } };
  const jump = (id) => { document.getElementById(id)?.scrollIntoView({behavior:"smooth"}); setMenu(false); };
  return <div className="site-shell">
    <nav className="nav" data-testid="main-navigation"><a className="brand" href="#top" data-testid="brand-home"><Mark/><span>RITIKA<span className="brand-dot">.</span>MALIK</span></a><div className={`nav-links ${menu?"open":""}`}><button onClick={()=>jump("work")} data-testid="nav-work">Work</button><button onClick={()=>jump("publications")} data-testid="nav-publications">Publications</button><button onClick={()=>jump("about")} data-testid="nav-about">About</button><button className="nav-contact" onClick={()=>jump("contact")} data-testid="nav-contact">Start a conversation <ArrowUpRight size={14}/></button></div><button className="menu-toggle" onClick={()=>setMenu(!menu)} data-testid="mobile-menu-toggle">{menu?<X/>:<Menu/>}</button></nav>
    <main id="top">
      <section className="hero" ref={heroRef}><div className="hero-grid"/><div className="hero-kicker"><span className="live-dot"/>EARLY-CAREER RESEARCHER / IIT DELHI <span className="hero-year">PH.D. 2025</span></div><motion.div className="hero-orb" style={{y:orbY}}><div className="orb-ring r1"/><div className="orb-ring r2"/><div className="orb-core"/></motion.div><div className="hero-copy"><div className="masked-line"><motion.h1 initial={{y:"110%"}} animate={{y:0}} transition={{duration:.9,delay:.25,ease:[.22,1,.36,1]}}>I design custom optical</motion.h1></div><div className="masked-line"><motion.h1 className="hero-indent" initial={{y:"110%"}} animate={{y:0}} transition={{duration:.9,delay:.38,ease:[.22,1,.36,1]}}>imaging systems that push</motion.h1></div><div className="masked-line"><motion.h1 initial={{y:"110%"}} animate={{y:0}} transition={{duration:.9,delay:.51,ease:[.22,1,.36,1]}}>the boundaries of <em>what's possible.</em></motion.h1></div><motion.p className="hero-intro" initial={{opacity:0}} animate={{opacity:1}} transition={{delay:1.05,duration:.7}}>Computational imaging researcher working at the intersection<br/>of optical design, wavefront manipulation, and algorithmic reconstruction.</motion.p></div><div className="hero-meta"><span>SCROLL TO EXPLORE</span><ArrowDownRight size={18}/><span className="hero-coord">28°32&apos;N / 77°10&apos;E</span></div><div className="hero-visual"><img src={images.hero} alt="Extended field of view: native sensor capture, sensor-plane layout, and reconstructed wider scene" data-testid="hero-figure"/><div className="visual-tag">FIG. 01 / EXTENDED FOV <ScanLine size={13}/></div></div></section>
      <div className="marquee" aria-label="Research areas"><div className="marquee-track">POINT-SPREAD FUNCTION ENGINEERING <i>✳</i> DIGITAL HOLOGRAPHY <i>✳</i> EXTENDED FIELD OF VIEW <i>✳</i> COMPUTATIONAL RECONSTRUCTION <i>✳</i> POINT-SPREAD FUNCTION ENGINEERING <i>✳</i> DIGITAL HOLOGRAPHY <i>✳</i></div></div>
      <section className="intro section-pad" id="about" data-testid="about-me-section"><Reveal><div className="section-label"><span>00 / ABOUT ME</span><span className="line"/><span>RITIKA MALIK</span></div><div className="intro-grid about-grid"><div className="about-side"><h2>About<br/><em>me.</em></h2><figure className="portrait" data-testid="about-portrait"><img src="https://customer-assets-7cd3h4nn.emergentagent.net/job_computational-vision--9bvgwaq6/artifacts/7a97f8a6430bab36_Photograph.jpg" alt="Portrait of Ritika Malik"/><figcaption>RITIKA MALIK <span>IIT DELHI</span></figcaption></figure></div><div className="intro-text"><p data-testid="about-intro">I’m <strong>Ritika Malik</strong>, an early-career researcher in computational imaging at IIT Delhi, where I completed my Ph.D. in 2025 as a Prime Minister Research Fellow.</p><p data-testid="about-research-focus">My research focuses on computational imaging, particularly the joint design of optical systems and computational algorithms to enhance imaging capabilities beyond the limitations of conventional systems. Rather than treating optical design and image reconstruction as separate stages, I am interested in their integrated design, where both optical hardware and computational methods work together to encode, acquire, and recover information efficiently in experimental settings.</p><p>This approach involves two closely connected aspects:</p><ul className="about-aspects" data-testid="about-aspects"><li><strong>Optical system design:</strong> Engineering optical hardware through PSF design, wavefront manipulation, and spatial multiplexing to control how object information is captured and encoded.</li><li><strong>Computational algorithm design:</strong> Developing mathematical and computational methods to complement optical encoding, improve measurement efficiency, and recover information from acquired data.</li></ul><p>By integrating these two aspects, I aim to develop imaging systems that make more effective use of available measurements and offer capabilities beyond those of conventional imaging approaches.</p><p data-testid="about-broader-interests">My broader research interests span optical instrumentation, computational imaging, fluorescence imaging, and digital holography, with a focus on inverse problems, mathematical optimization, compressive sensing, deep learning, and computational reconstruction.</p></div></div></Reveal></section>

      <section className="intro thesis section-pad" id="thesis" data-testid="thesis-section"><Reveal><div className="section-label"><span>01 / THE THESIS</span><span className="line"/><span>PH.D. 2025</span></div><div className="intro-grid"><h2>Information<br/><em>beyond limits.</em></h2><div className="intro-text"><p data-testid="thesis-summary">My thesis, <strong>“Computational Camera with an Extended Field of View: Demonstration of a Novel System Concept with Information-Efficient Design,”</strong> investigates the joint design of optical hardware and computational algorithms to enhance the information capacity of imaging systems. Through PSF engineering and computational reconstruction, we demonstrated a twofold increase in field of view in single-shot imaging while retaining native resolution. The work also introduces a data-domain information measure for predicting system performance prior to image reconstruction.</p><button className="text-link" onClick={()=>jump("contact")} data-testid="intro-contact-link">Start a research conversation <ArrowUpRight size={15}/></button></div></div></Reveal></section>
      <section className="signal-section" id="work"><div className="signal-label" data-testid="selected-work-label"><div className="section-label"><span>02 / SELECTED WORK</span><span className="line"/><span>2018—25</span></div></div><div className="signal-copy"><span className="eyebrow" data-testid="camera-eyebrow"><span className="eyebrow-no">01</span>COMPUTATIONAL CAMERA</span><h2 data-testid="camera-heading">Seeing beyond the sensor.<br/><em>Extending the field of view.</em></h2><p data-testid="camera-summary">We designed and experimentally demonstrated a computational imaging system that extends the field of view by 2× through point spread function engineering and computational reconstruction, while retaining native image resolution in single-shot acquisition.</p></div></section>

      <section className="instrument" data-testid="instrument-section"><Reveal><div className="section-label"><span>EXPERIMENTAL SETUP</span><span className="line"/><span>LIVE SIMULATION</span></div><figure className="instrument-fig" data-testid="instrument-schematic"><div className="instrument-scroll"><LightPathSim/></div><figcaption><span>FIG. 02</span> Live simulation of the light path: illumination reaches the SLM at the Fourier plane, is modulated by the phase mask, reflected by the beam splitter and captured by the camera</figcaption></figure></Reveal></section>
      <section className="signal-section concept" data-testid="fov-concept-section"><div className="signal-copy"><span className="eyebrow" data-testid="fov-concept-eyebrow"><span className="eyebrow-no">02</span>2021</span><h2 data-testid="fov-concept-heading">Extended FoV concept:<br/><em>A spatial-domain analogy to SIM</em></h2><p data-testid="fov-concept-summary">Drawing a conceptual analogy with structured illumination microscopy (SIM), this work explores two approaches to increasing imaging information capacity. While SIM uses structured illumination to shift high spatial-frequency information into the system's detection bandwidth, the proposed approach uses point-spread-function (PSF) engineering to encode information from beyond the sensor boundaries into the available measurements, enabling computational reconstruction of an extended field of view.</p></div><figure className="concept-fig" data-testid="fov-concept-figure"><div className="concept-frame"><SimVsFovSim/></div><figcaption><span>FIG. 03</span> Live simulation. SIM: the sample is multiplied by a shifting illumination pattern. Extended FoV: the sample is convolved with the multi-point impulse response (MPIR), folding the scene beyond the sensor into one scrambled measurement</figcaption></figure></section>

      <section className="work section-pad"><Reveal><div className="project-list">{projects.map((p,i)=><Reveal key={p.no} delay={i*.08}><article className="project-card" data-testid={`project-card-${p.no}`}><div className="project-image">{p.sim==="micro"?<MicrofluidicSim/>:p.sim==="focus"?<AutofocusSim/>:<img src={p.image} alt={p.title}/>}<span data-testid={`project-no-${p.no}`}>{p.no}{p.year&&<b>{p.year}</b>}</span></div><div className="project-info"><div><h3>{p.title}</h3><p>{p.copy}</p></div><span className="project-type">{p.type}</span></div></article></Reveal>)}</div></Reveal></section>
      <section className="pubs section-pad" id="publications"><Reveal><div className="section-label"><span>03 / RESEARCH OUTPUT</span><span className="line"/><span>SELECTED PAPERS</span></div><div className="pubs-heading"><h2 data-testid="publications-heading">Publications</h2><p data-testid="publications-intro">Research contributions in computational imaging, optical engineering, digital holographic microscopy, and biomedical optics.</p></div><div className="pub-list">{publications.map((p)=>{const body=<><span className="pub-no">{p[0]}</span><span className="pub-title">{p[1]}<small>{p[2]}</small></span><span className="pub-action">{p[3]}{p[4]&&<> <ArrowUpRight size={15}/></>}</span></>;return p[4]?<a className="pub-row" href={p[4]} target="_blank" rel="noreferrer" key={p[0]} data-testid={`publication-${p[0]}`}>{body}</a>:<div className="pub-row pub-static" key={p[0]} data-testid={`publication-${p[0]}`}>{body}</div>;})}</div><a className="all-papers" href="https://ritikamalikbadhai.wixsite.com/website-2" target="_blank" rel="noreferrer" data-testid="personal-website-link">Visit the old website <ExternalLink size={14}/></a></Reveal></section>
      <section className="pubs section-pad" id="conferences">
  <Reveal>
    <div className="section-label">
      <span>04 / ACADEMIC ENGAGEMENT</span>
      <span className="line"/>
      <span>CONFERENCES & WORKSHOPS</span>
    </div>

    <div className="pubs-heading">
      <h2>Conferences & Workshops</h2>
      <p>
        Research presentations and participation in conferences,
        workshops, and academic symposiums.
      </p>
    </div>

    <div className="pub-list">
      {conferences.map((c) => {
        const body = (
          <>
            <span className="pub-no">{c[0]}</span>
            <span className="pub-title">
              {c[1]}
              <small>{c[2]}</small>
            </span>
            <span className="pub-action">{c[3]}</span>
          </>
        );

        return (
          <div className="pub-row pub-static" key={c[0]}>
            {body}
          </div>
        );
      })}
    </div>
  </Reveal>
</section>
<section className="academic-profile">
  <Reveal>
    <div className="academic-card">

      {/* Top row */}
      <div className="academic-top">
        <span>05 / ACADEMIC PROFILE</span>
        <span className="academic-current">CURRENTLY</span>
      </div>

      {/* Main content */}
      <div className="academic-content">

        <div className="academic-intro">
          <h2>
            Building the next
            <br />
            <em>way of seeing.</em>
          </h2>

          <p>
            Early-Career Researcher
            <br />
            Indian Institute of Technology Delhi
            <br />
            Ph.D. 2025 · Prime Minister Research Fellow
          </p>
        </div>

        <div className="academic-links">

          <span className="academic-links-heading">
            ACADEMIC LINKS
          </span>

          <a
            href="https://customer-assets-7cd3h4nn.emergentagent.net/job_computational-vision--9bvgwaq6/artifacts/151a01bed7c9a224_cv_ritika_malik-3.pdf"
            target="_blank"
            rel="noreferrer"
            data-testid="cv-download-link"
          >
            <Download size={15} />
            View full CV
          </a>

          <a
            href="https://ritikamalikbadhai.wixsite.com/website-2"
            target="_blank"
            rel="noreferrer"
            data-testid="personal-website-link-about"
          >
            Personal website <ExternalLink size={13} />
          </a>

          <a
            href="mailto:ritikamalikbadhai@gmail.com"
            data-testid="secondary-email-link"
          >
            Email Ritika <Mail size={13} />
          </a>

          <div className="academic-awards">
            Best Oral Presentation Award · 2023
            <br />
            PMRF Commendation · 2024
            <br />
            Patent IN202111016702
          </div>

        </div>
      </div>

      {/* Bottom row */}
      <div className="academic-bottom">
        <span className="academic-signature">
          <i />
          OPTICS · COMPUTATION · IMAGING
        </span>

        <a href="#contact" aria-label="Go to contact section">
          ↓
        </a>
      </div>

    </div>
  </Reveal>
</section>
  <section className="contact section-pad" id="contact"><Reveal><div className="section-label"><span>05 / OPEN CHANNEL</span><span className="line"/><span>COLLABORATE</span></div><div className="contact-grid"><div><h2>Let's have a<br/><em>conversation.</em></h2><p data-testid="contact-intro"> Ritika is open to conversations about research, collaborations, and opportunities in computational imaging, optical design, biomedical optics, quantum imaging, and related fields.</p><a className="email-link" href="mailto:ritikamalikbadhai@gmail.com" data-testid="email-link"><Mail size={17}/> ritikamalikbadhai@gmail.com</a><a className="email-link" href="mailto:Ritika.Malik@physics.iitd.ac.in" data-testid="institutional-email-link"><Mail size={17}/> Ritika.Malik@physics.iitd.ac.in</a></div><form onSubmit={submit} data-testid="contact-form"><label>Your name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ada Lovelace" data-testid="contact-name-input"/></label><label>Your email<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@lab.edu" data-testid="contact-email-input"/></label><label>Your Message<textarea required minLength="10" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder="Tell me what you have in mind..." data-testid="contact-message-input"/></label>{submitError&&<div className="form-error" role="alert" data-testid="contact-error-message">The signal didn’t reach the lab. Please try again or email directly.</div>}<button className="submit-btn" type="submit" data-testid="contact-submit-button">{sent?"Message received — thank you":"Send the signal"} <Send size={15}/></button></form></div></Reveal></section>
    </main><footer><a className="brand" href="#top" data-testid="footer-brand"><Mark/><span>RITIKA<span className="brand-dot">.</span>IMAGING</span></a><span>© 2025 Ritika Malik. Computational imaging, IIT Delhi.</span><a href="#top" data-testid="back-to-top">Back to top ↑</a></footer>
  </div>;
}