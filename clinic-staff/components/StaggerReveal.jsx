'use client';

import { motion, useReducedMotion } from 'framer-motion';

// Shared stagger-on-mount recipe for dashboard stat tiles: children are plain
// motion.div items that inherit the "hidden"/"show" variants from this
// container (framer-motion propagates named variants down automatically),
// so callers just wrap existing markup instead of repeating transition config.
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
};

export function StaggerGroup({ className, style, children }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      variants={shouldReduceMotion ? undefined : container}
      initial={shouldReduceMotion ? false : 'hidden'}
      animate={shouldReduceMotion ? false : 'show'}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ className, style, children }) {
  return (
    <motion.div className={className} style={style} variants={item}>
      {children}
    </motion.div>
  );
}
