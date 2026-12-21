'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Coffee, Image as ImageIcon, Layers, Monitor, Smartphone } from 'lucide-react';
import { AuthUser, PlatformId } from '../types/kurotiles';
import { PLATFORM_REGISTRY } from '../lib/platforms';
import { BrandIcon } from './BrandIcon';
import { InlineClaimForm } from './InlineClaimForm';
import { KurotilesLogo } from './KurotilesLogo';
import { ShowcaseSection } from './ShowcaseSection';

interface LandingPageProps {
  currentUser: AuthUser | null;
  onClaimWithHandle: (handle: string) => void;
  onOpenLogin: () => void;
  onOpenDemo: () => void;
  onOpenMyPage: (handle: string) => void;
}

const DESK_IMAGE = '/assets/images/photo_desk_setup_1797776548291.jpg';
const HARDWARE_IMAGE = '/assets/images/photo_product_hardware_1797776550534.jpg';

const DETECTED_PLATFORMS: PlatformId[] = [
  'x',
  'github',
  'spotify',
  'instagram',
  'youtube',
  'dribbble',
  'substack',
  'linkedin',
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Claim your link',
    body: 'Reserve a short kurotiles.app address in seconds with live availability checks.',
  },
  {
    number: '02',
    title: 'Drop in your tiles',
    body: 'Paste any URL and Kurotiles automatically matches the brand icon, pastel tint, and action label.',
  },
  {
    number: '03',
    title: 'Shape both layouts',
    body: 'Drag, resize, and arrange your 4-column desktop grid and 2-column mobile grid independently.',
  },
];

