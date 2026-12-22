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
            const delay = Math.min(batchIdx * 80, 400);
            batchIdx += 1;
            setTimeout(() => {
              en.target.classList.add("is-visible");
            }, delay);
            obs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revNodes.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, deps);
}
