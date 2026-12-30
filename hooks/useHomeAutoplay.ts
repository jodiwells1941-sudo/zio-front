import { useEffect, useRef, type RefObject } from "react";

export function useHomeAutoplay(
    region: RefObject<HTMLElement | null>,
    advance: () => void,
    enabled = true,
    delay = 6500,
) {
    const advanceRef = useRef(advance);

    useEffect(() => {
        advanceRef.current = advance;
    }, [advance]);

    useEffect(() => {
        const element = region.current;
        if (!enabled || !element?.closest("#refreshed-home") || !("IntersectionObserver" in window)) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const mobileViewport = window.matchMedia("(max-width: 767px)");
        let visible = false;
        let hovered = window.matchMedia("(any-hover: hover)").matches && element.matches(":hover");
        let focused = element.matches(":focus-within");
        let timer: number | undefined;

        const tick = () => {
            advanceRef.current();
            schedule();
        };

        const schedule = () => {
            window.clearTimeout(timer);
            if (visible && !hovered && !document.hidden && !reducedMotion.matches && !focused) {
                timer = window.setTimeout(tick, mobileViewport.matches ? 2000 : delay);
            }
        };

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            schedule();
        });
        const enter = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            hovered = true;
            schedule();
        };
        const leave = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            hovered = false;
            schedule();
        };

        const focus = (event: FocusEvent) => {
            focused = event.type === "focusin" || (event.relatedTarget instanceof Node && element.contains(event.relatedTarget));
            schedule();
        };

        observer.observe(element);
        element.addEventListener("pointerenter", enter);
        element.addEventListener("pointerleave", leave);
        element.addEventListener("pointerup", schedule);
        element.addEventListener("focusin", focus);
        element.addEventListener("focusout", focus);
        document.addEventListener("visibilitychange", schedule);
        reducedMotion.addEventListener("change", schedule);
        mobileViewport.addEventListener("change", schedule);

        return () => {
            window.clearTimeout(timer);
            observer.disconnect();
            element.removeEventListener("pointerenter", enter);
            element.removeEventListener("pointerleave", leave);
            element.removeEventListener("pointerup", schedule);
            element.removeEventListener("focusin", focus);
            element.removeEventListener("focusout", focus);
            document.removeEventListener("visibilitychange", schedule);
            reducedMotion.removeEventListener("change", schedule);
            mobileViewport.removeEventListener("change", schedule);
        };
    }, [delay, enabled, region]);
}
