import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin, RefreshCw, Bell, Clock, Package, Utensils,
  CheckCircle, LogOut, Leaf, Drumstick, X, Navigation, Phone,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const pin = (color) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:32px;height:32px;box-shadow:0 2px 8px #0005;display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);font-size:15px">🍱</span></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -30],
  });
const normalIcon = pin("#1F6B4A");
const activeIcon = pin("#E8A317");

// Accepts a bare array or an object holding the list under any of the given keys
const getList = (data, ...keys) =>
  Array.isArray(data) ? data : keys.map((k) => data?.[k]).find(Array.isArray) || [];

// Reverse geocoding via OpenStreetMap Nominatim (free, ~1 request/second limit)
const geoCache = new Map();
const geoKey = (lat, lng) => `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;

async function reverseGeocode(lat, lng) {
  const key = geoKey(lat, lng);
  if (geoCache.has(key)) return geoCache.get(key);

  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}`,
    { headers: { "Accept-Language": "en" } }
  );
  if (!res.ok) throw new Error("Reverse geocoding failed");
  const data = await res.json();
  const a = data.address || {};

  const parts = [
    a.road || a.pedestrian || a.neighbourhood,
    a.suburb || a.village || a.hamlet,
    a.city || a.town || a.county,
    a.state,
    a.postcode,
  ].filter(Boolean);
  const text = [...new Set(parts)].join(", ") || data.display_name || "";

  geoCache.set(key, text);
  return text;
}

const STATUS = {
  Available: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Claim Requested": "bg-amber-50 text-amber-800 ring-amber-200",
  Claimed: "bg-sky-50 text-sky-800 ring-sky-200",
  "Picked up": "bg-violet-50 text-violet-800 ring-violet-200",
  Expired: "bg-stone-100 text-stone-600 ring-stone-200",
};

function timeLeft(date) {
  const ms = new Date(date) - Date.now();
  if (Number.isNaN(ms)) return { text: "—", urgent: false };
  if (ms <= 0) return { text: "Expired", urgent: true };
  const h = Math.floor(ms / 36e5);
  const m = Math.floor((ms % 36e5) / 6e4);
  return { text: h > 0 ? `${h}h ${m}m left` : `${m}m left`, urgent: h < 2 };
}

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, 15, { duration: 0.6 });
  }, [target, map]);
  return null;
}

function Badge({ status }) {
  return (
    <span className={`text-xs font-medium rounded-full px-2.5 py-1 ring-1 whitespace-nowrap ${STATUS[status] || "bg-stone-100 text-stone-700 ring-stone-200"}`}>
      {status}
    </span>
  );
}

