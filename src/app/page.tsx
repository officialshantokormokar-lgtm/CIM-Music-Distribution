import Link from 'next/link';
import { ArrowUpRight, AudioLines, BadgeCheck, BarChart3, Globe2, Headphones, Layers3, Music2, RadioTower, ShieldCheck, Sparkles, Wallet, Youtube } from 'lucide-react';

const platforms = [
  { name: 'Spotify', mark: 'S', tone: 'bg-[#1ed760] text-[#071b0e]' },
  { name: 'Apple Music', mark: '♪', tone: 'bg-gradient-to-br from-[#fa4b78] to-[#8e42d9] text-white' },
  { name: 'YouTube Music', mark: '▶', tone: 'bg-[#ff0033] text-white' },
  { name: 'Amazon Music', mark: 'a', tone: 'bg-[#25a9e8] text-white' },
  { name: 'Deezer', mark: '≋', tone: 'bg-[#6c4cff] text-white' },
  { name: 'TIDAL', mark: '◆', tone: 'bg-slate-950 text-white' },
  { name: 'TikTok', mark: '♪', tone: 'bg-slate-950 text-white' },
  { name: 'JioSaavn', mark: 'J', tone: 'bg-[#2bc48a] text-white' },
  { name: 'SoundCloud', mark: '☁', tone: 'bg-[#ff6a22] text-white' },
  { name: 'Meta', mark: '∞', tone: 'bg-[#1877f2] text-white' },
  { name: 'Hungama', mark: 'H', tone: 'bg-[#ffb52e] text-slate-950' },
  { name: 'Pandora', mark: 'P', tone: 'bg-[#1769ff] text-white' },
];
const services = [
  { icon: Music2, title: 'Music distribution', text: 'Submit singles, EPs and albums with organized metadata, artwork and audio assets.' },
  { icon: BarChart3, title: 'Release intelligence', text: 'Follow every review, delivery milestone, store link and release update in one place.' },
  { icon: Wallet, title: 'Royalties & payouts', text: 'Review royalty statements, earnings history and payout requests transparently.' },
  { icon: Youtube, title: 'YouTube services', text: 'Request Official Artist Channel support and manage Content ID service requests.' },
  { icon: ShieldCheck, title: 'Artist-first support', text: 'Get clear feedback, fix release issues and track support or takedown requests.' },
  { icon: Globe2, title: 'Global reach', text: 'Manage delivery to major digital platforms through our distribution operations.' },
];

