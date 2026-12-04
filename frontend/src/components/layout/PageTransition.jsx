import { motion } from 'framer-motion';

export const PageTransition = ({ children, className = "" }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 30, filter: 'blur(8px)' }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.96, y: -30, filter: 'blur(8px)' }}
      transition={{ 
        type: "spring",
        stiffness: 260,
        damping: 20,
        mass: 1,
        filter: { duration: 0.3 }
      }}
      className={`w-full ${className}`}
    >
      {children}
    </motion.div>
  );
};
