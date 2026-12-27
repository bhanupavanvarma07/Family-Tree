import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Shield,
  KeyRound,
  Trees,
  Sun,
  Crown,
  Heart,
  Layers,
  Users,
  Compass,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ScrollExpandMedia from '../components/ui/scroll-expansion-hero.jsx';
import JumpingLettersHero from '../components/landing/JumpingLettersHero.jsx';
import OriginStorySection from '../components/landing/OriginStorySection.jsx';
import FeatureCardsScroll from '../components/landing/FeatureCardsScroll.jsx';
import ProductDemoShowcase from '../components/landing/ProductDemoShowcase.jsx';
import WhatsAppSharePreview from '../components/landing/WhatsAppSharePreview.jsx';
import TrustAndStories from '../components/landing/TrustAndStories.jsx';
import JoinFamilyModal from '../components/tree/JoinFamilyModal.jsx';
import AnimatedThemeToggler from '../components/ui/animated-theme-toggler.jsx';
import DoodleCrewFooter from '../components/ui/doodle-crew-footer.tsx';
import { WebShotButton } from '../components/ui/web-shot-button';
import { usePageSeo } from '../utils/usePageSeo.js';

export default function LandingPage() {
  usePageSeo({
    title: 'F@milyTree — Create, Explore & Preserve Your Family History',
    description:
      'Create and explore your family history with F@milyTree. Build interactive family trees, connect generations, discover English and Telugu relationships, and preserve your family story.',
    robots: 'index, follow',
  });
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [introCompleted, setIntroCompleted] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [initialJoinCode, setInitialJoinCode] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | 'security' | null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode) {
      setInitialJoinCode(joinCode.toUpperCase());
      setIsJoinOpen(true);
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleReplayIntro = () => {
    setIntroCompleted(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJoinFamily = async (code) => {
    navigate(`/tree?join=${code}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07090e] text-slate-900 dark:text-slate-100 font-['Plus_Jakarta_Sans',sans-serif] selection:bg-amber-500 selection:text-slate-950 relative overflow-x-clip transition-colors duration-300">
      {/* Google Flow Style Ultra-Transparent Crystal Glass Navbar */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 w-full transition-all duration-300 ${
          scrolled
            ? 'glassic-floating-bar !border-x-0 !border-t-0 py-3'
            : 'bg-transparent backdrop-blur-sm border-b border-transparent hover:border-slate-200/40 dark:hover:border-white/[0.04] py-3.5 sm:py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Clean Brand Logo matching Image 2 */}
          <Link to="/" className="flex items-center gap-2.5 group cursor-pointer select-none shrink-0">
            <span className="text-2xl select-none group-hover:scale-105 transition-transform">🌳</span>
            <span className="font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight">
              F@milyTree
            </span>
          </Link>

          {/* Center: Clean & Simple Nav Links in One Line */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-slate-700 dark:text-slate-200/90 whitespace-nowrap">
            <a href="#features" className="hover:text-slate-950 dark:hover:text-white transition-colors duration-150">
              Features
            </a>
            <a href="#share" className="hover:text-slate-950 dark:hover:text-white transition-colors duration-150">
              Share
            </a>
            <a href="#stories" className="hover:text-slate-950 dark:hover:text-white transition-colors duration-150">
              Stories
            </a>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Animated Light/Dark Theme Toggler */}
            <AnimatedThemeToggler />

            {/* Join with ID Button */}
            <button
              onClick={() => setIsJoinOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white bg-amber-500/10 dark:bg-white/[0.05] hover:bg-amber-500/20 dark:hover:bg-white/[0.1] border border-amber-500/30 dark:border-amber-500/40 hover:border-amber-400 backdrop-blur-md transition-all cursor-pointer shadow-sm shadow-amber-500/10 whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Join with ID</span>
            </button>

            {/* Main Action Buttons */}
            {isAuthenticated ? (
              <Link
                to="/tree"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-500 text-slate-950 shadow-md shadow-amber-500/25 transition-all hover:scale-105 whitespace-nowrap"
              >
                <span>Open Canvas</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-950" />
              </Link>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/login"
                  className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-500 text-slate-950 shadow-md shadow-amber-500/25 transition-all hover:scale-105 whitespace-nowrap"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 transition-colors ml-1"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white/95 dark:bg-black/60 backdrop-blur-2xl border-b border-slate-200 dark:border-white/[0.08] px-5 py-4 space-y-3 transition-all animate-in slide-in-from-top-2 duration-200 text-slate-900 dark:text-slate-100">
            <nav className="flex flex-col gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              <a
                href="#hero"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Overview
              </a>
              <a
                href="#origin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Our Origin
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Features
              </a>
              <a
                href="#share"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                WhatsApp Sharing
              </a>
              <a
                href="#stories"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Stories
              </a>
            </nav>

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Switch Theme</span>
                <AnimatedThemeToggler />
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsJoinOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Join with Family ID</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Scroll Expansion Hero by Arunachalam (21st.dev) */}
      <ScrollExpandMedia
        mediaType="video"
        mediaSrc="/assets/surya-intro.mp4"
        posterSrc="/assets/surya-chariot.jpg"
        bgImageSrc="/assets/surya-chariot.jpg"
        title="FAMILY TREE"
        date="Interactive Genealogy Platform • Connect Every Generation"
        scrollToExpand="Scroll down to expand your family tree ▾"
        onExpandedChange={(expanded) => {
          setIntroCompleted(expanded);
        }}
      >
        {/* Ambient Cosmic Lights */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-amber-500/20 via-yellow-600/10 to-transparent blur-[140px] pointer-events-none" />
        <div className="absolute top-[1200px] right-[-100px] w-[500px] h-[500px] bg-amber-600/10 blur-[130px] pointer-events-none" />
        <div className="absolute top-[2400px] left-[-100px] w-[600px] h-[600px] bg-yellow-500/10 blur-[140px] pointer-events-none" />

        {/* 1. Hero Section: Jumping & Skating Letters Assembly (Triggers after video completes) */}
        <div id="hero" className="scroll-mt-24">
          <JumpingLettersHero
            startAnimation={introCompleted}
            onOpenJoinModal={() => setIsJoinOpen(true)}
            onReplayIntro={handleReplayIntro}
          />
        </div>

        {/* 2. Origin Story Section: React Bits 3D Paper Crumple Parchment Lore */}
        <div id="origin" className="scroll-mt-24">
          <OriginStorySection />
        </div>

        {/* 3. Interactive Side-Scrolling Feature Cards (Left to Right) */}
        <div id="features" className="scroll-mt-24">
          <FeatureCardsScroll />
        </div>

        {/* 4. Clear Product Walkthrough, Real Screenshots & Demo Video */}
        <ProductDemoShowcase />

        {/* 5. WhatsApp 1-Click Relative Sharing & Family Privacy Shield */}
        <div id="share" className="scroll-mt-24">
          <WhatsAppSharePreview />
        </div>

        {/* 7. Key Milestones & Heartfelt Reunion Stories */}
        <div id="stories" className="scroll-mt-24">
          <TrustAndStories />
        </div>

        {/* Frequently Asked Questions (SEO + Clarity) */}
        <section id="faq" className="py-20 sm:py-24 px-4 bg-white dark:bg-[#07090e] border-t border-slate-200/80 dark:border-white/10">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10 sm:mb-12">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
                Common{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
                  Questions
                </span>
              </h2>
            </div>

            <div className="space-y-3">
              {[
                {
                  q: 'Is F@milyTree free to build and share?',
                  a: 'Yes. You can build unlimited generations, invite relatives via Family ID or link, chat in real time, and export high-resolution PNG, SVG, and PDF posters for free.',
                },
                {
                  q: "How are living family members' personal details protected?",
                  a: 'Relatives who join with View-Only access cannot see living members’ birth years, locations, occupations, bios, or heritage fields—this privacy filtering is enforced directly on the backend API.',
                },
                {
                  q: 'How do relatives join my tree from WhatsApp?',
                  a: 'Share your unique Family ID (such as BHANU-8210) or a 1-tap join link. After signing in or creating a free account, they automatically connect to your family tree.',
                },
                {
                  q: 'Does it support Telugu relationship names (Varasa)?',
                  a: 'Yes. The built-in Relationship Finder resolves multi-generation connections in both English and Telugu Varasa terms including Mama, Atta, Peddananna, Pinni, Babai, Bava, and Maradalu.',
                },
              ].map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left font-bold text-sm text-slate-900 dark:text-white cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-amber-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

      {/* 7. Final Celestial Call to Action */}
      <section className="relative py-20 sm:py-28 px-4 bg-gradient-to-b from-amber-50/70 via-yellow-50/50 to-amber-100/60 dark:from-[#07090e] dark:via-[#101628] dark:to-[#07090e] text-center overflow-hidden border-t border-amber-500/15 transition-colors duration-500">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-amber-500/15 dark:bg-amber-500/20 blur-[130px] pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 flex items-center justify-center mx-auto mb-6 text-2xl shadow-[0_0_30px_rgba(245,158,11,0.2)] dark:shadow-[0_0_40px_rgba(245,158,11,0.4)]">
            ☀️
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
            Honor the Past. Empower the Present.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              Inspire the Future.
            </span>
          </h2>

          <p className="mt-5 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            Your ancestors carried the sacred flame across centuries. Take 2 minutes to record their names, memories, and wisdom before time fades the stories.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <WebShotButton
              onClick={() => navigate('/tree')}
              color="#d97706"
              size="lg"
              reach={160}
              threads={6}
              className="shadow-[0_0_40px_rgba(245,158,11,0.4)]"
            >
              <Trees className="w-4 h-4 text-white" />
              <span className="font-bold text-white">Begin Your Dynasty Tree — 100% Free</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </WebShotButton>

            <button
              onClick={() => setIsJoinOpen(true)}
              className="px-6 py-4 rounded-2xl bg-white hover:bg-slate-50 dark:bg-slate-900/90 dark:hover:bg-slate-800 text-amber-800 dark:text-amber-300 font-semibold text-sm border border-amber-500/30 backdrop-blur-md shadow-md dark:shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Enter with Family ID</span>
            </button>
          </div>
        </div>
      </section>

      {/* 8. Hand-Drawn Doodle Crew Footer (21st.dev @kedhareswer) */}
      <DoodleCrewFooter
        wordmark="FAMILY"
        brand="F@milyTree"
        blurb="Preserving generational connections, ancestral stories, and lineage bonds across decades and continents."
        tagline="Every family has a story. Build, cherish, and celebrate yours together."
        columns={[
          {
            title: "Explore",
            links: [
              { label: "Interactive Canvas", href: "/demo" },
              { label: "Feature Showcase", href: "#features" },
              { label: "Origin Story", href: "#origin" },
              { label: "WhatsApp Sharing", href: "#share" },
            ],
          },
          {
            title: "Lineage",
            links: [
              { label: "Attached Couple Cards", href: "/demo" },
              { label: "English & Telugu Varasa", href: "/demo" },
              { label: "Birthdays & Milestones", href: "/demo" },
              { label: "Generation Statistics", href: "/demo" },
            ],
          },
          {
            title: "Collaboration",
            links: [
              { label: "Family ID & Invite Links", href: "#share" },
              { label: "WhatsApp Sharing", href: "#share" },
              { label: "Owner / Editor / Viewer", href: "/demo" },
              { label: "Activity & Safe Archive", href: "/demo" },
            ],
          },
          {
            title: "Export & Sync",
            links: [
              { label: "High-Res PNG / SVG", href: "/demo" },
              { label: "Cloud Layout Sync", href: "/signup" },
              { label: "Mobile-First Controls", href: "/demo" },
              { label: "Privacy Protection", href: "/demo" },
            ],
          },
        ]}
        actions={[
          { label: "Explore Interactive Demo", href: "/demo", variant: "solid", icon: "star" },
          { label: "Join with Family ID", onClick: () => setIsJoinOpen(true), variant: "outline", icon: "bolt" },
        ]}
        copyright={`© ${new Date().getFullYear()} F@milyTree. Preserved with devotion for all generations.`}
        legal={[
          { label: "Privacy Policy", onClick: () => setLegalModal('privacy') },
          { label: "Terms of Service", onClick: () => setLegalModal('terms') },
          { label: "Data Security", onClick: () => setLegalModal('security') },
        ]}
        socials={[
          { label: "GitHub", href: "https://github.com" },
          { label: "Overview", href: "#hero" },
        ]}
        backToTop={true}
        crew={[
          { kind: "yeti", letter: 0, seat: "front", offset: -0.32, name: "Bruno", says: "Remember your roots!" },
          { kind: "kid", letter: 1, seat: "top", offset: 0, name: "Juno", says: "Look at our family tree!" },
          { kind: "mushroom", letter: 2, seat: "front", offset: 0.1, scale: 0.95, name: "Sprout", says: "Branches growing strong!" },
          { kind: "ghost", letter: 3, seat: "behind", offset: 0, name: "Ancestor", says: "Our ancestors are smiling!" },
          { kind: "cat", letter: 4, seat: "front", offset: 0.25, name: "Patch", says: "I'm the family favorite." },
          { kind: "bird", letter: 5, seat: "top", offset: 0.05, name: "Pip", says: "Generations united!" },
        ]}
        doodles={["star", "heart", "sparkle", "flame", "sandwich", "bolt"]}
        preset="auto"
      />
      </ScrollExpandMedia>

      {/* Join Family Modal Hookup */}
      <JoinFamilyModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoinFamily={handleJoinFamily}
        initialCode={initialJoinCode}
      />

      {/* Legal & Security Information Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 text-slate-900 dark:text-slate-100 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold">
                  {legalModal === 'privacy'
                    ? 'Privacy Policy'
                    : legalModal === 'terms'
                      ? 'Terms of Service'
                      : 'Data Security & Protection'}
                </h3>
              </div>
              <button
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === 'privacy' && (
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  <strong>Your family records belong exclusively to you.</strong> F@milyTree never sells personal data, never displays third-party ads, and never indexes private family trees on public search engines.
                </p>
                <p>
                  Living Member Privacy Mode lets you mask birth dates, locations, and notes for living relatives while preserving open heritage records for ancestors.
                </p>
                <p>
                  You can export your complete family tree in JSON or standard GEDCOM (.ged) format or delete your tree at any time.
                </p>
              </div>
            )}

            {legalModal === 'terms' && (
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  F@milyTree is provided free for personal and family genealogy preservation.
                </p>
                <p>
                  Tree Owners manage membership roles (Owner, Editor, View-Only), approve edit suggestions, and control access via private Family IDs and time-limited invitation links.
                </p>
                <p>
                  Please obtain consent before uploading personal photographs or sensitive details of living family members.
                </p>
              </div>
            )}

            {legalModal === 'security' && (
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  All requests are encrypted over HTTPS with HTTP-only refresh token cookies, hashed credentials (bcrypt), NoSQL injection sanitization, XSS scrubbing, and role-based IDOR protection on every family API endpoint.
                </p>
                <p>
                  Accidental edits or deletions are protected by soft-delete Archive recovery and an immutable Activity Audit log inside your family workspace.
                </p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
