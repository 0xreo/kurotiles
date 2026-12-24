import { flushSync } from 'react-dom';

let isTransitioning = false;

export function runCircularThemeTransition(
  triggerEl: HTMLElement | null,
  applyTheme: () => void
): void {
  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    isTransitioning
  ) {
    applyTheme();
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (triggerEl) {
    const rect = triggerEl.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  isTransitioning = true;
  const transition = document.startViewTransition(() => {
    flushSync(() => {
      applyTheme();
    });
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => undefined);

  transition.finished
    .finally(() => {
      isTransitioning = false;
    })
    .catch(() => undefined);
}
