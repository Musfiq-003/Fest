import { useEffect } from "react";

export function useRevealObserver(deps = []) {
  useEffect(() => {
    const revNodes = Array.from(document.querySelectorAll(".reveal-item, [data-reveal], .reveal"));
    if (!revNodes.length) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      revNodes.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        let batchIdx = 0;
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const delay = Math.min(batchIdx * 55, 220);
            batchIdx += 1;
            en.target.style.transitionDelay = `${delay}ms`;
            en.target.classList.add("is-visible");
            obs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -24px 0px" }
    );
    revNodes.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, deps);
}
