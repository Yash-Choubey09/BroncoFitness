export const PageTransition = ({ children, className = '' }) => (
  <div key={window.location.pathname} className={`route-transition w-full ${className}`}>
    {children}
  </div>
);