export default function NGODashboard() {
  const { user, logout } = useAuth();
  const socket = useSocket();

  const [position, setPosition] = useState(null);
  const [donations, setDonations] = useState([]);
  const [claims, setClaims] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [foodFilter, setFoodFilter] = useState("all");
  const [tab, setTab] = useState("nearby");
  const [selectedId, setSelectedId] = useState(null);
  const [address, setAddress] = useState("");
  const [donationAddresses, setDonationAddresses] = useState({});
  const [showNotes, setShowNotes] = useState(false);
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchDonations = useCallback(async (lat, lng) => {
    try {
      const { data } = await api.get("/donations/nearby", { params: { lat, lng, maxDistance: 5000 } });
      setDonations(getList(data, "donations"));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load nearby donations.");
    }
  }, []);

  const fetchClaims = useCallback(async () => {
    try {
      const { data } = await api.get("/donations/claims/history");
      setClaims(getList(data, "claims", "donations", "history"));
    } catch {
      try {
        const { data } = await api.get("/claims/history");
        setClaims(getList(data, "claims", "donations", "history"));
      } catch (secondError) {
        console.error("Unable to load claim history", secondError);
      }
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!position) return;
    setLoading(true);
    setError("");
    await Promise.all([fetchDonations(position.latitude, position.longitude), fetchClaims()]);
    setLoading(false);
  }, [position, fetchDonations, fetchClaims]);

  const captureLocation = useCallback(() => {
    setLocationLoading(true);
    setError("");

    if (!navigator.geolocation) {
      setError("Your browser does not support location access.");
      setLocationLoading(false);
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const current = { latitude: coords.latitude, longitude: coords.longitude };
        try {
          await api.patch("/auth/location", current);
          setPosition(current);
          await fetchDonations(current.latitude, current.longitude);
          await fetchClaims();
        } catch (err) {
          setError(err.response?.data?.message || "Unable to save your location or load donations.");
        } finally {
          setLoading(false);
          setLocationLoading(false);
        }
      },
      () => {
        setError("Location permission was denied. Allow location in your browser settings, then try again.");
        setLocationLoading(false);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [fetchDonations, fetchClaims]);

  useEffect(() => {
    captureLocation();
  }, [captureLocation]);

  useEffect(() => {
    if (!socket) return;

    const handleNewDonation = (donation) => {
      setNotifications((prev) => [{ ...donation, notificationId: `${Date.now()}-${Math.random()}` }, ...prev]);
      if (position) fetchDonations(position.latitude, position.longitude);
    };
    const handleClaimUpdate = (data) => {
      setSuccess(data.message || "Your claim status has been updated.");
      fetchClaims();
      if (position) fetchDonations(position.latitude, position.longitude);
    };

    socket.on("new-donation", handleNewDonation);
    socket.on("claim-approved", handleClaimUpdate);
    socket.on("claim-rejected", handleClaimUpdate);
    return () => {
      socket.off("new-donation", handleNewDonation);
      socket.off("claim-approved", handleClaimUpdate);
      socket.off("claim-rejected", handleClaimUpdate);
    };
  }, [socket, position, fetchDonations, fetchClaims]);

  // NGO address from lat/lng
  useEffect(() => {
    if (!position) return;
    let cancelled = false;
    reverseGeocode(position.latitude, position.longitude)
      .then((a) => !cancelled && setAddress(a))
      .catch(() => !cancelled && setAddress(""));
    return () => {
      cancelled = true;
    };
  }, [position]);

  // Donation addresses from lat/lng (only when the API didn't send one), throttled to respect Nominatim limits
  useEffect(() => {
    let cancelled = false;
    const todo = donations.filter(
      (d) => !d.address && d.location?.coordinates?.length === 2
    );

    (async () => {
      for (const d of todo) {
        if (cancelled) return;
        const [lng, lat] = d.location.coordinates;
        const wasCached = geoCache.has(geoKey(lat, lng));
        try {
          const a = await reverseGeocode(lat, lng);
          if (!cancelled) setDonationAddresses((prev) => (prev[d._id] === a ? prev : { ...prev, [d._id]: a }));
        } catch {
          /* address is optional; ignore failures */
        }
        if (!wasCached) await new Promise((r) => setTimeout(r, 1100));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [donations]);

  // auto-dismiss success message
  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 5000);
    return () => clearTimeout(t);
  }, [success]);

  const runAction = async (id, url, okMessage, failMessage) => {
    setActionId(id);
    setError("");
    setSuccess("");
    try {
      await api.patch(url);
      setSuccess(okMessage);
      await refreshDashboard();
    } catch (err) {
      setError(err.response?.data?.message || failMessage);
    } finally {
      setActionId(null);
    }
  };

  const requestDonation = (id) =>
    runAction(id, `/donations/${id}/claim`, "Claim request sent to the donor.", "Unable to request this donation.");
  const confirmPickup = (id) =>
    runAction(id, `/donations/${id}/pickup`, "Pickup confirmed.", "Unable to confirm pickup.");

  const filteredDonations = useMemo(
    () => donations.filter((d) => foodFilter === "all" || d.foodType === foodFilter),
    [donations, foodFilter]
  );

  const pending = claims.filter((c) => c.status === "Claim Requested").length;
  const completed = claims.filter((c) => c.status === "Picked up").length;
  const myId = String(user?._id || user?.id);

  const selected = donations.find((d) => d._id === selectedId);
  const flyTarget = selected?.location?.coordinates
    ? [selected.location.coordinates[1], selected.location.coordinates[0]]
    : null;

  const filters = [
    { id: "all", label: "All" },
    { id: "veg", label: "Vegetarian" },
    { id: "non-veg", label: "Non-vegetarian" },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6F2] text-[#14261E]">
      {/* Top bar */}
      <header className="sticky top-0 z-[1000] bg-[#14261E] text-white">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-[#E8A317] text-[#14261E] flex items-center justify-center">
              <Leaf size={20} />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-lg tracking-tight">FoodBridge</p>
              <p className="text-xs text-emerald-200/80">NGO dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative">
              <button
                onClick={() => setShowNotes((s) => !s)}
                aria-label="Notifications"
                className="relative h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E8A317]"
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E8A317] text-[#14261E] text-[11px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotes && (
                <div className="absolute right-0 mt-2 w-80 max-w-[85vw] bg-white text-[#14261E] rounded-xl shadow-xl ring-1 ring-black/10 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200">
                    <p className="font-semibold">New donations</p>
                    {notifications.length > 0 && (
                      <button onClick={() => setNotifications([])} className="text-sm text-emerald-700 font-medium hover:underline">
                        Clear all
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-stone-500">Nothing new. Donations posted near you will show up here.</p>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto divide-y divide-stone-100">
                      {notifications.slice(0, 8).map((n) => (
                        <li key={n.notificationId} className="px-4 py-3 text-sm">
                          <p className="font-medium">{n.title || "Food available"}</p>
                          {n.quantity && <p className="text-stone-500 mt-0.5">Quantity: {n.quantity}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm text-emerald-100">{user?.name}</p>
              {user?.phone && <p className="text-xs text-emerald-200/70">{user.phone}</p>}
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E8A317]"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1500px] mx-auto px-4 sm:px-6 py-6">
        {/* Title row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Food near you</h1>
            <p className="mt-1 text-stone-600 flex items-center gap-2">
              <MapPin size={16} className="text-emerald-700 shrink-0" />
              {position
                ? `Within 5 km of ${address || `${position.latitude.toFixed(3)}, ${position.longitude.toFixed(3)}`}`
                : "Share your location to see donations nearby"}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {[
              { icon: Package, label: "Nearby", value: donations.length, color: "text-emerald-700" },
              { icon: Clock, label: "Pending", value: pending, color: "text-amber-600" },
              { icon: CheckCircle, label: "Picked up", value: completed, color: "text-violet-600" },
            ].map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="flex items-center gap-3 bg-white rounded-xl px-4 py-2.5 ring-1 ring-stone-200">
                <Icon size={20} className={color} />
                <div className="leading-tight">
                  <p className="text-xl font-bold">{value}</p>
                  <p className="text-xs text-stone-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="mt-5 space-y-3" aria-live="polite">
          {error && (
            <div className="flex items-start justify-between gap-3 bg-red-50 ring-1 ring-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
          {success && (
            <div className="flex items-start justify-between gap-3 bg-emerald-50 ring-1 ring-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-sm">
              <span>{success}</span>
              <button onClick={() => setSuccess("")} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
        </div>

        {/* Split layout */}
        <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
          {/* List panel */}
          <section className="order-2 lg:order-1">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="inline-flex p-1 bg-white rounded-xl ring-1 ring-stone-200" role="tablist">
                {[
                  { id: "nearby", label: "Available" },
                  { id: "claims", label: `My claims${claims.length ? ` (${claims.length})` : ""}` },
                ].map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      tab === t.id ? "bg-[#1F6B4A] text-white" : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                onClick={refreshDashboard}
                disabled={!position || loading}
                className="flex items-center gap-2 bg-white ring-1 ring-stone-200 px-3.5 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-50 disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            {tab === "nearby" && (
              <>
                <div className="flex gap-2 flex-wrap mb-4">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFoodFilter(f.id)}
                      aria-pressed={foodFilter === f.id}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-medium ring-1 transition-colors ${
                        foodFilter === f.id
                          ? "bg-[#14261E] text-white ring-[#14261E]"
                          : "bg-white text-stone-600 ring-stone-200 hover:ring-stone-400"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="space-y-4">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-32 rounded-2xl bg-white ring-1 ring-stone-200 animate-pulse" />
                    ))}
                  </div>
                ) : filteredDonations.length === 0 ? (
                  <div className="bg-white ring-1 ring-stone-200 rounded-2xl p-10 text-center">
                    <Utensils className="mx-auto text-stone-300" size={36} />
                    <p className="font-semibold mt-4">No donations in this area</p>
                    <p className="text-sm text-stone-500 mt-1">Try another filter or refresh. We'll notify you when a donor posts nearby.</p>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {filteredDonations.map((d) => {
                      const left = timeLeft(d.expiresAt);
                      const mine = String(d.claimedBy?._id || d.claimedBy) === myId;
                      const isSel = d._id === selectedId;
                      const canLocate = d.location?.coordinates?.length === 2;
                      const addr = d.address || donationAddresses[d._id];
                      return (
                        <li
                          key={d._id}
                          className={`bg-white rounded-2xl overflow-hidden ring-1 transition-shadow ${
                            isSel ? "ring-2 ring-[#E8A317] shadow-md" : "ring-stone-200"
                          }`}
                        >
                          <div className="flex">
                            {d.image ? (
                              <img src={d.image} alt={d.title} className="w-28 sm:w-36 object-cover shrink-0" />
                            ) : (
                              <div className="w-28 sm:w-36 shrink-0 bg-emerald-50 flex items-center justify-center text-4xl">🍱</div>
                            )}

                            <div className="p-4 flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-semibold text-lg leading-snug truncate">{d.title}</h3>
                                <Badge status={d.status} />
                              </div>
                              <p className="text-sm text-stone-500 mt-1 line-clamp-2">{d.description || "No description provided."}</p>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm text-stone-700">
                                <span className="flex items-center gap-1.5"><Package size={15} className="text-stone-400" />{d.quantity}</span>
                                <span className="flex items-center gap-1.5">
                                  {d.foodType === "veg"
                                    ? <><Leaf size={15} className="text-emerald-600" />Vegetarian</>
                                    : <><Drumstick size={15} className="text-red-500" />Non-vegetarian</>}
                                </span>
                                <span className={`flex items-center gap-1.5 font-medium ${left.urgent ? "text-red-600" : ""}`}>
                                  <Clock size={15} />{left.text}
                                </span>
                              </div>
                              {canLocate && (
                                <p className="flex items-start gap-1.5 text-sm text-stone-600 mt-2">
                                  <MapPin size={15} className="text-emerald-700 mt-0.5 shrink-0" />
                                  <span className="line-clamp-2">{addr || "Finding address…"}</span>
                                </p>
                              )}
                {(d.donor?.name || d.donor?.phone) && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-stone-600">
                                  {d.donor?.name && <span>Donated by {d.donor.name}</span>}
                                  {d.donor?.phone && (
                                    <a
                                      href={`tel:${d.donor.phone}`}
                                      className="flex items-center gap-1.5 font-medium text-emerald-800 hover:underline"
                                    >
                                      <Phone size={14} />
                                      {d.donor.phone}
                                    </a>
                                  )}
                                </div>
                              )}

                              <div className="flex flex-wrap gap-2 mt-4">
                                {d.status === "Available" && (
                                  <button
                                    onClick={() => requestDonation(d._id)}
                                    disabled={actionId === d._id}
                                    className="bg-[#1F6B4A] hover:bg-[#185A3E] text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-60"
                                  >
                                    {actionId === d._id ? "Sending request…" : "Request donation"}
                                  </button>
                                )}
                                {d.status === "Claimed" && mine && (
                                  <button
                                    onClick={() => confirmPickup(d._id)}
                                    disabled={actionId === d._id}
                                    className="bg-[#E8A317] hover:bg-[#D19211] text-[#14261E] text-sm font-semibold px-4 py-2 rounded-lg disabled:opacity-60"
                                  >
                                    {actionId === d._id ? "Confirming…" : "Confirm pickup"}
                                  </button>
                                )}
                                {canLocate && (
                                  <button
                                    onClick={() => setSelectedId(d._id)}
                                    className="flex items-center gap-1.5 text-sm font-medium text-emerald-800 px-3 py-2 rounded-lg hover:bg-emerald-50"
                                  >
                                    <Navigation size={15} /> Show on map
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}

            {tab === "claims" && (
              <div className="bg-white ring-1 ring-stone-200 rounded-2xl overflow-hidden">
                {claims.length === 0 ? (
                  <p className="p-8 text-center text-sm text-stone-500">You haven't requested any donations yet. Request one from the Available tab.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-stone-50 text-stone-600">
                        <tr>
                          <th className="px-4 py-3 font-medium">Donation</th>
                          <th className="px-4 py-3 font-medium">Donor</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.map((c) => (
                          <tr key={c._id} className="border-t border-stone-100">
                            <td className="px-4 py-3 font-medium">{c.title || "Food donation"}</td>
                            <td className="px-4 py-3">
                              {c.donor?.name || "—"}
                              {c.donor?.phone && (
                                <a
                                  href={`tel:${c.donor.phone}`}
                                  className="flex items-center gap-1.5 text-emerald-800 hover:underline mt-0.5"
                                >
                                  <Phone size={13} />
                                  {c.donor.phone}
                                </a>
                              )}
                            </td>
                            <td className="px-4 py-3"><Badge status={c.status} /></td>
                            <td className="px-4 py-3">
                              {c.status === "Claimed" ? (
                                <button
                                  onClick={() => confirmPickup(c._id)}
                                  disabled={actionId === c._id}
                                  className="bg-[#E8A317] text-[#14261E] font-semibold px-3 py-1.5 rounded-lg disabled:opacity-60"
                                >
                                  {actionId === c._id ? "Confirming…" : "Confirm pickup"}
                                </button>
                              ) : (
                                <span className="text-stone-500">
                                  {c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : "—"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Map panel */}
          <aside className="order-1 lg:order-2 lg:sticky lg:top-[88px]">
            <div className="bg-white ring-1 ring-stone-200 rounded-2xl overflow-hidden">
              {position ? (
                <div className="relative">
                  <MapContainer
                    center={[position.latitude, position.longitude]}
                    zoom={13}
                    scrollWheelZoom
                    style={{ height: "min(70vh, 640px)", minHeight: 320, width: "100%" }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <FlyTo target={flyTarget} />
                    <Marker position={[position.latitude, position.longitude]}>
                      <Popup>
                        <strong>Your NGO location</strong>
                        {address && (<><br />{address}</>)}
                      </Popup>
                    </Marker>
                    <Circle
                      center={[position.latitude, position.longitude]}
                      radius={5000}
                      pathOptions={{ color: "#1F6B4A", weight: 1.5, fillOpacity: 0.06 }}
                    />
                    {filteredDonations.map((d) => {
                      const c = d.location?.coordinates;
                      if (!c || c.length !== 2) return null;
                      return (
                        <Marker
                          key={d._id}
                          position={[c[1], c[0]]}
                          icon={d._id === selectedId ? activeIcon : normalIcon}
                          eventHandlers={{ click: () => setSelectedId(d._id) }}
                        >
                          <Popup>
                            <strong>{d.title}</strong>
                            <br />
                            Quantity: {d.quantity}
                            <br />
                            {d.foodType === "veg" ? "Vegetarian" : "Non-vegetarian"}
                            {d.donor?.phone && (<><br />Phone: {d.donor.phone}</>)}
                            {(d.address || donationAddresses[d._id]) && (
                              <><br />{d.address || donationAddresses[d._id]}</>
                            )}
                          </Popup>
                        </Marker>
                      );
                    })}
                  </MapContainer>

                  <button
                    onClick={captureLocation}
                    disabled={locationLoading}
                    className="absolute bottom-4 left-4 z-[500] flex items-center gap-2 bg-white shadow-lg ring-1 ring-black/10 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-50 disabled:opacity-60"
                  >
                    <MapPin size={16} className="text-emerald-700" />
                    {locationLoading ? "Getting location…" : "Update location"}
                  </button>
                </div>
              ) : (
                <div className="h-80 flex flex-col items-center justify-center gap-3 text-center px-6">
                  <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <MapPin />
                  </div>
                  <p className="font-semibold">Location needed</p>
                  <p className="text-sm text-stone-500 max-w-xs">We use it to find food within 5 km of your NGO.</p>
                  <button
                    onClick={captureLocation}
                    disabled={locationLoading}
                    className="bg-[#1F6B4A] text-white px-5 py-2.5 rounded-xl font-medium disabled:opacity-60"
                  >
                    {locationLoading ? "Getting location…" : "Enable location"}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}