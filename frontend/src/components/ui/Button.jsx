export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  ...props
}) {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-md transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2';

  const variants = {
    primary: 'bg-bordeaux text-white hover:bg-bordeaux-light active:bg-bordeaux-dark focus:ring-bordeaux/50 shadow-soft hover:shadow-card',
    outline: 'border-2 border-bordeaux text-bordeaux hover:bg-bordeaux hover:text-white focus:ring-bordeaux/50',
    success: 'bg-vert text-white hover:bg-vert-light focus:ring-vert/50 shadow-soft',
    ghost: 'text-bordeaux hover:bg-bordeaux/10 focus:ring-bordeaux/50',
    white: 'bg-white text-bordeaux hover:bg-vert-pale focus:ring-bordeaux/50 shadow-soft',
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${
        (disabled || loading) ? 'opacity-60 cursor-not-allowed' : ''
      } ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {children}
    </button>
  );
}
