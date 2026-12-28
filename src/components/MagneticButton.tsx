"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export default function MagneticButton({
  children,
  className = "",
  onClick,
  type = "button",
  strength = 0.18,
  ariaLabel,
  disabled,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  strength?: number;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [canMagnet, setCanMagnet] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCanMagnet(finePointer && !reduced);
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!canMagnet || !ref.current || disabled) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setPos({ x: relX * strength, y: relY * strength });
  };

  const reset = () => setPos({ x: 0, y: 0 });

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      animate={canMagnet ? { x: pos.x, y: pos.y } : undefined}
      transition={{ type: "spring", stiffness: 260, damping: 20, mass: 0.4 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}
