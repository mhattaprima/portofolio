import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeContext = null;

export function initHeroVideo(root = document) {
  const video = root.querySelector('[data-hero-video]');
  if (!video) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileViewport = window.matchMedia('(max-width: 740px)');
  const source = video.querySelector('source[data-src]');
  if (!source) return;

  const loadSource = () => {
    if (mobileViewport.matches && video.dataset.mobilePosterOnly === 'true') {
      source.removeAttribute('src');
      video.load();
      video.pause();
      video.classList.add('is-mobile-poster');
      return;
    }
    const nextSrc = source.dataset.src;
    if (!nextSrc || source.getAttribute('src') === nextSrc) return;
    source.setAttribute('src', nextSrc);
    video.load();
    video.classList.remove('is-mobile-poster');
  };

  const syncPlayback = () => {
    if (reducedMotion.matches || video.classList.contains('is-mobile-poster')) {
      video.pause();
      return;
    }
    void video.play().catch(() => undefined);
  };

  video.addEventListener('error', () => video.classList.add('is-failed'), { once: true });
  video.addEventListener('loadeddata', () => video.classList.remove('is-failed'));

  loadSource();
  syncPlayback();

  reducedMotion.addEventListener?.('change', syncPlayback);
  mobileViewport.addEventListener?.('change', () => {
    loadSource();
    syncPlayback();
  });
}

export function initScrollMotion(container = document) {
  if (activeContext) {
    activeContext.revert();
    activeContext = null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  activeContext = gsap.context(() => {
    // Subtle entrance without leaving elements hidden at opacity: 0 on fast scroll / full captures
    gsap.from('.nav', {
      y: -10,
      duration: 0.55,
      ease: 'power3.out',
      clearProps: 'transform',
    });

    gsap.from('.hero__role, .hero__name, .hero__bio, .hero__actions', {
      y: 22,
      duration: 0.8,
      stagger: 0.07,
      delay: 0.05,
      ease: 'expo.out',
      clearProps: 'transform',
    });

    // Subtle parallax drift on hero backdrop media
    const heroVideo = container.querySelector('.hero__video');
    if (heroVideo) {
      gsap.to(heroVideo, {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Tactile vertical settle reveals — keep dividers full-width & text readable from frame 0
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      gsap.fromTo(
        el,
        { y: 14 },
        {
          y: 0,
          duration: 0.7,
          ease: 'expo.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            once: true,
          },
        },
      );
    });
  }, container);

  ScrollTrigger.refresh();
}