export default function Home() {
  return <main className="site-home overflow-hidden">
    <header className="site-header mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
      <Link href="/" className="brand-lockup"><span className="brand-symbol"><AudioLines size={23}/></span><span><b>CIM MUSIC</b><small>DIGITAL DISTRIBUTION</small></span></Link>
      <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex"><a href="#platforms">Platforms</a><a href="#services">Services</a><a href="#how-it-works">How it works</a><Link href="/plans">Pricing</Link></nav>
      <div className="flex items-center gap-2"><Link href="/login" className="header-login">Sign in</Link><Link href="/signup" className="header-cta">Get started <ArrowUpRight size={16}/></Link></div>
    </header>

    <section className="hero-wrap mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:pb-28 lg:pt-20">
      <div className="relative z-10"><div className="eyebrow"><span className="eyebrow-dot"/> INDEPENDENT MUSIC. WORLDWIDE REACH.</div>
        <h1 className="hero-title">Your music deserves<br/><span>the world.</span></h1>
        <p className="hero-copy">One powerful home for independent artists to release music, manage their catalog, follow distribution progress and grow their career.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/signup" className="primary-cta">Start your journey <ArrowUpRight size={18}/></Link><Link href="/plans" className="secondary-cta">Explore plans</Link></div>
        <div className="hero-proof mt-9"><div className="proof-avatars"><span>C</span><span>I</span><span>M</span></div><p><b>Built for independent artists</b><small>Tools, transparency and support in one place.</small></p><BadgeCheck className="ml-auto text-violet-600" size={22}/></div>
      </div>
      <div className="hero-visual"><div className="visual-orb orb-one"/><div className="visual-orb orb-two"/><div className="dashboard-preview">
        <div className="preview-top"><div className="preview-brand"><span className="brand-symbol small"><AudioLines size={16}/></span><b>Artist Studio</b></div><span className="preview-avatar">A</span></div>
        <div className="preview-greeting"><small>YOUR CREATIVE WORKSPACE</small><h3>Welcome back, Artist</h3><p>Your music journey at a glance.</p></div>
        <div className="preview-stats"><div><small>Total releases</small><b>08</b><span className="stat-positive">↗ Your catalog</span></div><div><small>Active deliveries</small><b>03</b><span className="stat-neutral">Across DSPs</span></div></div>
        <div className="preview-release-head"><b>Recent releases</b><span>View catalog ↗</span></div>
        <div className="preview-release"><div className="cover-art cover-a"><AudioLines size={22}/></div><div><b>Midnight Memories</b><small>Single · Release review</small></div><span className="status-pill">In review</span></div>
        <div className="preview-release"><div className="cover-art cover-b"><Music2 size={22}/></div><div><b>New Horizons</b><small>EP · Delivery update</small></div><span className="status-live">Live</span></div>
        <div className="preview-bottom"><span><span className="live-dot"/> YOUR ARTIST WORKSPACE</span><span>SECURE · ORGANIZED · BUILT FOR YOU</span></div>
      </div><div className="floating-chip chip-top"><span className="chip-icon"><RadioTower size={17}/></span><span><b>DSP delivery tracking</b><small>Every store. One dashboard.</small></span></div><div className="floating-chip chip-bottom"><span className="chip-icon green"><Wallet size={17}/></span><span><b>Royalty overview</b><small>Statements made simple.</small></span></div></div>
    </section>

    <section id="platforms" className="platform-section"><div className="mx-auto max-w-7xl px-5 py-14 lg:px-8"><div className="section-kicker">A WORLD OF LISTENERS</div><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><h2 className="section-title max-w-xl">Your sound belongs<br/>on every stage.</h2><p className="section-description max-w-md">Prepare your releases for leading music and social platforms. Our team manages the delivery workflow and keeps you informed.</p></div><div className="platform-grid mt-9">{platforms.map(p=><div key={p.name} className="platform-tile"><span className={`platform-mark ${p.tone}`}>{p.mark}</span><b>{p.name}</b></div>)}</div><p className="mt-5 text-xs text-slate-400">Platform delivery is handled through manual distributor operations and is subject to review, eligibility and store acceptance. Logos and names are shown for identification only.</p></div></section>

    <section id="services" className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="section-kicker">THE CIM ECOSYSTEM</div><h2 className="section-title">Everything your music career<br/>needs to move forward.</h2><p className="section-description mt-4 max-w-2xl">From the first upload to release-day updates and royalty statements, manage the important details without losing focus on the music.</p><div className="service-grid mt-10">{services.map(s=><article className="service-card" key={s.title}><span className="service-icon"><s.icon size={22}/></span><h3>{s.title}</h3><p>{s.text}</p><span className="service-arrow">↗</span></article>)}</div></section>

    <section id="how-it-works" className="workflow-section"><div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="section-kicker">A CLEARER RELEASE JOURNEY</div><h2 className="section-title">From your studio<br/>to the streaming world.</h2><div className="workflow-grid mt-10"><div><span>01</span><h3>Submit your music</h3><p>Upload audio, artwork and accurate release details from your artist account.</p></div><div><span>02</span><h3>Review & approval</h3><p>Our team checks your submission and shares any corrections needed.</p></div><div><span>03</span><h3>Delivery management</h3><p>Our team sends approved releases through external distributor channels and updates store-wise progress.</p></div><div><span>04</span><h3>Track your release</h3><p>Follow live status, store links, royalty statements and support from your dashboard.</p></div></div></div></section>

    <section className="closing-cta mx-auto my-20 max-w-7xl px-5 lg:px-8"><div className="closing-inner"><div className="closing-glow"/><div className="relative z-10"><div className="section-kicker text-violet-200">YOUR NEXT CHAPTER STARTS HERE</div><h2>Make room for<br/>what’s next.</h2><p>Create your artist account and bring your next release into the world.</p><Link href="/signup" className="closing-button">Create artist account <ArrowUpRight size={18}/></Link></div><Sparkles className="closing-spark" size={120}/></div></section>

    <footer className="site-footer"><div className="mx-auto max-w-7xl px-5 py-12 lg:px-8"><div className="flex flex-col justify-between gap-8 md:flex-row"><div><Link href="/" className="brand-lockup"><span className="brand-symbol"><AudioLines size={23}/></span><span><b>CIM MUSIC</b><small>DIGITAL DISTRIBUTION</small></span></Link><p className="mt-4 max-w-sm text-sm leading-6 text-slate-500">Independent music deserves a world of opportunity. We bring release management, artist services and distribution operations together.</p></div><div className="footer-links"><div><b>Explore</b><Link href="/plans">Plans & pricing</Link><a href="#platforms">Platforms</a><a href="#services">Services</a></div><div><b>Artist services</b><Link href="/login">Artist login</Link><Link href="/signup">Create account</Link><Link href="/support">Support centre</Link></div><div><b>Company</b><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of service</Link><Link href="/legal-agreements">Legal agreements</Link></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} CIM Music Digital Distribution. All rights reserved.</span><span>Made for independent music.</span></div></div></footer>
  </main>;
}
