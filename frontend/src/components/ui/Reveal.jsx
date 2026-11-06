import { motion } from 'framer-motion';

// ─────────────────────────────────────────────────────────────────────────────
// Fade-up : apparition au défilement (opacity + transform uniquement)
// ─────────────────────────────────────────────────────────────────────────────
export const FadeUp = ({ children, className, delay = 0, y = 24 }) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Stagger : cascade 100 ms entre les enfants (grilles, étapes, cartes)
// ─────────────────────────────────────────────────────────────────────────────
const staggerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const staggerItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

export const Stagger = ({ children, className }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.2 }}
    variants={staggerVariants}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem = ({ children, className }) => (
  <motion.div variants={staggerItemVariants} className={className}>
    {children}
  </motion.div>
);
