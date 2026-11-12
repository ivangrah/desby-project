import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Tabs from '../components/ui/Tabs';
import AdminOverview from '../components/admin/AdminOverview';
import PendingArtisans from '../components/admin/PendingArtisans';
import UsersAdmin from '../components/admin/UsersAdmin';
import BookingsAdmin from '../components/admin/BookingsAdmin';
import LitigesAdmin from '../components/admin/LitigesAdmin';
import CategoriesAdmin from '../components/admin/CategoriesAdmin';
import ReviewsAdmin from '../components/admin/ReviewsAdmin';
import ForumModeration from '../components/admin/ForumModeration';
import TutorialsAdmin from '../components/admin/TutorialsAdmin';
import PlansAdmin from '../components/admin/PlansAdmin';
import BillingAdmin from '../components/admin/BillingAdmin';
import AnnouncementsAdmin from '../components/admin/AnnouncementsAdmin';
import SystemAdmin from '../components/admin/SystemAdmin';
import KycAdmin from '../components/admin/KycAdmin';
import GuideView from '../components/GuideView';
import GuideBanner from '../components/GuideBanner';

const TABS = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'pending', label: 'Techniciens' },
  { id: 'kyc', label: 'KYC' },
  { id: 'users', label: 'Utilisateurs' },
  { id: 'bookings', label: 'Réservations' },
  { id: 'litiges', label: 'Litiges' },
  { id: 'categories', label: 'Métiers' },
  { id: 'reviews', label: 'Avis' },
  { id: 'forum', label: 'Forum' },
  { id: 'tutorials', label: 'Tutoriels' },
  { id: 'plans', label: 'Offres' },
  { id: 'billing', label: 'Facturation' },
  { id: 'announcements', label: 'Messages' },
  { id: 'system', label: 'Système' },
  { id: 'guide', label: 'Guide' },
];

const AdminDashboard = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = TABS.find((t) => t.id !== 'overview' && pathname.endsWith(`/${t.id}`))?.id || 'overview';
  const goTo = (id) => navigate(id === 'overview' ? '/admin/dashboard' : `/admin/dashboard/${id}`);

  const views = {
    overview: <div className="space-y-6"><GuideBanner role="admin" to="/admin/dashboard/guide" /><AdminOverview goTo={goTo} /></div>,
    guide: <GuideView role="admin" embedded />,
    pending: <PendingArtisans />,
    kyc: <KycAdmin />,
    users: <UsersAdmin />,
    bookings: <BookingsAdmin />,
    litiges: <LitigesAdmin />,
    categories: <CategoriesAdmin />,
    reviews: <ReviewsAdmin />,
    forum: <ForumModeration />,
    tutorials: <TutorialsAdmin />,
    plans: <PlansAdmin />,
    billing: <BillingAdmin />,
    announcements: <AnnouncementsAdmin />,
    system: <SystemAdmin />,
  };

  return (
    <div className="space-y-6">
      <div className="lg:hidden"><Tabs id="admin" current={current} onChange={goTo} tabs={TABS} /></div>
      {views[current]}
    </div>
  );
};
export default AdminDashboard;
