import { useEffect, useState } from "react";
import {
  Leaf, MapPin, Bell, ShieldCheck, Clock, Package, Phone, ArrowRight,
  Store, HeartHandshake, Utensils, Drumstick, CheckCircle, Menu, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

/* Routes: swap these hrefs for <Link to="..."> if you use react-router. */
const LOGIN = "/login";
const REGISTER = "/register";
const dashboardByRole = {
  donor: "/donor/dashboard",
  ngo: "/ngo/dashboard",
  admin: "/admin/dashboard",
};

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Figtree:wght@400;500;600&display=swap');
.fb-head{font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif;letter-spacing:-0.02em}
.fb-body{font-family:'Figtree',ui-sans-serif,system-ui,sans-serif}
@keyframes fb-ping{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.4);opacity:0}}
.fb-ping{animation:fb-ping 1.8s cubic-bezier(0,0,.2,1) infinite}
@keyframes fb-rise{from{opacity:0;transform:translateY(18px) rotate(var(--r,0deg))}to{opacity:1;transform:translateY(0) rotate(var(--r,0deg))}}
.fb-rise{animation:fb-rise .8s ease-out both}
@media (prefers-reduced-motion:reduce){.fb-ping,.fb-rise{animation:none}}
`;

function useCountdown(seconds) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : seconds)), 1000);
    return () => clearInterval(t);
  }, [seconds]);
  const h = String(Math.floor(left / 3600)).padStart(2, "0");
  const m = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const s = String(left % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function HeroCard() {
  const clock = useCountdown(2 * 3600 + 14 * 60);
  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* back card */}
      <div className="absolute -left-4 top-10 hidden sm:block w-64 rounded-2xl bg-white/10 ring-1 ring-white/15 p-4 text-white/80 text-sm backdrop-blur" style={{ "--r": "-6deg", transform: "rotate(-6deg)" }}>
        <p className="font-semibold text-white">Veg biryani, 40 plates</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs"><MapPin size={13} /> 1.2 km away</p>
      </div>

      {/* notification chip */}
      <div className="fb-rise absolute -top-5 right-2 z-10 flex items-center gap-2 rounded-full bg-[#E8A317] px-4 py-2 text-sm font-semibold text-[#14261E] shadow-lg" style={{ animationDelay: ".5s" }}>
        <span className="relative flex h-2.5 w-2.5">
          <span className="fb-ping absolute inline-flex h-full w-full rounded-full bg-[#14261E]" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#14261E]" />
        </span>
        New donation nearby
      </div>

      {/* main card */}
      <div className="fb-rise relative rounded-3xl bg-white p-5 text-[#14261E] shadow-2xl ring-1 ring-black/5" style={{ "--r": "2deg", transform: "rotate(2deg)" }}>
        <div className="flex gap-4">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-5xl">🍱</div>
          <div className="min-w-0">
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">Available</span>
            <h3 className="fb-head mt-2 text-xl font-bold leading-snug">Wedding dinner surplus</h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><MapPin size={14} className="text-emerald-700" /> Tenali, Andhra Pradesh</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-xl bg-stone-50 py-2"><Package size={16} className="mx-auto text-stone-400" /><p className="mt-1 font-semibold">60 plates</p></div>
          <div className="rounded-xl bg-stone-50 py-2"><Leaf size={16} className="mx-auto text-emerald-600" /><p className="mt-1 font-semibold">Veg</p></div>
          <div className="rounded-xl bg-stone-50 py-2"><Clock size={16} className="mx-auto text-red-500" /><p className="mt-1 font-semibold tabular-nums text-red-600">{clock}</p></div>
        </div>
        <button className="mt-4 w-full rounded-xl bg-[#1F6B4A] py-3 font-semibold text-white" tabIndex={-1}>Request donation</button>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: Store, title: "Donors post surplus food", text: "Add what you have, how much, and when it expires. It takes under a minute." },
  { icon: Bell, title: "Nearby NGOs get alerted", text: "Organisations within 5 km see it on a live map and get an instant notification." },
  { icon: HeartHandshake, title: "Pickup is confirmed", text: "An NGO requests it, the donor approves, and both sides confirm the handover." },
];

const FEATURES = [
  { icon: MapPin, title: "Live donation map", text: "See every available donation around you with its address, quantity and time left." },
  { icon: Bell, title: "Instant alerts", text: "New food posted nearby reaches your dashboard the moment it goes live." },
  { icon: Utensils, title: "Veg and non-veg filters", text: "Match donations to the people you serve before you make the trip." },
  { icon: ShieldCheck, title: "Clear claim tracking", text: "Requested, claimed, picked up. Every donation shows exactly where it stands." },
];

const SAMPLE = [
  { emoji: "🍛", title: "Sambar rice", qty: "30 plates", where: "Tenali", veg: true, time: "1h 20m left" },
  { emoji: "🥪", title: "Sandwich trays", qty: "50 pieces", where: "Guntur", veg: true, time: "3h 05m left" },
  { emoji: "🍗", title: "Chicken curry", qty: "25 portions", where: "Vijayawada", veg: false, time: "55m left" },
  { emoji: "🥛", title: "Milk and bread", qty: "40 packs", where: "Mangalagiri", veg: true, time: "5h 40m left" },
];

export default function HomePage() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState({
    mealsShared: 0,
    totalDonors: 0,
    partnerNGOs: 0,
    availableDonations: 0,
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    api.get("/public/stats")
      .then(({ data }) => {
        if (active) {
          setStats(data.stats);
          setStatsLoaded(true);
        }
      })
      .catch((error) => {
        console.error("Unable to load homepage statistics:", error);
        if (active) {
          setStatsLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const dashboardUrl = dashboardByRole[user?.role] || "/";
  const loginUrl = user ? dashboardUrl : LOGIN;
  const registerUrl = user ? dashboardUrl : REGISTER;
  const links = [
    ["How it works", "#how"],
    ["Features", "#features"],
    ["Live now", "#live"],
  ];

  return (
    <div className="fb-body min-h-screen bg-[#F3F6F2] text-[#14261E]">
      <style>{FONT_CSS}</style>

      {/* Hero + nav */}
      <section className="relative overflow-hidden bg-[#14261E] text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#1F6B4A]/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-52 left-1/4 h-[420px] w-[420px] rounded-full bg-[#E8A317]/10 blur-3xl" />

        <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8A317] text-[#14261E]"><Leaf size={22} /></span>
            <span className="fb-head text-xl font-bold">FoodBridge</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-emerald-50/80 md:flex">
            {links.map(([l, h]) => <a key={h} href={h} className="hover:text-white">{l}</a>)}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <a href={loginUrl} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-white/10">Log in</a>
            <a href={registerUrl} className="rounded-lg bg-[#E8A317] px-4 py-2 text-sm font-semibold text-[#14261E] hover:bg-[#F0B232]">Get started</a>
          </div>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </header>
        {open && (
          <div className="relative mx-5 mb-2 space-y-1 rounded-2xl bg-white/10 p-3 text-sm md:hidden">
            {links.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-white/10">{l}</a>)}
            <a href={loginUrl} className="block rounded-lg px-3 py-2 hover:bg-white/10">Log in</a>
            <a href={registerUrl} className="block rounded-lg bg-[#E8A317] px-3 py-2 font-semibold text-[#14261E]">Get started</a>
          </div>
        )}

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-28 pt-12 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
          <div>
            <h1 className="fb-head text-4xl font-extrabold leading-[1.05] sm:text-6xl">
              Surplus food shouldn't end up in the bin. It should end up on a plate.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-emerald-50/80">
              FoodBridge connects restaurants, caterers and families with NGOs nearby, so extra food reaches hungry people while it's still fresh.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={registerUrl} className="flex items-center gap-2 rounded-xl bg-[#E8A317] px-6 py-3.5 font-semibold text-[#14261E] hover:bg-[#F0B232]">
                Donate food <ArrowRight size={18} />
              </a>
              <a href={registerUrl} className="rounded-xl px-6 py-3.5 font-semibold ring-1 ring-white/30 hover:bg-white/10">Join as an NGO</a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-emerald-100/70">
              <CheckCircle size={16} className="text-[#E8A317]" /> Free for donors and NGOs. No paperwork to get started.
            </p>
          </div>
          <HeroCard />
        </div>
      </section>

      {/* Stats */}
      <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-stone-200 shadow-xl ring-1 ring-stone-200 md:grid-cols-4">
          {[
            [stats.mealsShared.toLocaleString(), "meals shared"],
            [stats.totalDonors.toLocaleString(), "donors"],
            [stats.partnerNGOs.toLocaleString(), "partner NGOs"],
            [stats.availableDonations.toLocaleString(), "available donations"],
          ].map(([n, l]) => (
            <div key={l} className="bg-white px-6 py-6 text-center">
              <p className="fb-head text-3xl font-extrabold text-[#1F6B4A]">
                {statsLoaded ? n : "—"}
              </p>
              <p className="mt-1 text-sm text-stone-500">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="fb-head max-w-2xl text-3xl font-bold sm:text-4xl">From extra food to an empty plate filled in three steps</h2>
        <div className="relative mt-14 grid gap-10 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-7 hidden h-px border-t-2 border-dashed border-[#1F6B4A]/30 md:block" />
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="relative text-center md:text-left">
              <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F6B4A] text-white shadow-lg md:mx-0">
                <Icon size={26} />
                <span className="fb-head absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#E8A317] text-xs font-bold text-[#14261E]">{i + 1}</span>
              </div>
              <h3 className="fb-head mt-5 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Audiences */}
      <section className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-8 md:grid-cols-2">
        <div className="rounded-3xl bg-[#1F6B4A] p-8 text-white sm:p-10">
          <Store size={30} className="text-[#E8A317]" />
          <h3 className="fb-head mt-5 text-2xl font-bold">For donors</h3>
          <p className="mt-3 text-emerald-50/85">Restaurants, hostels, caterers and event hosts: turn leftovers into a meal for someone, and get notified when it's picked up.</p>
          <ul className="mt-5 space-y-2 text-sm">
            {["Post a donation in under a minute", "Approve which NGO collects it", "Track pickup from start to finish"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle size={16} className="text-[#E8A317]" />{t}</li>
            ))}
          </ul>
          <a href={registerUrl} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-[#14261E]">Start donating <ArrowRight size={16} /></a>
        </div>
        <div className="rounded-3xl bg-white p-8 ring-1 ring-stone-200 sm:p-10">
          <HeartHandshake size={30} className="text-[#1F6B4A]" />
          <h3 className="fb-head mt-5 text-2xl font-bold">For NGOs</h3>
          <p className="mt-3 text-stone-600">Find fresh food close to the people you serve, request it with one tap, and call the donor directly to arrange pickup.</p>
          <ul className="mt-5 space-y-2 text-sm text-stone-700">
            {["See live donations on a map", "Get alerts for new food nearby", "Keep a history of every claim"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle size={16} className="text-[#1F6B4A]" />{t}</li>
            ))}
          </ul>
          <a href={registerUrl} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#14261E] px-5 py-3 font-semibold text-white">Join as an NGO <ArrowRight size={16} /></a>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="fb-head max-w-2xl text-3xl font-bold sm:text-4xl">Built so food gets collected before it spoils</h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-5 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#1F6B4A]"><Icon size={24} /></div>
              <div>
                <h3 className="fb-head text-lg font-bold">{title}</h3>
                <p className="mt-1 text-stone-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live feed */}
      <section id="live" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="fb-head text-3xl font-bold sm:text-4xl">Being shared right now</h2>
            <a href={loginUrl} className="flex items-center gap-2 font-semibold text-[#1F6B4A] hover:underline">See all near you <ArrowRight size={16} /></a>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE.map((d) => (
              <div key={d.title} className="rounded-2xl bg-[#F3F6F2] p-5 ring-1 ring-stone-200">
                <div className="flex h-20 items-center justify-center rounded-xl bg-white text-5xl">{d.emoji}</div>
                <h3 className="fb-head mt-4 text-lg font-bold">{d.title}</h3>
                <div className="mt-2 space-y-1.5 text-sm text-stone-600">
                  <p className="flex items-center gap-2"><Package size={14} />{d.qty}</p>
                  <p className="flex items-center gap-2"><MapPin size={14} />{d.where}</p>
                  <p className="flex items-center gap-2">
                    {d.veg ? <Leaf size={14} className="text-emerald-600" /> : <Drumstick size={14} className="text-red-500" />}
                    {d.veg ? "Vegetarian" : "Non-vegetarian"}
                  </p>
                  <p className="flex items-center gap-2 font-medium text-red-600"><Clock size={14} />{d.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#14261E] px-8 py-14 text-center text-white sm:px-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#E8A317]/20 blur-3xl" />
          <h2 className="fb-head relative text-3xl font-extrabold sm:text-5xl">Tonight's leftovers can be tomorrow's meal.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-emerald-50/80">Create a free account and make your first donation or request today.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <a href={registerUrl} className="rounded-xl bg-[#E8A317] px-7 py-3.5 font-semibold text-[#14261E] hover:bg-[#F0B232]">Create free account</a>
            <a href={loginUrl} className="rounded-xl px-7 py-3.5 font-semibold ring-1 ring-white/30 hover:bg-white/10">Log in</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 py-8 text-sm text-stone-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 sm:px-8">
          <span className="flex items-center gap-2 font-semibold text-[#14261E]"><Leaf size={16} className="text-[#1F6B4A]" /> FoodBridge</span>
          <span className="flex items-center gap-2"><Phone size={14} /> Reducing food waste, one pickup at a time</span>
          <span>© {new Date().getFullYear()} FoodBridge</span>
        </div>
      </footer>
    </div>
  );
}