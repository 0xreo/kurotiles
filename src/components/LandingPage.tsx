'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ArrowUpRight, Coffee, Image as ImageIcon, Layers, Monitor, Smartphone } from 'lucide-react';
import { useTheme } from 'next-themes';
import { DEMO_HANDLE } from '@/services/profileService';
import { KUROTILES_GITHUB_URL } from '@/lib/constants';
import { AuthUser, PlatformId } from '../types/kurotiles';
import { PLATFORM_REGISTRY } from '../lib/platforms';
import { BrandIcon } from './BrandIcon';
import { InlineClaimForm } from './InlineClaimForm';
import { KurotilesLogo } from './KurotilesLogo';
import { MapTileContent } from './MapTileContent';
import { ShowcaseSection } from './ShowcaseSection';
import { GitHubRepoButton } from './GitHubRepoButton';
import { SiteThemeToggle } from './SiteThemeToggle';

interface LandingPageProps {
  currentUser: AuthUser | null;
  onClaimWithHandle: (handle: string) => void;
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

interface TiltCardProps {
  children: ReactNode;
  className: string;
  variant?: 'light' | 'dark';
}

function TiltCard({ children, className, variant = 'light' }: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function setPopChildrenTransform(card: HTMLDivElement, transformValue: string) {
    const nodes = card.querySelectorAll<HTMLElement>('[data-pop]');
    for (const node of nodes) {
      node.style.transform = transformValue;
    }
  }

  function handlePointerEnter(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const card = cardRef.current;
    if (!card) {
      return;
    }
    const isSiteDark = document.documentElement.classList.contains('dark');
    card.style.willChange = 'transform';
    card.style.transition =
      'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease, border-color 220ms ease';
    if (variant === 'dark' || isSiteDark) {
      card.style.boxShadow =
        '0 26px 56px -14px rgba(0, 0, 0, 0.52), 0 8px 20px -6px rgba(0, 0, 0, 0.35)';
      card.style.borderColor = 'rgba(255, 255, 255, 0.22)';
    } else {
      card.style.boxShadow =
        '0 24px 48px -14px rgba(15, 15, 17, 0.14), 0 8px 20px -6px rgba(15, 15, 17, 0.06)';
      card.style.borderColor = 'rgba(0, 0, 0, 0.12)';
    }
    card.style.transform =
      'perspective(950px) rotateX(0deg) rotateY(0deg) translate3d(0, -6px, 0) scale(1.016)';
    setPopChildrenTransform(card, 'translate3d(0, -1px, 22px)');
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const { clientX, clientY } = event;
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const card = cardRef.current;
      if (!card) {
        return;
      }
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nx = px - 0.5;
      const ny = py - 0.5;
      const rotateY = (nx * 9.5).toFixed(2);
      const rotateX = (-ny * 9.5).toFixed(2);

      card.style.transform = `perspective(950px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0, -6px, 0) scale(1.016)`;
      setPopChildrenTransform(
        card,
        `translate3d(${(nx * 7).toFixed(2)}px, ${(ny * 7).toFixed(2)}px, 22px)`
      );

      const sheen = sheenRef.current;
      if (sheen) {
        const isSiteDark = document.documentElement.classList.contains('dark');
        const sheenColor =
          variant === 'dark' || isSiteDark
            ? 'rgba(255, 255, 255, 0.08)'
            : 'rgba(255, 255, 255, 0.72)';
        sheen.style.opacity = '1';
        sheen.style.background = `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, ${sheenColor}, transparent 72%)`;
      }
    });
  }

  function handlePointerReset() {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const card = cardRef.current;
    if (!card) {
      return;
    }
    card.style.transition =
      'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease';
    card.style.transform =
      'perspective(950px) rotateX(0deg) rotateY(0deg) translate3d(0, 0px, 0) scale(1)';
    card.style.boxShadow = '';
    card.style.borderColor = '';
    card.style.willChange = '';
    setPopChildrenTransform(card, 'translate3d(0, 0, 0)');
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  }

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerReset}
      onPointerCancel={handlePointerReset}
      style={{
        transform:
          'perspective(950px) rotateX(0deg) rotateY(0deg) translate3d(0, 0px, 0) scale(1)',
        transformStyle: 'preserve-3d',
        transition:
          'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease',
      }}
      className={`relative ${className}`}
    >
      <span
        ref={sheenRef}
        aria-hidden="true"
        style={{ opacity: 0, transition: 'opacity 280ms ease' }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
      />
      {children}
    </div>
  );
}