export function LandingPage({
  currentUser,
  onClaimWithHandle,
  onOpenLogin,
  onOpenDemo,
  onOpenMyPage,
}: LandingPageProps) {
  const hasClaimedHandle = Boolean(currentUser?.handle);

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen w-full bg-white text-[#0F0F11]">
      <section className="min-h-[92vh] w-full bg-white relative overflow-hidden flex items-center justify-center">
        <div className="hidden lg:block pointer-events-none select-none" aria-hidden="true">
          <motion.div
            initial={{ opacity: 0, y: 18, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -4 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[9%] left-[7%] xl:left-[10%] w-[196px] rounded-[24px] bg-[#FEFCE8] border border-black/6 shadow-[0_14px_40px_rgba(0,0,0,0.06)] p-5 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
          >
            <span className="w-10 h-10 rounded-[12px] bg-[#FACC15] text-zinc-900 inline-flex items-center justify-center shadow-xs">
              <Coffee className="w-5 h-5" strokeWidth={2.2} />
            </span>
            <p className="mt-3.5 text-[14px] font-bold tracking-[-0.015em] text-zinc-900">
              Support my art
            </p>
            <span className="mt-4 inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#6C7CFF] text-white text-[12px] font-semibold">
              Support
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -24, rotate: -4 }}
            animate={{ opacity: 1, x: 0, rotate: -2 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[41%] -left-[3%] xl:left-[2%] w-[268px] rounded-[24px] bg-white border border-black/6 shadow-[0_18px_46px_rgba(0,0,0,0.07)] p-3.5 flex items-center justify-between gap-3 pointer-events-auto transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="min-w-0 flex-1 pl-1">
              <span className="w-8 h-8 rounded-[10px] bg-zinc-900 text-white inline-flex items-center justify-center">
                <BrandIcon platform="github" className="w-4 h-4" />
              </span>
              <p className="mt-2.5 text-[13px] font-bold text-zinc-900 leading-snug">
                Dial UI spring system
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">github.com</p>
            </div>
            <img
              src={HARDWARE_IMAGE}
              alt="Minimal anodized rotary dial hardware"
              referrerPolicy="no-referrer"
              className="w-[116px] h-[94px] rounded-[16px] object-cover border border-black/5 shrink-0"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 4 }}
            transition={{ duration: 0.72, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-[13%] left-[5%] xl:left-[8%] w-[184px] rounded-[24px] bg-[#FEF2F2] border border-black/6 shadow-[0_16px_42px_rgba(0,0,0,0.07)] p-5 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
          >
            <span className="w-10 h-10 rounded-[12px] bg-[#FF0000] text-white inline-flex items-center justify-center shadow-xs">
              <BrandIcon platform="youtube" className="w-5 h-5" />
            </span>
            <p className="mt-3.5 text-[14px] font-bold tracking-[-0.015em] text-zinc-900">
              Gadget Reviews
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF0000] text-white text-[11.5px] font-semibold">
              <span>Subscribe</span>
              <span className="opacity-80 tabular-nums">304k</span>
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: -18, rotate: 1 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ duration: 0.68, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[19%] right-[1%] xl:right-[4%] w-[196px] rounded-[24px] bg-[#FFF7ED] border border-black/6 shadow-[0_16px_44px_rgba(0,0,0,0.07)] p-4 flex flex-col justify-between gap-4 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
          >
            <div>
              <span className="w-10 h-10 rounded-[12px] bg-[#FF6719] text-white inline-flex items-center justify-center shadow-xs">
                <BrandIcon platform="substack" className="w-5 h-5" />
              </span>
              <p className="mt-3.5 text-[14px] font-bold tracking-[-0.015em] text-zinc-900 leading-[1.3]">
                How to Build Tactile Grids
              </p>
              <p className="mt-1 text-[11.5px] text-zinc-500">December 20, 2026</p>
            </div>
            <img
              src={DESK_IMAGE}
              alt="Sunlit desk setup"
              referrerPolicy="no-referrer"
              className="w-full h-[108px] rounded-[16px] object-cover border border-black/5"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, rotate: 6 }}
            animate={{ opacity: 1, y: 0, rotate: 4 }}
            transition={{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-[13%] right-[6%] xl:right-[10%] w-[184px] rounded-[24px] bg-[#F0F7FF] border border-black/6 shadow-[0_16px_42px_rgba(0,0,0,0.07)] p-5 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
          >
            <span className="w-10 h-10 rounded-[12px] bg-[#55ACEE] text-white inline-flex items-center justify-center shadow-xs">
              <BrandIcon platform="x" className="w-4.5 h-4.5" />
            </span>
            <p className="mt-3 text-[14px] font-bold tracking-[-0.015em] text-zinc-900">
              My Thoughts
            </p>
            <p className="text-[11.5px] text-zinc-500">@ananyasen</p>
            <span className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#55ACEE] text-white text-[11.5px] font-semibold">
              <span>Follow</span>
              <span className="opacity-85 tabular-nums">12k</span>
            </span>
          </motion.div>
        </div>

        <main className="relative z-10 w-full max-w-[680px] px-6 py-16 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-3"
          >
            <KurotilesLogo size="lg" />
            <span className="text-[18px] font-bold tracking-[-0.025em] text-[#0F0F11]">
              Kurotiles
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 text-[40px] sm:text-[54px] lg:text-[62px] font-extrabold tracking-[-0.04em] leading-[1.06] text-[#0F0F11] text-balance"
          >
            A Link in Bio.
            <br />
            But Rich and Beautiful.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 text-[16px] sm:text-[18px] text-[#71717A] leading-[1.5] max-w-[460px] text-balance"
          >
            Your personal page to show everything you are and create.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 w-full flex flex-col items-center gap-4"
          >
            <InlineClaimForm onClaim={onClaimWithHandle} ariaLabel="Claim your hero username" />

            <div className="flex items-center gap-3 text-[13px] font-medium text-zinc-500">
              {hasClaimedHandle && currentUser?.handle ? (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenMyPage(currentUser.handle as string)}
                    className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Open my page
                  </button>
                  <span aria-hidden="true" className="text-zinc-300">·</span>
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View Demo
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Log in
                  </button>
                  <span aria-hidden="true" className="text-zinc-300">·</span>
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="hover:text-zinc-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View Demo
                  </button>
                </>
              )}
            </div>
          </motion.div>

          <div className="mt-12 grid grid-cols-2 gap-3 w-full max-w-[340px] lg:hidden" aria-hidden="true">
            <div className="rounded-[20px] bg-[#FEFCE8] border border-black/6 p-4 text-left">
              <span className="w-8 h-8 rounded-[10px] bg-[#FACC15] text-zinc-900 inline-flex items-center justify-center">
                <Coffee className="w-4 h-4" />
              </span>
              <p className="mt-2.5 text-[13px] font-bold text-zinc-900">Support my art</p>
            </div>
            <div className="rounded-[20px] bg-[#F0F7FF] border border-black/6 p-4 text-left">
              <span className="w-8 h-8 rounded-[10px] bg-[#55ACEE] text-white inline-flex items-center justify-center">
                <BrandIcon platform="x" className="w-3.5 h-3.5" />
              </span>
              <p className="mt-2.5 text-[13px] font-bold text-zinc-900">My Thoughts</p>
            </div>
          </div>
        </main>
      </section>

      <ShowcaseSection onOpenDemo={onOpenDemo} />

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="w-full bg-white border-t border-black/5 py-20 sm:py-24 px-5 sm:px-8"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="max-w-[540px]">
            <h2
              id="how-heading"
              className="text-[30px] sm:text-[38px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] text-balance"
            >
              From blank link to finished page in minutes.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-[24px] bg-[#FAFAFB] border border-black/6 p-7 flex flex-col justify-start gap-6"
              >
                <span className="text-[13px] font-bold text-[#6C7CFF] tabular-nums">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#0F0F11]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#52525B]">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-heading"
        className="w-full bg-[#FAFAFB] border-t border-black/5 py-20 sm:py-24 px-5 sm:px-8"
      >
        <div className="max-w-[1160px] mx-auto">
          <div className="text-center max-w-[580px] mx-auto">
            <h2
              id="features-heading"
              className="text-[30px] sm:text-[40px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] text-balance"
            >
              Thoughtful details built right in.
            </h2>
            <p className="mt-3 text-[16px] text-[#52525B] leading-[1.6]">
              No bloated settings dashboards, no fragile themes — just tactile tiles that look right out of the box.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="md:col-span-2 rounded-[26px] bg-[#F0F7FF] border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-7 flex flex-col justify-between gap-8">
              <div>
                <h3 className="text-[20px] font-bold tracking-[-0.025em] text-[#0F0F11]">
                  Smart brand detection
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-[#475569] max-w-[400px]">
                  Paste a URL from X, GitHub, Spotify, YouTube, Instagram, Substack, Dribbble, or LinkedIn and watch the card style itself instantly.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {DETECTED_PLATFORMS.map((platform) => {
                  const meta = PLATFORM_REGISTRY[platform];
                  return (
                    <span
                      key={platform}
                      style={{ backgroundColor: meta.iconBg, color: meta.iconColor }}
                      className="w-10 h-10 rounded-[12px] inline-flex items-center justify-center shadow-xs"
                    >
                      <BrandIcon platform={platform} className="w-5 h-5" />
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-1 rounded-[26px] bg-[#F0FDF4] border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-7 flex flex-col justify-between gap-6">
              <div>
                <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#052E16]">
                  Dual grids
                </h3>
                <p className="mt-2 text-[14px] leading-[1.55] text-[#166534]">
                  Rearrange mobile freely without ever breaking desktop.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[#166534]">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white border border-black/6 shadow-xs">
                  <Monitor className="w-5 h-5" />
                </span>
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white border border-black/6 shadow-xs">
                  <Smartphone className="w-5 h-5" />
                </span>
              </div>
            </div>

            <div className="md:col-span-1 rounded-[26px] bg-[#FFF0F5] border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-7 flex flex-col justify-between gap-6">
              <div>
                <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#18181B]">
                  Fast WebP media
                </h3>
                <p className="mt-2 text-[14px] leading-[1.55] text-[#52525B]">
                  Uploaded photos resize cleanly in-browser to crisp 1200px WebP.
                </p>
              </div>
              <div className="flex items-center gap-2 text-pink-600">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white border border-black/6 shadow-xs">
                  <ImageIcon className="w-5 h-5" />
                </span>
                <span className="text-[13px] font-semibold text-zinc-700 tabular-nums">1200px</span>
              </div>
            </div>

            <div className="md:col-span-2 rounded-[26px] bg-[#111113] border border-white/10 shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h3 className="text-[22px] font-bold tracking-[-0.025em] text-white">
                  Edit directly on the canvas
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-zinc-400 max-w-[380px]">
                  Click your name, bio, or section headings to rewrite inline. Hover any tile to switch between 1×1, 2×1, 1×2, and 2×2 ratios.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 text-white text-[12.5px] font-semibold whitespace-nowrap shrink-0 self-start sm:self-end">
                <Layers className="w-4 h-4" />
                <span>4 unit ratios</span>
              </span>
            </div>

            <div className="md:col-span-2 rounded-[26px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h3 className="text-[22px] font-bold tracking-[-0.025em] text-[#0F0F11]">
                  Clean, portable, open source
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-[#52525B] max-w-[380px]">
                  Zero clutter, strict URL safety checks, and a clean repository layer ready for Postgres and object storage whenever you self-host.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F0F11] hover:bg-zinc-800 text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-end transition-colors"
              >
                <span>Try live demo</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-white border-t border-black/5 py-20 sm:py-24 px-5 sm:px-8">
        <div className="max-w-[640px] mx-auto text-center flex flex-col items-center">
          <KurotilesLogo size="md" />
          <h2 className="mt-6 text-[32px] sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0F0F11] text-balance">
            Claim your corner of the web.
          </h2>
          <p className="mt-3 text-[16px] text-[#52525B] leading-[1.6]">
            Start from a clean canvas and arrange everything you make in one calm link.
          </p>
          <div className="mt-8 w-full flex justify-center">
            <InlineClaimForm onClaim={onClaimWithHandle} ariaLabel="Claim your footer username" />
          </div>
        </div>
      </section>

      <footer className="w-full bg-[#FAFAFB] border-t border-black/6 py-12 px-5 sm:px-8">
        <div className="max-w-[1160px] mx-auto flex flex-col md:flex-row md:items-start justify-between gap-10">
          <div className="max-w-[260px]">
            <div className="inline-flex items-center gap-2.5">
              <KurotilesLogo size="sm" />
              <span className="text-[16px] font-bold tracking-[-0.025em] text-[#0F0F11]">
                Kurotiles
              </span>
            </div>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-zinc-500">
              An open-source visual grid link-in-bio built for designers, engineers, and independent creators.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-12 text-[13.5px]">
            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11]">Product</span>
              <button
                type="button"
                onClick={() => scrollToSection('showcase')}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Showcase
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Features
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11]">Explore</span>
              <button
                type="button"
                onClick={onOpenDemo}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Live demo
              </button>
              <button
                type="button"
                onClick={() => onClaimWithHandle('')}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Claim a handle
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-left text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                Log in
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11]">Project</span>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-500 hover:text-zinc-900 transition-colors"
              >
                Open source
              </a>
              <span className="text-zinc-400">Local-first preview</span>
            </div>
          </div>
        </div>

        <div className="max-w-[1160px] mx-auto mt-10 pt-6 border-t border-black/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-zinc-400">
          <span>© 2026 Kurotiles</span>
          <span>Made for calm, expressive personal pages.</span>
        </div>
      </footer>
    </div>
  );
}
