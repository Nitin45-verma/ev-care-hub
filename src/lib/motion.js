export const EASE_OUT = [0.22, 1, 0.36, 1];

export const SPRING_BUTTON = {
  type: "spring",
  stiffness: 460,
  damping: 28,
};

export const SPRING_DRAWER = {
  type: "spring",
  stiffness: 360,
  damping: 34,
  mass: 0.9,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12,
};

export function getButtonMotion(prefersReducedMotion, isDisabled) {
  if (prefersReducedMotion || isDisabled) {
    return {};
  }
  return {
    whileHover: { y: -1.5, scale: 1.03 },
    whileTap: { scale: 0.96 },
    transition: SPRING_BUTTON,
  };
}

export function getCardLiftMotion(prefersReducedMotion) {
  if (prefersReducedMotion) {
    return {};
  }
  return {
    whileHover: { y: -4 },
    transition: { duration: 0.22, ease: EASE_OUT },
  };
}

export function getFadeUpVariants(prefersReducedMotion, distance = 18) {
  return {
    hidden: {
      opacity: prefersReducedMotion ? 1 : 0,
      y: prefersReducedMotion ? 0 : distance,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.45,
        ease: EASE_OUT,
      },
    },
  };
}

export function getStaggerContainerVariants(
  prefersReducedMotion,
  stagger = 0.08,
  delay = 0.04
) {
  return {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : stagger,
        delayChildren: prefersReducedMotion ? 0 : delay,
      },
    },
  };
}

export function getPageTransitionVariants(prefersReducedMotion) {
  return {
    initial: {
      opacity: prefersReducedMotion ? 1 : 0,
      y: prefersReducedMotion ? 0 : 10,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : 0.28,
        ease: EASE_OUT,
      },
    },
  };
}

export function getDrawerBackdropVariants(prefersReducedMotion) {
  return {
    initial: { opacity: prefersReducedMotion ? 1 : 0 },
    animate: {
      opacity: 1,
      transition: { duration: prefersReducedMotion ? 0 : 0.18 },
    },
    exit: {
      opacity: 0,
      transition: { duration: prefersReducedMotion ? 0 : 0.15 },
    },
  };
}

export function getDrawerPanelVariants(side, prefersReducedMotion) {
  const hiddenX = side === "left" ? "-100%" : "100%";
  return {
    initial: prefersReducedMotion ? { opacity: 1 } : { x: hiddenX },
    animate: {
      x: 0,
      opacity: 1,
      transition: prefersReducedMotion ? { duration: 0 } : SPRING_DRAWER,
    },
    exit: prefersReducedMotion
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          x: hiddenX,
          transition: { duration: 0.2, ease: EASE_OUT },
        },
  };
}
