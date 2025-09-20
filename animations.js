// Re-usable list/card animation
function animateIn(selector, vars = {}) {
  const els = gsap.utils.toArray(selector);
  if (!els.length) return;
  gsap.from(els, { opacity: 0, y: 14, duration: 0.45, ease: "power2.out", stagger: 0.04, ...vars });
}

// Modal / overlay animation
function animateModal(modalSelector) {
  const el = document.querySelector(modalSelector);
  if (!el) return;
  gsap.fromTo(el, { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.6)" });
}

// expose globals 
window.animateIn = animateIn;
window.animateModal = animateModal;


document.addEventListener("DOMContentLoaded", () => {
  animateIn("#sidebar", { y: 18 });
  animateIn(".day", { y: 10, stagger: 0.02 });
});
