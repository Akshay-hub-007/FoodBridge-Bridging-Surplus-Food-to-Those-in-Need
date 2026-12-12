import { useEffect, useState } from "react";
import {
  Plus, MapPin, Package, Clock, Trash2, Pencil, LogOut, Leaf, Drumstick,
  ImagePlus, RefreshCw, Search, Crosshair, X, Phone, Mail, Check,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const initialForm = { title: "", description: "", quantity: "", foodType: "veg", expiresAt: "" };

const getDonations = (data) => (Array.isArray(data) ? data : data?.donations || []);

/* ---------- Geocoding (OpenStreetMap Nominatim) ---------- */
const NOMINATIM = "https://nominatim.openstreetmap.org";

// Place name -> coordinates
async function getCoordinates(locationName) {
  const url = `${NOMINATIM}/search?format=json&limit=1&q=${encodeURIComponent(locationName)}`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Location search failed");

  const data = await response.json();
  if (!data.length) throw new Error("Location not found");

  return {
    latitude: parseFloat(data[0].lat),
    longitude: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
}

// Coordinates -> readable address (best effort)
async function getAddress(lat, lng) {
  const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&zoom=18&lat=${lat}&lon=${lng}`);
  if (!res.ok) throw new Error("Address lookup failed");
  const data = await res.json();
  return data.display_name || "";
}

const STATUS = {
  Available: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Claim Requested": "bg-amber-50 text-amber-800 ring-amber-200",
  Claimed: "bg-sky-50 text-sky-800 ring-sky-200",
  "Picked up": "bg-violet-50 text-violet-800 ring-violet-200",
  Expired: "bg-stone-100 text-stone-600 ring-stone-200",
  Cancelled: "bg-red-50 text-red-700 ring-red-200",
};

const input =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#1F6B4A] focus:ring-2 focus:ring-[#1F6B4A]/20";
const label = "mb-1.5 block text-sm font-medium text-stone-700";

export default function DonorDashboard() {
  const { user, logout } = useAuth();

  const [donations, setDonations] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null); // { latitude, longitude, address }
  const [placeQuery, setPlaceQuery] = useState("");
  const [locating, setLocating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [detailsLoadingId, setDetailsLoadingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchDonations = async () => {
    try {
      setFetching(true);
      const { data } = await api.get("/donations/my");
      setDonations(getDonations(data));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load your donations.");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 5000);
    return () => clearTimeout(t);
  }, [success]);

  const handleFormChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleEditChange = (e) => setEditForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  /* ---------- Location: current position ---------- */
  const useCurrentLocation = () => {
    setError("");
    setSuccess("");

    if (!navigator.geolocation) {
      setError("Your browser does not support location access. Search for a place instead.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const point = { latitude: coords.latitude, longitude: coords.longitude, address: "" };
        setLocation(point);
        setLocating(false);
        try {
          const address = await getAddress(point.latitude, point.longitude);
          setLocation((prev) => (prev ? { ...prev, address } : prev));
        } catch {
          /* address is optional */
        }
      },
      () => {
        setLocating(false);
        setError("Couldn't get your location. Allow location access, or search for a place instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  /* ---------- Location: search by place name ---------- */
  const searchPlace = async () => {
    const q = placeQuery.trim();
    if (!q) {
      setError("Type an area, street or landmark to search.");
      return;
    }
    setError("");
    setSuccess("");
    setLocating(true);
    try {
      const { latitude, longitude, displayName } = await getCoordinates(q);
      setLocation({ latitude, longitude, address: displayName });
    } catch (err) {
      setError(
        err.message === "Location not found"
          ? "No match found. Try adding the city or state, for example “Main Road, Tenali”."
          : "Place search failed. Check your connection and try again."
      );
    } finally {
      setLocating(false);
    }
  };

  /* ---------- Create ---------- */
  const handleCreateDonation = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!location) return setError("Set a pickup location: use your current location or search for a place.");
    if (!image) return setError("Add a photo of the food.");

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("quantity", form.quantity);
      formData.append("foodType", form.foodType);
      formData.append("expiresAt", new Date(form.expiresAt).toISOString());
      formData.append("longitude", location.longitude);
      formData.append("latitude", location.latitude);
      if (location.address) formData.append("address", location.address);
      formData.append("image", image);

      await api.post("/donations", formData, { headers: { "Content-Type": "multipart/form-data" } });

      setForm(initialForm);
      setImage(null);
      setLocation(null);
      setPlaceQuery("");
      const fileInput = document.getElementById("donation-image");
      if (fileInput) fileInput.value = "";
      setSuccess("Your food donation has been posted.");
      await fetchDonations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the donation.");
    } finally {
      setLoading(false);
    }
  };

  /* ---------- Edit / delete / claim decision ---------- */
  const startEditing = (d) => {
    setEditingId(d._id);
    setEditForm({
      title: d.title || "",
      description: d.description || "",
      quantity: d.quantity || "",
      foodType: d.foodType || "veg",
      expiresAt: d.expiresAt ? new Date(d.expiresAt).toISOString().slice(0, 16) : "",
    });
    setError("");
    setSuccess("");
  };

  const saveEdit = async (id) => {
    setError("");
    setSuccess("");
    try {
      setLoading(true);
      await api.put(`/donations/${id}`, {
        ...editForm,
        quantity: Number(editForm.quantity),
        expiresAt: new Date(editForm.expiresAt).toISOString(),
      });
      setEditingId(null);
      setSuccess("Donation updated.");
      await fetchDonations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update the donation.");
    } finally {
      setLoading(false);
    }
  };

  const deleteDonation = async (id) => {
    if (!window.confirm("Delete this donation? This can't be undone.")) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/donations/${id}`);
      setDonations((prev) => prev.filter((i) => i._id !== id));
      setSuccess("Donation deleted.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the donation.");
    }
  };

  const cancelDonation = async (id) => {
    if (!window.confirm("Cancel this donation? It will no longer be available to NGOs.")) return;

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.patch(`/donations/${id}/cancel`);
      setSuccess("Donation cancelled.");
      await fetchDonations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel the donation.");
    } finally {
      setLoading(false);
    }
  };

  const viewDonationDetails = async (id) => {
    setError("");
    setDetailsLoadingId(id);
    try {
      const { data } = await api.get(`/donations/${id}`);
      setSelectedDonation(data.donation || data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load donation details.");
    } finally {
      setDetailsLoadingId(null);
    }
  };

  const handleClaimDecision = async (donationId, decision) => {
    const message =
      decision === "approve"
        ? "Approve this NGO's request for your food?"
        : "Reject this NGO's request? The food becomes available again.";
    if (!window.confirm(message)) return;

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.patch(`/donations/${donationId}/claim/decision`, { decision });
      setSuccess(decision === "approve" ? "Request approved." : "Request rejected. The food is available again.");
      await fetchDonations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to process the request.");
    } finally {
      setLoading(false);
    }
  };

  const counts = {
    active: donations.filter((d) => ["Available", "Claim Requested", "Claimed"].includes(d.status)).length,
    requests: donations.filter((d) => d.status === "Claim Requested").length,
    done: donations.filter((d) => d.status === "Picked up").length,
  };

  return (
    <div className="min-h-screen bg-[#F3F6F2] text-[#14261E]">
      <header className="sticky top-0 z-30 bg-[#14261E] text-white">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8A317] text-[#14261E]"><Leaf size={20} /></div>
            <div className="leading-tight">
              <p className="text-lg font-bold tracking-tight">FoodBridge</p>
              <p className="text-xs text-emerald-200/80">Donor dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-emerald-100 sm:block">{user?.name}</span>
            <button onClick={logout} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/10">
              <LogOut size={16} /> <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your donations</h1>
            <p className="mt-1 text-stone-600">Post surplus food and approve the NGOs that want to collect it.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              ["Active", counts.active, "text-emerald-700"],
              ["Needs your reply", counts.requests, "text-amber-600"],
              ["Picked up", counts.done, "text-violet-600"],
            ].map(([l, v, c]) => (
              <div key={l} className="rounded-xl bg-white px-4 py-2.5 ring-1 ring-stone-200">
                <p className={`text-xl font-bold ${c}`}>{v}</p>
                <p className="text-xs text-stone-500">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3" aria-live="polite">
          {error && (
            <div className="flex items-start justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
          {success && (
            <div className="flex items-start justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <span>{success}</span>
              <button onClick={() => setSuccess("")} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          {/* Post form */}
          <section className="rounded-2xl bg-white p-6 ring-1 ring-stone-200 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-[#1F6B4A]"><Plus size={20} /></div>
              <h2 className="text-lg font-bold">Post a food donation</h2>
            </div>

            <form onSubmit={handleCreateDonation} className="space-y-4">
              <div>
                <label className={label}>Food title</label>
                <input name="title" value={form.title} onChange={handleFormChange} placeholder="Example: Vegetable meals" className={input} required maxLength={100} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label}>Quantity</label>
                  <input type="number" name="quantity" value={form.quantity} onChange={handleFormChange} placeholder="Meals" className={input} min="1" required />
                </div>
                <div>
                  <label className={label}>Food type</label>
                  <select name="foodType" value={form.foodType} onChange={handleFormChange} className={input}>
                    <option value="veg">Vegetarian</option>
                    <option value="non-veg">Non-vegetarian</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={label}>Pickup deadline</label>
                <input type="datetime-local" name="expiresAt" value={form.expiresAt} onChange={handleFormChange} min={new Date().toISOString().slice(0, 16)} className={input} required />
              </div>

              <div>
                <label className={label}>Description</label>
                <textarea name="description" value={form.description} onChange={handleFormChange} placeholder="Packaging, allergens, pickup instructions…" rows="3" className={input} />
              </div>

              {/* Pickup location */}
              <div className="rounded-xl bg-[#F3F6F2] p-4 ring-1 ring-stone-200">
                <p className="mb-3 text-sm font-medium text-stone-700">Pickup location</p>

                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={locating}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1F6B4A] bg-white px-4 py-2.5 text-sm font-medium text-[#1F6B4A] hover:bg-emerald-50 disabled:opacity-60"
                >
                  <Crosshair size={16} />
                  {locating ? "Finding location…" : "Use my current location"}
                </button>

                <div className="my-3 flex items-center gap-3 text-xs text-stone-400">
                  <span className="h-px flex-1 bg-stone-300" /> or search <span className="h-px flex-1 bg-stone-300" />
                </div>

                <div className="flex gap-2">
                  <input
                    value={placeQuery}
                    onChange={(e) => setPlaceQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        searchPlace();
                      }
                    }}
                    placeholder="Area, street or landmark"
                    className={input}
                  />
                  <button
                    type="button"
                    onClick={searchPlace}
                    disabled={locating}
                    aria-label="Search place"
                    className="flex shrink-0 items-center gap-2 rounded-xl bg-[#14261E] px-4 text-sm font-medium text-white disabled:opacity-60"
                  >
                    <Search size={16} /> Find
                  </button>
                </div>

                {location && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-white p-3 text-sm ring-1 ring-emerald-200">
                    <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-emerald-900">Pickup location set</p>
                      <p className="mt-0.5 line-clamp-2 text-stone-600">{location.address || "Looking up address…"}</p>
                      <p className="mt-0.5 text-xs text-stone-400">{location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</p>
                    </div>
                    <button type="button" onClick={() => setLocation(null)} aria-label="Clear location" className="text-stone-400 hover:text-stone-700"><X size={16} /></button>
                  </div>
                )}
              </div>

              <div>
                <label className={label}>Food photo</label>
                <label htmlFor="donation-image" className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-stone-300 p-5 hover:border-[#1F6B4A]">
                  <ImagePlus className="text-[#1F6B4A]" size={22} />
                  <span className="truncate text-sm text-stone-600">{image ? image.name : "Choose a photo"}</span>
                </label>
                <input id="donation-image" type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} className="sr-only" required />
              </div>

              <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#1F6B4A] py-3 font-semibold text-white hover:bg-[#185A3E] disabled:opacity-60">
                {loading ? "Posting…" : "Post donation"}
              </button>
            </form>
          </section>

          {/* My donations */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">My donations</h2>
              <button onClick={fetchDonations} className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium ring-1 ring-stone-200 hover:bg-stone-50">
                <RefreshCw size={16} className={fetching ? "animate-spin" : ""} /> Refresh
              </button>
            </div>

            {fetching ? (
              <div className="space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />)}</div>
            ) : donations.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-stone-200">
                <Package size={36} className="mx-auto text-stone-300" />
                <p className="mt-4 font-semibold">No donations yet</p>
                <p className="mt-1 text-sm text-stone-500">Fill in the form to post your first donation. Nearby NGOs are alerted instantly.</p>
              </div>
            ) : (
              <ul className="grid gap-4 xl:grid-cols-2">
                {donations.map((d) => (
                  <li key={d._id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
                    {d.image && <img src={d.image} alt={d.title} className="h-40 w-full object-cover" />}
                    <div className="p-5">
                      {editingId === d._id ? (
                        <div className="space-y-3">
                          <input name="title" value={editForm.title} onChange={handleEditChange} className={input} placeholder="Food title" />
                          <div className="grid grid-cols-2 gap-3">
                            <input type="number" name="quantity" value={editForm.quantity} onChange={handleEditChange} className={input} min="1" />
                            <select name="foodType" value={editForm.foodType} onChange={handleEditChange} className={input}>
                              <option value="veg">Vegetarian</option>
                              <option value="non-veg">Non-vegetarian</option>
                            </select>
                          </div>
                          <textarea name="description" value={editForm.description} onChange={handleEditChange} className={input} rows="2" />
                          <input type="datetime-local" name="expiresAt" value={editForm.expiresAt} onChange={handleEditChange} className={input} />
                          <div className="flex gap-2">
                            <button onClick={() => saveEdit(d._id)} disabled={loading} className="flex-1 rounded-lg bg-[#1F6B4A] py-2 text-sm font-medium text-white disabled:opacity-60">Save changes</button>
                            <button onClick={() => setEditingId(null)} className="flex-1 rounded-lg bg-stone-100 py-2 text-sm font-medium text-stone-700">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-lg font-semibold leading-snug">{d.title}</h3>
                            <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${STATUS[d.status] || "bg-stone-100 text-stone-700 ring-stone-200"}`}>{d.status}</span>
                          </div>

                          {d.status === "Claim Requested" && (
                            <div className="mt-4 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
                              <p className="font-semibold text-amber-900">{d.claimedBy?.name || "An NGO"} wants this food</p>
                              <div className="mt-2 space-y-1 text-sm text-stone-700">
                                {d.claimedBy?.email && <p className="flex items-center gap-2"><Mail size={14} />{d.claimedBy.email}</p>}
                                {d.claimedBy?.phone && (
                                  <a href={`tel:${d.claimedBy.phone}`} className="flex items-center gap-2 font-medium text-emerald-800 hover:underline"><Phone size={14} />{d.claimedBy.phone}</a>
                                )}
                              </div>
                              <div className="mt-4 flex gap-3">
                                <button onClick={() => handleClaimDecision(d._id, "approve")} disabled={loading} className="flex-1 rounded-lg bg-[#1F6B4A] py-2 text-sm font-medium text-white disabled:opacity-60">Approve</button>
                                <button onClick={() => handleClaimDecision(d._id, "reject")} disabled={loading} className="flex-1 rounded-lg bg-white py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-60">Reject</button>
                              </div>
                            </div>
                          )}

                          <p className="mt-2 line-clamp-2 text-sm text-stone-500">{d.description || "No description provided."}</p>

                          <div className="mt-4 space-y-1.5 text-sm text-stone-700">
                            <p className="flex items-center gap-2"><Package size={15} className="text-stone-400" />{d.quantity} meals</p>
                            <p className="flex items-center gap-2">
                              {d.foodType === "veg" ? <><Leaf size={15} className="text-emerald-600" />Vegetarian</> : <><Drumstick size={15} className="text-red-500" />Non-vegetarian</>}
                            </p>
                            <p className="flex items-center gap-2"><Clock size={15} className="text-stone-400" />Pickup by {new Date(d.expiresAt).toLocaleString()}</p>
                            {d.address && <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-emerald-700" /><span className="line-clamp-2">{d.address}</span></p>}
                          </div>

                          {d.status === "Available" && (
                            <div className="mt-5 flex gap-2">
                              <button onClick={() => startEditing(d)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-stone-100 py-2 text-sm font-medium hover:bg-stone-200"><Pencil size={15} />Edit</button>
                              <button onClick={() => deleteDonation(d._id)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-50 py-2 text-sm font-medium text-red-700 hover:bg-red-100"><Trash2 size={15} />Delete</button>
                            </div>
                          )}
                          {["Available", "Claim Requested"].includes(d.status) && (
                            <button
                              onClick={() => cancelDonation(d._id)}
                              disabled={loading}
                              className="mt-2 w-full rounded-lg border border-red-200 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                            >
                              Cancel donation
                            </button>
                          )}
                          <button
                            onClick={() => viewDonationDetails(d._id)}
                            disabled={detailsLoadingId === d._id}
                            className="mt-2 w-full rounded-lg border border-stone-200 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60"
                          >
                            {detailsLoadingId === d._id ? "Loading details…" : "View details"}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="donation-details-title">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Donation details</p>
                <h2 id="donation-details-title" className="mt-1 text-xl font-bold">{selectedDonation.title}</h2>
              </div>
              <button onClick={() => setSelectedDonation(null)} aria-label="Close donation details" className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700">
                <X size={20} />
              </button>
            </div>
            {selectedDonation.image && <img src={selectedDonation.image} alt={selectedDonation.title} className="mt-4 h-52 w-full rounded-xl object-cover" />}
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-stone-500">Status</dt><dd className="mt-1 font-semibold">{selectedDonation.status}</dd></div>
              <div><dt className="text-stone-500">Quantity</dt><dd className="mt-1 font-semibold">{selectedDonation.quantity} meals</dd></div>
              <div><dt className="text-stone-500">Food type</dt><dd className="mt-1 font-semibold">{selectedDonation.foodType === "veg" ? "Vegetarian" : "Non-vegetarian"}</dd></div>
              <div><dt className="text-stone-500">Pickup by</dt><dd className="mt-1 font-semibold">{new Date(selectedDonation.expiresAt).toLocaleString()}</dd></div>
            </dl>
            <p className="mt-5 text-sm text-stone-600">{selectedDonation.description || "No description provided."}</p>
            {selectedDonation.address && <p className="mt-3 flex items-start gap-2 text-sm text-stone-600"><MapPin size={16} className="mt-0.5 shrink-0 text-emerald-700" />{selectedDonation.address}</p>}
          </div>
        </div>
      )}
    </div>
  );
}