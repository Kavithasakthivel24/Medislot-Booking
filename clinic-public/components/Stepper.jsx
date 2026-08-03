'use client';

import { motion, useReducedMotion } from 'framer-motion';

export default function Stepper({ step }) {
  const steps = ['Doctor', 'Slot', 'Details', 'Confirm'];
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="stepper">
      {steps.map((label, i) => {
        const num = i + 1;
        const state = num < step ? 'done' : num === step ? 'active' : '';
        return (
          <div key={label} className={`step ${state}`}>
            {i < steps.length - 1 && (
              <div className="step-line">
                <motion.div
                  className="step-line-fill"
                  initial={false}
                  animate={{ scaleX: num < step ? 1 : 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                  }
                />
              </div>
            )}
            <motion.div
              className="step-num"
              initial={false}
              animate={
                state === 'done' && !shouldReduceMotion ? { scale: [1, 1.2, 1] } : { scale: 1 }
              }
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {num < step ? '✓' : num}
            </motion.div>
            <div className="step-label">{label}</div>
          </div>
        );
      })}
    </div>
  );
}
