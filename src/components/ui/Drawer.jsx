import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import {
  getDrawerBackdropVariants,
  getDrawerPanelVariants,
} from "../../lib/motion";

export function Drawer({
  isOpen,
  onClose,
  title,
  side = "right",
  maxWidthClass = "max-w-xs",
  children,
}) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (typeof document === "undefined") return null;

  const isLeft = side === "left";
  const backdropVariants = getDrawerBackdropVariants(prefersReducedMotion);
  const panelVariants = getDrawerPanelVariants(side, prefersReducedMotion);

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex h-dvh"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? "drawer-title" : undefined}
        >
          <motion.div
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-navy/50 backdrop-blur-[2px]"
          />

          <motion.aside
            variants={panelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className={[
              "relative z-10 flex h-full max-h-dvh w-full flex-col border-border bg-surface shadow-overlay",
              maxWidthClass,
              isLeft ? "mr-auto border-r" : "ml-auto border-l",
            ].join(" ")}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5">
              {title ? (
                <h2 id="drawer-title" className="text-base font-semibold text-navy">
                  {title}
                </h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {children}
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
