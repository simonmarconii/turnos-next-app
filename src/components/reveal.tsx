"use client";

import { useEffect, useRef, useState } from "react";

// Hace aparecer su contenido (fundido + desplazamiento corto) la primera vez que entra en
// pantalla al scrollear. Los estilos están en globals.css ([data-reveal]); con "reducir
// movimiento" queda solo el fundido, y sin JavaScript el contenido se ve normalmente.
export function Reveal({
  children,
  delay = 0,
  as: Tag = "div",
  className,
}: {
  children: React.ReactNode;
  // Retraso en ms, para escalonar elementos de una misma fila (30–80ms entre cada uno)
  delay?: number;
  as?: "div" | "li" | "section";
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -80px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-reveal=""
      data-visible={visible}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