export function LandingPage({
  currentUser,
  onClaimWithHandle,
}: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isSiteDark = mounted && resolvedTheme === 'dark';
  const hasClaimedHandle = Boolean(currentUser?.handle);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const handleLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', handleLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const heroEl = root.querySelector<HTMLElement>('[data-hero-section]');
      if (heroEl) {
        const parallaxItems = Array.from(
          heroEl.querySelectorAll<HTMLElement>('[data-hero-parallax]')
        );
        for (const item of parallaxItems) {
          const yOffset = Number(item.dataset.parallaxY ?? '-40');
          gsap.to(item, {
            y: yOffset,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });
        }

        const heroCenter = heroEl.querySelector<HTMLElement>('[data-hero-center]');
        if (heroCenter) {
          gsap.to(heroCenter, {
            y: -24,
            opacity: 0.4,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });
        }
      }

      const revealBlocks = Array.from(
        root.querySelectorAll<HTMLElement>('[data-scroll-reveal]')
      );
      for (const block of revealBlocks) {
        gsap.from(block, {
          y: 26,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: block,
            start: 'top 86%',
            once: true,
          },
        });
      }

      const showcaseFrame = root.querySelector<HTMLElement>('[data-showcase-frame]');
      if (showcaseFrame) {
        gsap.from(showcaseFrame, {
          y: 34,
          scale: 0.985,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: showcaseFrame,
            start: 'top 84%',
            once: true,
          },
        });
      }

      const howGrid = root.querySelector<HTMLElement>('[data-how-grid]');
      const howCards = Array.from(root.querySelectorAll<HTMLElement>('[data-how-card]'));
      if (howGrid && howCards.length > 0) {
        gsap.from(howCards, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: howGrid,
            start: 'top 84%',
            once: true,
          },
        });
      }

      const featuresGrid = root.querySelector<HTMLElement>('[data-features-grid]');
      const featureCards = Array.from(
        root.querySelectorAll<HTMLElement>('[data-feature-card]')
      );
      if (featuresGrid && featureCards.length > 0) {
        gsap.from(featureCards, {
          y: 28,
          scale: 0.985,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: featuresGrid,
            start: 'top 84%',
            once: true,
          },
        });
      }
    }, root);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  function scrollToSection(id: string) {
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.05 });
      return;
    }
    target.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div ref={rootRef} className="min-h-screen w-full overflow-x-clip bg-white text-[#0F0F11] dark:bg-[#09090B] dark:text-zinc-50">
      <section
        data-hero-section
        className="min-h-[92vh] w-full bg-white dark:bg-[#09090B] relative overflow-hidden flex items-center justify-center"
      >
        <div className="absolute top-5 right-5 sm:top-6 sm:right-10 lg:right-16 z-20 flex items-center gap-1.5">
          <SiteThemeToggle />
          <span className="hidden md:inline-flex">
            <GitHubRepoButton expandOnHover label="Open source" />
          </span>
          <span className="inline-flex md:hidden">
            <GitHubRepoButton expandOnHover={false} />
          </span>
        </div>
        <div className="hidden lg:block pointer-events-none select-none" aria-hidden="true">
          <div
            data-hero-parallax
            data-parallax-y="-48"
            className="absolute top-[9%] left-[7%] xl:left-[10%] pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, rotate: -6 }}
              animate={{ opacity: 1, y: 0, rotate: -4 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="w-[212px] h-[164px] rounded-[24px] bg-[#EDF4EA] dark:bg-[#16171B] border border-black/6 dark:border-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.45)] overflow-hidden pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
            >
              <MapTileContent
                label="Tokyo, Japan"
                latitude={35.6762}
                longitude={139.6503}
                zoom={11}
                isDark={isSiteDark}
              />
            </motion.div>
          </div>

          <div
            data-hero-parallax
            data-parallax-y="-26"
            className="absolute top-[41%] -left-[3%] xl:left-[2%] pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, x: -24, rotate: -4 }}
              animate={{ opacity: 1, x: 0, rotate: -2 }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="w-[268px] rounded-[24px] bg-white dark:bg-[#131316] border border-black/6 dark:border-white/[0.08] shadow-[0_18px_46px_rgba(0,0,0,0.07)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-3.5 flex items-center justify-between gap-3 pointer-events-auto transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="min-w-0 flex-1 pl-1">
                <span className="w-8 h-8 rounded-[10px] bg-zinc-900 dark:bg-white/10 text-white inline-flex items-center justify-center">
                  <BrandIcon platform="github" className="w-4 h-4" />
                </span>
                <p className="mt-2.5 text-[13px] font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                  Dial UI spring system
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-400">github.com</p>
              </div>
              <img
                src={HARDWARE_IMAGE}
                alt="Minimal anodized rotary dial hardware"
                referrerPolicy="no-referrer"
                className="w-[116px] h-[94px] rounded-[16px] object-cover border border-black/5 dark:border-white/10 shrink-0"
              />
            </motion.div>
          </div>

          <div
            data-hero-parallax
            data-parallax-y="-64"
            className="absolute bottom-[13%] left-[5%] xl:left-[8%] pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 4 }}
              transition={{ duration: 0.72, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="w-[184px] rounded-[24px] bg-[#FEF2F2] dark:bg-[#1C1214] border border-black/6 dark:border-rose-500/20 shadow-[0_16px_42px_rgba(0,0,0,0.07)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.48)] p-5 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
            >
              <span className="w-10 h-10 rounded-[12px] bg-[#FF0000] text-white inline-flex items-center justify-center shadow-xs">
                <BrandIcon platform="youtube" className="w-5 h-5" />
              </span>
              <p className="mt-3.5 text-[14px] font-bold tracking-[-0.015em] text-zinc-900 dark:text-zinc-50">
                Gadget Reviews
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF0000] text-white text-[11.5px] font-semibold">
                <span>Subscribe</span>
                <span className="opacity-80 tabular-nums">304k</span>
              </span>
            </motion.div>
          </div>

          <div
            data-hero-parallax
            data-parallax-y="-52"
            className="absolute top-[19%] right-[1%] xl:right-[4%] pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, y: -18, rotate: 1 }}
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 0.68, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="w-[196px] rounded-[24px] bg-[#FFF7ED] dark:bg-[#1B140E] border border-black/6 dark:border-orange-500/20 shadow-[0_16px_44px_rgba(0,0,0,0.07)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.48)] p-4 flex flex-col justify-between gap-4 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
            >
              <div>
                <span className="w-10 h-10 rounded-[12px] bg-[#FF6719] text-white inline-flex items-center justify-center shadow-xs">
                  <BrandIcon platform="substack" className="w-5 h-5" />
                </span>
                <p className="mt-3.5 text-[14px] font-bold tracking-[-0.015em] text-zinc-900 dark:text-zinc-50 leading-[1.3]">
                  How to Build Tactile Grids
                </p>
                <p className="mt-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">December 20, 2026</p>
              </div>
              <img
                src={DESK_IMAGE}
                alt="Sunlit desk setup"
                referrerPolicy="no-referrer"
                className="w-full h-[108px] rounded-[16px] object-cover border border-black/5 dark:border-white/10"
              />
            </motion.div>
          </div>

          <div
            data-hero-parallax
            data-parallax-y="-34"
            className="absolute bottom-[13%] right-[6%] xl:right-[10%] pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, rotate: 6 }}
              animate={{ opacity: 1, y: 0, rotate: 4 }}
              transition={{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="w-[184px] rounded-[24px] bg-[#F0F7FF] dark:bg-[#101822] border border-black/6 dark:border-sky-500/20 shadow-[0_16px_42px_rgba(0,0,0,0.07)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.48)] p-5 pointer-events-auto transition-transform duration-200 hover:-translate-y-1.5"
            >
              <span className="w-10 h-10 rounded-[12px] bg-[#55ACEE] text-white inline-flex items-center justify-center shadow-xs">
                <BrandIcon platform="x" className="w-4.5 h-4.5" />
              </span>
              <p className="mt-3 text-[14px] font-bold tracking-[-0.015em] text-zinc-900 dark:text-zinc-50">
                My Thoughts
              </p>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">@muskmelon</p>
              <span className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#55ACEE] text-white text-[11.5px] font-semibold">
                <span>Follow</span>
                <span className="opacity-85 tabular-nums">12k</span>
              </span>
            </motion.div>
          </div>
        </div>

        <main
          data-hero-center
          className="relative z-10 w-full max-w-[680px] px-6 py-16 flex flex-col items-center text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-3"
          >
            <KurotilesLogo size="lg" />
            <span className="text-[18px] font-bold tracking-[-0.025em] text-[#0F0F11] dark:text-zinc-50">
              Kurotiles
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 text-[40px] sm:text-[54px] lg:text-[62px] font-extrabold tracking-[-0.04em] leading-[1.06] text-[#0F0F11] dark:text-zinc-50 text-balance"
          >
            A Link in Bio.
            <br />
            But Rich and Beautiful.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 text-[16px] sm:text-[18px] text-[#71717A] dark:text-zinc-400 leading-[1.5] max-w-[460px] text-balance"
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

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-3 px-4 max-w-full text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
              {hasClaimedHandle && currentUser?.handle ? (
                <>
                  <Link
                    href={`/${encodeURIComponent(currentUser.handle)}`}
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Open my page
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href="/templates"
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Templates
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href="/showcase"
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Showcase
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href={`/${DEMO_HANDLE}`}
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    View Demo
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Log in
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href="/templates"
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Templates
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href="/showcase"
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    Showcase
                  </Link>
                  <span aria-hidden="true" className="hidden sm:inline text-zinc-300 dark:text-zinc-700">·</span>
                  <Link
                    href={`/${DEMO_HANDLE}`}
                    className="hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors whitespace-nowrap"
                  >
                    View Demo
                  </Link>
                </>
              )}
            </div>
          </motion.div>

          <div className="mt-12 grid grid-cols-2 gap-3 w-full max-w-[340px] lg:hidden" aria-hidden="true">
            <div className="rounded-[20px] bg-[#FEFCE8] dark:bg-[#1C190E] border border-black/6 dark:border-amber-500/20 p-4 text-left">
              <span className="w-8 h-8 rounded-[10px] bg-[#FACC15] text-zinc-900 inline-flex items-center justify-center">
                <Coffee className="w-4 h-4" />
              </span>
              <p className="mt-2.5 text-[13px] font-bold text-zinc-900 dark:text-zinc-50">Support my art</p>
            </div>
            <div className="rounded-[20px] bg-[#F0F7FF] dark:bg-[#101822] border border-black/6 dark:border-sky-500/20 p-4 text-left">
              <span className="w-8 h-8 rounded-[10px] bg-[#55ACEE] text-white inline-flex items-center justify-center">
                <BrandIcon platform="x" className="w-3.5 h-3.5" />
              </span>
              <p className="mt-2.5 text-[13px] font-bold text-zinc-900 dark:text-zinc-50">My Thoughts</p>
            </div>
          </div>
        </main>
      </section>

      <ShowcaseSection />

      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="w-full bg-white dark:bg-[#09090B] border-t border-black/5 dark:border-white/[0.08] py-20 sm:py-24 px-5 sm:px-8"
      >
        <div className="max-w-[1160px] mx-auto">
          <div data-scroll-reveal className="max-w-[540px]">
            <h2
              id="how-heading"
              className="text-[30px] sm:text-[38px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] dark:text-zinc-50 text-balance"
            >
              From blank link to finished page in minutes.
            </h2>
          </div>

          <div data-how-grid className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.number} data-how-card className="h-full">
                <TiltCard className="h-full rounded-[24px] bg-[#FAFAFB] dark:bg-[#131316] border border-black/6 dark:border-white/[0.08] p-7 flex flex-col justify-start gap-6">
                  <span
                    data-pop
                    style={{ transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    className="relative z-10 self-start text-[13px] font-bold text-[#6C7CFF] tabular-nums"
                  >
                    {step.number}
                  </span>
                  <div className="relative z-10">
                    <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#0F0F11] dark:text-zinc-50">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-[#52525B] dark:text-zinc-400">
                      {step.body}
                    </p>
                  </div>
                </TiltCard>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-heading"
        className="w-full bg-[#FAFAFB] dark:bg-[#0D0D10] border-t border-black/5 dark:border-white/[0.08] py-20 sm:py-24 px-5 sm:px-8"
      >
        <div className="max-w-[1160px] mx-auto">
          <div data-scroll-reveal className="text-center max-w-[580px] mx-auto">
            <h2
              id="features-heading"
              className="text-[30px] sm:text-[40px] font-extrabold tracking-[-0.035em] leading-[1.1] text-[#0F0F11] dark:text-zinc-50 text-balance"
            >
              Thoughtful details built right in.
            </h2>
            <p className="mt-3 text-[16px] text-[#52525B] dark:text-zinc-400 leading-[1.6]">
              No bloated settings dashboards, no fragile themes — just tactile tiles that look right out of the box.
            </p>
          </div>

          <div data-features-grid className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-5">
            <div data-feature-card className="md:col-span-2 h-full">
              <TiltCard className="h-full rounded-[26px] bg-[#F0F7FF] dark:bg-[#101926] border border-black/6 dark:border-sky-500/20 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none p-7 flex flex-col justify-between gap-8">
                <div className="relative z-10">
                  <h3 className="text-[20px] font-bold tracking-[-0.025em] text-[#0F0F11] dark:text-zinc-50">
                    Smart brand detection
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#475569] dark:text-zinc-400 max-w-[400px]">
                    Paste a URL from X, GitHub, Spotify, YouTube, Instagram, Substack, Dribbble, or LinkedIn and watch the card style itself instantly.
                  </p>
                </div>
                <div
                  data-pop
                  style={{ transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className="relative z-10 flex flex-wrap items-center gap-2.5"
                >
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
              </TiltCard>
            </div>

            <div data-feature-card className="md:col-span-1 h-full">
              <TiltCard className="h-full rounded-[26px] bg-[#F0FDF4] dark:bg-[#0F1E15] border border-black/6 dark:border-emerald-500/20 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none p-7 flex flex-col justify-between gap-6">
                <div className="relative z-10">
                  <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#052E16] dark:text-emerald-300">
                    Dual grids
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-[#166534] dark:text-emerald-400/90">
                    Rearrange mobile freely without ever breaking desktop.
                  </p>
                </div>
                <div
                  data-pop
                  style={{ transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className="relative z-10 flex items-center gap-3 text-[#166534] dark:text-emerald-300"
                >
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white dark:bg-[#16281D] border border-black/6 dark:border-white/10 shadow-xs">
                    <Monitor className="w-5 h-5" />
                  </span>
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white dark:bg-[#16281D] border border-black/6 dark:border-white/10 shadow-xs">
                    <Smartphone className="w-5 h-5" />
                  </span>
                </div>
              </TiltCard>
            </div>

            <div data-feature-card className="md:col-span-1 h-full">
              <TiltCard className="h-full rounded-[26px] bg-[#FFF0F5] dark:bg-[#1D1219] border border-black/6 dark:border-pink-500/20 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none p-7 flex flex-col justify-between gap-6">
                <div className="relative z-10">
                  <h3 className="text-[19px] font-bold tracking-[-0.025em] text-[#18181B] dark:text-zinc-50">
                    Fast WebP media
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-[#52525B] dark:text-zinc-400">
                    Uploaded photos resize cleanly in-browser to crisp 1200px WebP.
                  </p>
                </div>
                <div
                  data-pop
                  style={{ transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className="relative z-10 flex items-center gap-2 text-pink-600 dark:text-pink-400"
                >
                  <span className="inline-flex items-center justify-center w-11 h-11 rounded-[13px] bg-white dark:bg-[#271822] border border-black/6 dark:border-white/10 shadow-xs">
                    <ImageIcon className="w-5 h-5" />
                  </span>
                  <span className="text-[13px] font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">1200px</span>
                </div>
              </TiltCard>
            </div>

            <div data-feature-card className="md:col-span-2 h-full">
              <TiltCard
                variant="dark"
                className="h-full rounded-[26px] bg-[#111113] dark:bg-[#18181D] border border-white/10 dark:border-white/[0.12] shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
              >
                <div className="relative z-10">
                  <h3 className="text-[22px] font-bold tracking-[-0.025em] text-white">
                    Edit directly on the canvas
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-zinc-400 max-w-[380px]">
                    Click your name, bio, or section headings to rewrite inline. Hover any tile to switch between 1×1, 2×1, 1×2, and 2×2 ratios.
                  </p>
                </div>
                <span
                  data-pop
                  style={{ transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 text-white text-[12.5px] font-semibold whitespace-nowrap shrink-0 self-start sm:self-end"
                >
                  <Layers className="w-4 h-4" />
                  <span>4 unit ratios</span>
                </span>
              </TiltCard>
            </div>

            <div data-feature-card className="md:col-span-2 h-full">
              <TiltCard className="h-full rounded-[26px] bg-white dark:bg-[#131316] border border-black/6 dark:border-white/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="relative z-10">
                  <h3 className="text-[22px] font-bold tracking-[-0.025em] text-[#0F0F11] dark:text-zinc-50">
                    Clean, portable, open source
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#52525B] dark:text-zinc-400 max-w-[380px]">
                    Zero clutter, strict URL safety checks, and a clean repository layer ready for Postgres and object storage whenever you self-host.
                  </p>
                </div>
                <Link
                  href={`/${DEMO_HANDLE}`}
                  data-pop
                  style={{
                    transition:
                      'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease',
                  }}
                  className="relative z-10 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F0F11] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-[13px] font-semibold whitespace-nowrap shrink-0 self-start sm:self-end"
                >
                  <span>Try live demo</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-white dark:bg-[#09090B] border-t border-black/5 dark:border-white/[0.08] py-20 sm:py-24 px-5 sm:px-8">
        <div
          data-scroll-reveal
          className="max-w-[640px] mx-auto text-center flex flex-col items-center"
        >
          <KurotilesLogo size="md" />
          <h2 className="mt-6 text-[32px] sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.08] text-[#0F0F11] dark:text-zinc-50 text-balance">
            Claim your corner of the web.
          </h2>
          <p className="mt-3 text-[16px] text-[#52525B] dark:text-zinc-400 leading-[1.6]">
            Start from a clean canvas and arrange everything you make in one calm link.
          </p>
          <div className="mt-8 w-full flex justify-center">
            <InlineClaimForm onClaim={onClaimWithHandle} ariaLabel="Claim your footer username" />
          </div>
        </div>
      </section>

      <footer className="w-full bg-[#FAFAFB] dark:bg-[#0D0D10] border-t border-black/6 dark:border-white/[0.08] py-12 px-5 sm:px-8">
        <div className="max-w-[1160px] mx-auto flex flex-col md:flex-row md:items-start justify-between gap-10">
          <div className="max-w-[260px]">
            <div className="inline-flex items-center gap-2.5">
              <KurotilesLogo size="sm" />
              <span className="text-[16px] font-bold tracking-[-0.025em] text-[#0F0F11] dark:text-zinc-50">
                Kurotiles
              </span>
            </div>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-zinc-500 dark:text-zinc-400">
              An open-source visual grid link-in-bio built for designers, engineers, and independent creators.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-12 text-[13.5px]">
            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11] dark:text-zinc-50">Product</span>
              <button
                type="button"
                onClick={() => scrollToSection('showcase')}
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
              >
                Showcase
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
              >
                Features
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11] dark:text-zinc-50">Explore</span>
              <Link
                href="/templates"
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Templates
              </Link>
              <Link
                href="/showcase"
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Showcase
              </Link>
              <Link
                href={`/${DEMO_HANDLE}`}
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Live demo
              </Link>
              <Link
                href={currentUser ? '/onboarding' : '/login'}
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Claim a handle
              </Link>
              <Link
                href="/login"
                className="text-left text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Log in
              </Link>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="font-semibold text-[#0F0F11] dark:text-zinc-50">Project</span>
              <a
                href={KUROTILES_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors"
              >
                Open source
              </a>
              <span className="text-zinc-400 dark:text-zinc-500">Local-first preview</span>
            </div>
          </div>
        </div>

        <div className="max-w-[1160px] mx-auto mt-10 pt-6 border-t border-black/5 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-zinc-400 dark:text-zinc-500">
          <span>© 2026 Kurotiles</span>
          <span>Made for calm, expressive personal pages.</span>
        </div>
      </footer>
    </div>
  );
}
