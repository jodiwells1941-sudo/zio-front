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

        return () => motion.revert();
    }, []);

    return null;
}
