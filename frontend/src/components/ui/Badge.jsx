export default function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-vert-soft text-navy',
    success: 'bg-vert/10 text-vert',
    verified: 'bg-vert/10 text-vert border border-vert/20',
    warning: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
    danger: 'bg-red-50 text-red-600 border border-red-200',
    clay: 'bg-bordeaux/10 text-bordeaux border border-bordeaux/20',
    info: 'bg-blue-50 text-blue-600 border border-blue-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const config = {
    en_attente: { label: 'En attente', variant: 'warning', icon: 'fa-hourglass-half', pulse: true },
    confirmee: { label: 'Confirmée', variant: 'success', icon: 'fa-circle-check' },
    en_cours: { label: 'En cours', variant: 'info', icon: 'fa-screwdriver-wrench', pulse: true },
    terminee: { label: 'Terminée', variant: 'default', icon: 'fa-flag-checkered' },
    annulee: { label: 'Annulée', variant: 'danger', icon: 'fa-circle-xmark' },
  };

  const { label, variant, icon, pulse } = config[status] || { label: status || '—', variant: 'default', icon: 'fa-circle-question' };

  return (
    <Badge variant={variant}>
      <i className={`fa-solid ${icon} text-[10px] ${pulse ? 'animate-pulse' : ''}`}></i> {label}
    </Badge>
  );
}
