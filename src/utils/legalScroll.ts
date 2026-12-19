export const LEGAL_MAIN_SELECTOR = '.mcm-legal-main';

function getLegalScrollRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>(LEGAL_MAIN_SELECTOR);
}

/** Desplaza al ancla dentro del contenedor legal (PWA bloquea scroll del documento). */
export function scrollToLegalHash(hash: string, behavior: ScrollBehavior = 'smooth'): boolean {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  const target = document.getElementById(id);
  if (!target) return false;

  const scrollRoot = getLegalScrollRoot();
  if (scrollRoot?.contains(target)) {
    const offset = 12;
    const rootTop = scrollRoot.getBoundingClientRect().top;
    const targetTop = target.getBoundingClientRect().top;
    scrollRoot.scrollTo({
      top: scrollRoot.scrollTop + (targetTop - rootTop) - offset,
      behavior,
    });
  } else {
    target.scrollIntoView({ behavior, block: 'start' });
  }

  if (window.location.hash !== `#${id}`) {
    window.history.replaceState(null, '', `#${id}`);
  }
  return true;
}
