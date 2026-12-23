"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

export default function HomeMotion() {
    useEffect(() => {
        const page = document.getElementById("refreshed-home");
        if (!page || !("IntersectionObserver" in window)) return;

        const motion = gsap.matchMedia();
        motion.add("(prefers-reduced-motion: no-preference)", () => {
            const active = new Map<Element, gsap.core.Tween>();
            const observer = new IntersectionObserver((entries) => {
                for (const { target, isIntersecting } of entries) {
                    if (!isIntersecting) continue;
                    observer.unobserve(target);
                    const tween = gsap.fromTo(target, { opacity: 0.35, y: 12 }, {
                        opacity: 1,
                        y: 0,
                        duration: 0.55,
                        delay: Number(target.getAttribute("data-home-reveal")) || 0,
                        ease: "power2.out",
                        clearProps: "opacity,transform",
                        onComplete: () => { active.delete(target); },
                    });
                    active.set(target, tween);
                }
            }, { threshold: 0.15 });

            page.querySelectorAll("section h1, section h2[id], #home-investment-plans h2, [data-home-closing] footer, [data-home-reveal]")
                .forEach((element) => observer.observe(element));

            const illustrations = page.querySelectorAll("[data-home-float]");
            const illustrationObserver = new IntersectionObserver((entries) => {
                for (const { target, isIntersecting } of entries) {
                    target.toggleAttribute("data-home-floating", isIntersecting);
                }
            });
            illustrations.forEach((element) => illustrationObserver.observe(element));

            return () => {
                observer.disconnect();
                illustrationObserver.disconnect();
                illustrations.forEach((element) => element.removeAttribute("data-home-floating"));
                for (const [target, tween] of active) {
                    tween.kill();
                    gsap.set(target, { clearProps: "opacity,transform" });
                }
            };
        });

        motion.add("(prefers-reduced-motion: no-preference)", () => {
            const cleanups = Array.from(page.querySelectorAll<HTMLElement>("[data-home-tilt]"), (artwork) => {
                const tiltX = gsap.quickTo(artwork, "rotationX", { duration: 0.45, ease: "power2.out" });
                const tiltY = gsap.quickTo(artwork, "rotationY", { duration: 0.45, ease: "power2.out" });
                const lift = gsap.quickTo(artwork, "z", { duration: 0.45, ease: "power2.out" });
                let bounds: DOMRect | undefined;

                const move = (event: PointerEvent) => {
                    if (event.pointerType !== "mouse") return;
                    if (!bounds) {
                        bounds = artwork.getBoundingClientRect();
                        gsap.set(artwork, { transformPerspective: 700 });
                        artwork.setAttribute("data-home-tilting", "");
                        lift(34);
                    }
                    const x = gsap.utils.clamp(-1, 1, 2 * (event.clientX - bounds.left) / bounds.width - 1);
                    const y = gsap.utils.clamp(-1, 1, 2 * (event.clientY - bounds.top) / bounds.height - 1);
                    tiltX(-y * 13);
                    tiltY(x * 17);
                };

                const reset = () => {
                    if (!bounds) return;
                    bounds = undefined;
                    tiltX(0);
                    tiltY(0);
                    lift(0);
                    artwork.removeAttribute("data-home-tilting");
                };

                artwork.addEventListener("pointermove", move, { passive: true });
                artwork.addEventListener("pointerleave", reset);
                artwork.addEventListener("pointercancel", reset);
                return () => {
                    artwork.removeEventListener("pointermove", move);
                    artwork.removeEventListener("pointerleave", reset);
                    artwork.removeEventListener("pointercancel", reset);
                    tiltX.tween.kill();
                    tiltY.tween.kill();
                    lift.tween.kill();
                    artwork.removeAttribute("data-home-tilting");
                    gsap.set(artwork, { clearProps: "transform" });
                };
            });

            return () => cleanups.forEach((cleanup) => cleanup());
        });

        return () => motion.revert();
    }, []);

    return null;
}
