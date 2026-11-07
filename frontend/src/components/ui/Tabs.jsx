import { motion } from 'framer-motion';

// Onglets en pilule : l'indicateur glisse d'un onglet à l'autre (layoutId Framer Motion)
export default function Tabs({ tabs, current, onChange, id = 'tabs' }) {
  return (
    <div className="flex w-full sm:w-fit max-w-full p-1.5 bg-[#FDFAF6] rounded-full shadow-soft border border-bordeaux/5 overflow-x-auto">
      {tabs.map((t) => {
        const active = current === t.id;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`relative px-5 py-2.5 rounded-full font-semibold text-sm whitespace-nowrap transition-colors duration-300 ${
              active ? 'text-white' : 'text-navy/55 hover:text-navy'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                className="absolute inset-0 rounded-full bg-gradient-to-br from-bordeaux to-[#4E1522] shadow-glow"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
