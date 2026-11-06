import logo from '../assets/logo.png';

// Écran de chargement des pages (chargées à la demande) : logo qui respire + barre
export default function PageLoader({ label = 'Chargement…', inline = false }) {
  return (
    <div className={`${inline ? 'py-24' : 'min-h-screen'} flex flex-col items-center justify-center gap-5 bg-transparent`}>
      <div className="relative">
        <span className="absolute inset-0 rounded-full bg-bordeaux/20 animate-ping"></span>
        <img src={logo} alt="" className="relative h-16 w-16 rounded-full object-cover ring-4 ring-white shadow-card" />
      </div>
      <div className="w-40 h-1.5 rounded-full bg-vert-soft overflow-hidden">
        <div className="h-full w-1/3 rounded-full bg-bordeaux animate-[loadbar_1.2s_ease-in-out_infinite]"></div>
      </div>
      <p className="text-sm font-semibold text-navy/50">{label}</p>
    </div>
  );
}
