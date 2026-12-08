'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import LogoutButton from '@/components/LogoutButton';
import {
  AudioLines, Bell, ChevronRight, CircleHelp, LayoutDashboard, Disc3,
  ChartNoAxesCombined, Headphones, ShieldCheck, UserRound, Wallet,
  Youtube, Plus, Menu, X, Settings, Users, ClipboardCheck, Truck,
} from 'lucide-react';

type NavItem = { href: string; label: string; icon: React.ElementType };

const artistNav: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/catalog', label: 'Music catalog', icon: Disc3 },
  { href: '/release/single', label: 'New release', icon: Plus },
  { href: '/royalties', label: 'Royalties', icon: ChartNoAxesCombined },
  { href: '/plans', label: 'Plans & billing', icon: Wallet },
  { href: '/oac', label: 'YouTube OAC', icon: Youtube },
  { href: '/payout', label: 'Payouts', icon: Wallet },
  { href: '/support', label: 'Support centre', icon: Headphones },
  { href: '/takedown', label: 'Takedown', icon: ShieldCheck },
  { href: '/profile', label: 'Artist profile', icon: UserRound },
];

const adminNav: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin#releases', label: 'Release review', icon: ClipboardCheck },
  { href: '/admin#delivery', label: 'DSP delivery', icon: Truck },
  { href: '/admin#artists', label: 'Artists', icon: Users },
  { href: '/admin#payments', label: 'Payments', icon: Wallet },
  { href: '/admin#royalties', label: 'Royalties', icon: ChartNoAxesCombined },
  { href: '/admin#oac', label: 'OAC requests', icon: Youtube },
  { href: '/admin#support', label: 'Support', icon: Headphones },
  { href: '/admin#takedowns', label: 'Takedowns', icon: ShieldCheck },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = pathname.startsWith('/admin');
  const nav = isAdmin ? adminNav : artistNav;

  return (
    <div className="cim-workspace min-h-screen">
      <header className="cim-topbar">
        <div className="cim-topbar-inner">
          <button className="cim-mobile-toggle" onClick={() => setMobileOpen(v => !v)} aria-label="Toggle navigation">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link href={isAdmin ? '/admin' : '/dashboard'} className="cim-brand">
            <span className="cim-brand-mark"><AudioLines size={23} strokeWidth={2.5} /></span>
            <span className="cim-brand-copy"><b>CIM MUSIC</b><small>DIGITAL DISTRIBUTION</small></span>
          </Link>
          <div className="cim-topbar-right">
            <span className="cim-workspace-label">{isAdmin ? 'LABEL ADMIN' : 'ARTIST WORKSPACE'}</span>
            <Link href="/support" className="cim-help-link"><CircleHelp size={16} /> Help centre</Link>
            <button className="cim-icon-button" aria-label="Notifications"><Bell size={18}/><i /></button>
            <div className="cim-user-avatar">{isAdmin ? 'AD' : 'AR'}</div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="cim-layout">
        <aside className={`cim-sidebar ${mobileOpen ? 'is-open' : ''}`}>
          <div className="cim-sidebar-inner">
            <div className="cim-side-section-label">{isAdmin ? 'LABEL MANAGEMENT' : 'YOUR WORKSPACE'}</div>
            <nav className="cim-side-nav">
              {nav.map(item => {
                const Icon = item.icon;
                const active = item.href === '/admin' ? pathname === '/admin' : (item.href.includes('#') ? false : (pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))));
                return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`cim-side-link ${active ? 'active' : ''}`}>
                  <Icon size={18} strokeWidth={active ? 2.3 : 1.9}/><span>{item.label}</span>{active && <ChevronRight className="cim-side-chevron" size={15}/>}
                </Link>;
              })}
            </nav>
            {!isAdmin && <div className="cim-sidebar-promo">
              <div className="cim-promo-icon"><AudioLines size={18}/></div>
              <b>Ready for your next release?</b>
              <p>Send your music to stores around the world.</p>
              <Link href="/release/single"><Plus size={15}/> Create release</Link>
            </div>}
            <div className="cim-sidebar-bottom">
              <Link href="/profile"><Settings size={16}/> Account settings</Link>
              <div className="cim-support-note"><span className="cim-online-dot"/> CIM Music support <small>Here when you need us</small></div>
            </div>
          </div>
        </aside>

        <main className="cim-main">
          <div className="cim-main-inner">{children}</div>
          <footer className="cim-main-footer"><span>© {new Date().getFullYear()} CIM Music Group</span><span>Your Song. Our Distribution.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/legal-agreements">Legal</Link></div></footer>
        </main>
      </div>
      {mobileOpen && <button className="cim-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    </div>
  );
}
