import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { GUIDE_TABS } from '../data/guide';
import GuideView from '../components/GuideView';

// Page publique du guide : clients et artisans pour tous, guide administrateur réservé aux administrateurs
export default function Guide() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';
  const tabs = GUIDE_TABS.filter((t) => t.id !== 'admin' || isAdmin);

  const fallback = user?.role === 'artisan' ? 'artisan' : isAdmin ? 'admin' : 'client';
  const wanted = params.get('role');
  const [role, setRole] = useState(tabs.some((t) => t.id === wanted) ? wanted : fallback);

  // Le rôle de l'utilisateur est connu après le chargement du profil
  useEffect(() => { if (!wanted) setRole(fallback); }, [fallback]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id) => { setRole(id); setParams({ role: id }, { replace: true }); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      <div className="flex justify-center mb-8 no-print">
        <div className="inline-flex p-1.5 bg-white rounded-full shadow-soft border border-navy/5 max-w-full overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => choose(t.id)} className={`relative px-5 sm:px-7 py-3 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${role === t.id ? 'text-white' : 'text-navy/55 hover:text-navy'}`}>
              {role === t.id && <motion.span layoutId="guide-pill" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="relative"><i className={`fa-solid ${t.icon} mr-2`}></i>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <GuideView key={role} role={role} />
    </div>
  );
}
