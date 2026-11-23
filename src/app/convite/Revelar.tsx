"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/** Seção que sobe e aparece quando entra na tela (uma vez). Com "reduzir movimento", já aparece. */
export function Revelar({
  as: Tag = "div",
  className = "",
  id,
  children,
}: {
  as?: ElementType;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("visivel");
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("visivel");
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`revelar ${className}`} id={id}>
      {children}
    </Tag>
  );
}
