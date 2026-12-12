
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Utensils,
  Heart,
  Clock,
  CheckCircle,
  XCircle,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [stats, setStats] = useState(null);
  const [pendingNGOs, setPendingNGOs] = useState([]);
  const [topDonors, setTopDonors] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allDonations, setAllDonations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [rejectingNGO, setRejectingNGO] = useState(null);
  const [reason, setReason] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/ngos/pending"),
        api.get("/admin/top-donors"),
        api.get("/admin/users"),
        api.get("/admin/donations"),
      ]);

      setStats(results[0].data.stats || results[0].data);
      setPendingNGOs(
        results[1].data.ngos || results[1].data.users || []
      );
      setTopDonors(
        results[2].data.topDonors || results[2].data.donors || []
      );
      setAllUsers(results[3].data.users || []);
      setAllDonations(results[4].data.donations || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load admin dashboard. Check your admin access and API routes."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const approveNGO = async (id) => {
    if (!window.confirm("Approve this NGO registration?")) return;

    setActionId(id);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/admin/ngos/${id}/verify`);

      setSuccess("NGO approved successfully.");
      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to approve NGO."
      );
    } finally {
      setActionId(null);
    }
  };

  const rejectNGO = async () => {
    if (!rejectingNGO) return;

    if (!reason.trim()) {
      setError("Please provide a rejection reason.");
      return;
    }

    setActionId(rejectingNGO._id);
    setError("");
    setSuccess("");

    try {
      await api.patch(
        `/admin/ngos/${rejectingNGO._id}/reject`,
        { reason: reason.trim() }
      );

      setSuccess("NGO registration rejected.");
      setRejectingNGO(null);
      setReason("");
      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to reject NGO."
      );
    } finally {
      setActionId(null);
    }
  };

  const statCards = [
    {
      title: "Total Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      title: "Total NGOs",
      value: stats?.totalNGOs ?? 0,
      icon: Heart,
      color: "text-purple-600 bg-purple-50",
    },
    {
      title: "Total Donations",
      value: stats?.totalDonations ?? 0,
      icon: Utensils,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      title: "Pending NGOs",
      value: stats?.pendingNGOs ?? pendingNGOs.length,
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  const donationStatuses = stats?.donationsByStatus || {};

  const statusEntries = Array.isArray(donationStatuses)
    ? donationStatuses.map((item) => ({
        status: item._id || item.status,
        count: item.count || 0,
      }))
    : Object.entries(donationStatuses).map(([status, count]) => ({
        status,
        count,
      }));

  const inputClass =
    "w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 text-emerald-700 p-3 rounded-xl">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-emerald-700">
                FoodBridge
              </h1>
              <p className="text-sm text-slate-500">Admin Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:block text-sm text-slate-600">
              {user?.name || "Administrator"}
            </span>

            <button
              onClick={logout}
              className="flex items-center gap-2 text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Heading */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-800">
              Admin Overview
            </h2>
            <p className="text-slate-500 mt-2">
              Monitor FoodBridge activities and manage NGO registrations.
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-white border px-4 py-3 rounded-xl hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl">
            {success}
          </div>
        )}

        {loading && !stats ? (
          <div className="text-center py-12 text-slate-500">
            Loading admin dashboard...
          </div>
        ) : (
          <>
            {/* Statistics */}
            <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.title}
                    className="bg-white border rounded-2xl p-5 shadow-sm"
                  >
                    <div className={`w-fit p-3 rounded-xl ${card.color}`}>
                      <Icon size={23} />
                    </div>

                    <p className="text-3xl font-bold text-slate-800 mt-4">
                      {card.value}
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      {card.title}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* NGO Verification */}
            <section className="bg-white border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-5">
                <Clock className="text-amber-600" />
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    NGO Verification Requests
                  </h3>
                  <p className="text-sm text-slate-500">
                    Review and approve new NGO registrations.
                  </p>
                </div>
              </div>

              {pendingNGOs.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle
                    className="mx-auto text-emerald-500"
                    size={38}
                  />
                  <p className="font-semibold mt-3">
                    No pending NGO requests
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    All NGO registrations have been reviewed.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-3">NGO Name</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Phone</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {pendingNGOs.map((ngo) => (
                        <tr key={ngo._id} className="border-t">
                          <td className="p-3 font-semibold">
                            {ngo.name}
                          </td>
                          <td className="p-3">{ngo.email}</td>
                          <td className="p-3">
                            {ngo.phone || "—"}
                          </td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <button
                                onClick={() => approveNGO(ngo._id)}
                                disabled={actionId === ngo._id}
                                className="flex items-center gap-1 bg-emerald-600 text-white px-3 py-2 rounded-lg disabled:opacity-60"
                              >
                                <CheckCircle size={15} />
                                Approve
                              </button>

                              <button
                                onClick={() => {
                                  setRejectingNGO(ngo);
                                  setReason("");
                                  setError("");
                                }}
                                disabled={actionId === ngo._id}
                                className="flex items-center gap-1 bg-red-50 text-red-600 px-3 py-2 rounded-lg"
                              >
                                <XCircle size={15} />
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Donation Statistics */}
            <section className="bg-white border rounded-2xl p-6">
              <h3 className="text-xl font-bold text-slate-800 mb-5">
                Donation Statistics
              </h3>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {statusEntries.map((item) => (
                  <div
                    key={item.status}
                    className="bg-slate-50 rounded-xl p-5"
                  >
                    <p className="text-sm text-slate-500">
                      {item.status}
                    </p>
                    <p className="text-2xl font-bold mt-2">
                      {item.count}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 bg-emerald-50 rounded-xl p-5">
                <p className="text-sm text-emerald-700">
                  Meals saved
                </p>
                <p className="text-3xl font-bold text-emerald-800 mt-1">
                  {stats?.mealsSaved ?? 0}
                </p>
              </div>
            </section>

            {/* Top Donors */}
            <section className="bg-white border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-5">
                <Trophy className="text-amber-500" />
                <h3 className="text-xl font-bold text-slate-800">
                  Top Food Donors
                </h3>
              </div>

              {topDonors.length === 0 ? (
                <p className="text-slate-500 text-sm">
                  No completed donations available yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-3">Rank</th>
                        <th className="p-3">Donor</th>
                        <th className="p-3">Completed Donations</th>
                        <th className="p-3">Meals Shared</th>
                      </tr>
                    </thead>

                    <tbody>
                      {topDonors.map((donor, index) => (
                        <tr key={donor._id || index} className="border-t">
                          <td className="p-3 font-bold">
                            #{index + 1}
                          </td>
                          <td className="p-3">
                            {donor.name || donor.donorName || "Donor"}
                          </td>
                          <td className="p-3">
                            {donor.totalDonations ?? donor.donationCount ?? 0}
                          </td>
                          <td className="p-3">
                            {donor.totalQuantity ?? donor.mealsShared ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Donations */}
            <section className="bg-white border rounded-2xl p-6">
              <h3 className="text-xl font-bold text-slate-800 mb-5">
                All Donations
              </h3>

              {allDonations.length === 0 ? (
                <p className="text-slate-500 text-sm">No donations have been posted yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-3">Donation</th>
                        <th className="p-3">Donor</th>
                        <th className="p-3">NGO</th>
                        <th className="p-3">Quantity</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allDonations.map((donation) => (
                        <tr key={donation._id} className="border-t">
                          <td className="p-3 font-medium">{donation.title}</td>
                          <td className="p-3">{donation.donor?.name || "—"}</td>
                          <td className="p-3">{donation.claimedBy?.name || "—"}</td>
                          <td className="p-3">{donation.quantity} meals</td>
                          <td className="p-3">{donation.status}</td>
                          <td className="p-3">{new Date(donation.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* User Management */}
            <section className="bg-white border rounded-2xl p-6">
              <h3 className="text-xl font-bold text-slate-800 mb-5">
                Registered Users
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Name</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Verification</th>
                    </tr>
                  </thead>

                  <tbody>
                    {allUsers.map((item) => (
                      <tr key={item._id} className="border-t">
                        <td className="p-3 font-medium">{item.name}</td>
                        <td className="p-3">{item.email}</td>
                        <td className="p-3 capitalize">{item.role}</td>
                        <td className="p-3">
                          {item.role !== "ngo"
                            ? "Not applicable"
                            : item.verificationStatus ||
                              (item.verified ? "approved" : "pending")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Reject NGO modal */}
      {rejectingNGO && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-xl font-bold text-slate-800">
              Reject NGO Registration
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Provide a reason for rejecting {rejectingNGO.name}.
            </p>

            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Enter rejection reason..."
              className={`${inputClass} mt-4`}
            />

            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => {
                  setRejectingNGO(null);
                  setReason("");
                }}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700"
              >
                Cancel
              </button>

              <button
                onClick={rejectNGO}
                disabled={!reason.trim() || actionId === rejectingNGO._id}
                className="px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-50"
              >
                {actionId === rejectingNGO._id
                  ? "Rejecting..."
                  : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
