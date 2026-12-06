import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
  FaUsers,
  FaCalendarAlt,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaClipboardList,
  FaMapMarkerAlt,
  FaTags,
  FaTrophy,
  FaDownload,
  FaTimes
} from "react-icons/fa";

import Navbar from "../../components/Navbar";
import {
  getApprovedEvents,
  getRejectedEvents,
  getDashboardAnalytics,
  getAdminReports,
  getPendingEvents,
  approveEvent,
  rejectEvent
} from "../../services/adminService";

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [approvedEvents, setApprovedEvents] = useState([]);
  const [rejectedEvents, setRejectedEvents] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [reportAction, setReportAction] = useState("");

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, pendingRes, approvedRes, rejectedRes, reportsRes] = await Promise.all([
        getDashboardAnalytics(),
        getPendingEvents(),
        getApprovedEvents(),
        getRejectedEvents(),
        getAdminReports()
      ]);

      setAnalytics(analyticsRes.data);
      setPendingEvents(pendingRes.data);
      setApprovedEvents(approvedRes.data);
      setRejectedEvents(rejectedRes.data);
      setReportData(reportsRes.data);
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Failed to load dashboard",
        text: "Please refresh the page"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (eventId) => {
    try {
      await approveEvent(eventId);
      Swal.fire({
        icon: "success",
        title: "Event Approved"
      });
      loadAllData();
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Failed to approve event"
      });
    }
  };

  const handleReject = async (eventId) => {
    const { value: reason, isConfirmed } = await Swal.fire({
      title: "Reject event",
      text: "The organizer will receive this reason by email.",
      input: "textarea",
      inputPlaceholder: "Reason for rejection",
      inputAttributes: {
        "aria-label": "Reason for rejection"
      },
      inputValidator: (value) => {
        if (!value?.trim()) {
          return "A rejection reason is required.";
        }
      },
      showCancelButton: true,
      confirmButtonText: "Reject event",
      confirmButtonColor: "#dc3545"
    });

    if (!isConfirmed) return;

    try {
      await rejectEvent(eventId, { reason: reason.trim() });
      Swal.fire({
        icon: "success",
        title: "Event Rejected"
      });
      loadAllData();
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Failed to reject event"
      });
    }
  };

  const exportAllReports = async () => {
    setReportAction("exporting");
    try {
      const reports = reportData;
      const rows = [
        ["Report type", "ID", "Name", "Email", "Mobile", "City", "Event", "Category", "Event date", "Registration date", "Status", "Role", "Active", "Rejection reason"],
        ...reports.users.map((user) => [
          "User", user.id, user.name, user.email, user.mobile, user.city,
          "", "", "", user.createdAt, "", user.role,
          user.active ? "Yes" : "No", ""
        ]),
        ...reports.events.map((event) => [
          "Event", event.id, event.organizer, "", "", event.city,
          event.title, event.category, event.eventDate, "", event.status,
          "", "", event.rejectionReason
        ]),
        ...reports.registrations.map((registration) => [
          "Registration", registration.registrationId,
          registration.volunteerName, registration.volunteerEmail, "",
          registration.city, registration.eventTitle, "",
          registration.eventDate, registration.registrationDate,
          registration.registrationStatus, "", "", ""
        ])
      ];
      const csv = rows.map((row) => row.map((value) => {
        let text = value == null ? "" : String(value);
        if (/^[\t\r ]*[=+\-@]/.test(text)) {
          text = `'${text}`;
        }
        return `"${text.replaceAll('"', '""')}"`;
      }).join(",")).join("\r\n");
      const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8"
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `volunteerconnect-reports-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Unable to export reports",
        text: error.response?.data?.message || "Please try again."
      });
    } finally {
      setReportAction("");
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container py-5 text-center">
          <p>Loading dashboard...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container py-5">
        {/* Header */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <h2 className="mb-0">Admin Dashboard</h2>
          <button
            type="button"
            className="btn btn-outline-success d-inline-flex align-items-center gap-2"
            onClick={exportAllReports}
            disabled={Boolean(reportAction)}
          >
            <FaDownload aria-hidden="true" />
            {reportAction === "exporting" ? "Preparing CSV..." : "Export all reports (CSV)"}
          </button>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="row admin-dashboard-stat-grid mb-4">
            <div className="col-md-3 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Total Users</h6>
                    <h3 className="mb-0">{analytics.totalUsers}</h3>
                  </div>
                  <FaUsers size={35} color="#0d6efd" />
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Total Events</h6>
                    <h3 className="mb-0">{analytics.totalEvents}</h3>
                  </div>
                  <FaCalendarAlt size={35} color="#6f42c1" />
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Total Registrations</h6>
                    <h3 className="mb-0">{analytics.totalRegistrations}</h3>
                  </div>
                  <FaClipboardList size={35} color="#20c997" />
                </div>
              </div>
            </div>

            <div className="col-md-3 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Most Active City</h6>
                    <h4 className="mb-0">{analytics.mostActiveCity}</h4>
                  </div>
                  <FaMapMarkerAlt size={35} color="#0dcaf0" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Event Status Summary */}
        {analytics && (
          <div className="row mb-4">
            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Pending Events</h6>
                    <h3 className="mb-0 text-warning">{analytics.pendingEvents}</h3>
                  </div>
                  <FaClock size={35} color="#ffc107" />
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Approved Events</h6>
                    <h3 className="mb-0 text-success">{analytics.approvedEvents}</h3>
                  </div>
                  <FaCheckCircle size={35} color="#198754" />
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Rejected Events</h6>
                    <h3 className="mb-0 text-danger">{analytics.rejectedEvents}</h3>
                  </div>
                  <FaTimesCircle size={35} color="#dc3545" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Insights */}
        {analytics && (
          <div className="row mb-4">
            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Most Popular Category</h6>
                    <h4 className="mb-0">{analytics.mostPopularCategory}</h4>
                  </div>
                  <FaTags size={35} color="#fd7e14" />
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="text-muted mb-1">Most Popular Event</h6>
                    <h4 className="mb-0">{analytics.mostPopularEvent}</h4>
                  </div>
                  <FaTrophy size={35} color="#ffc107" />
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card shadow-sm border-0 p-3 h-100">
                <div>
                  <h6 className="text-muted mb-1">Quick Stats</h6>
                  <div className="small">
                    <div className="mb-2">
                      <strong>Users:</strong> {reportData?.users?.length || 0}
                    </div>
                    <div>
                      <strong>Events:</strong> {reportData?.events?.length || 0}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-header bg-light border-bottom">
            <ul className="nav nav-tabs card-header-tabs mb-0" role="tablist">
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "pending" ? "active" : ""}`}
                  onClick={() => setActiveTab("pending")}
                  type="button"
                  role="tab"
                >
                  <FaClock className="me-2" />
                  Pending Events ({pendingEvents.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "approved" ? "active" : ""}`}
                  onClick={() => setActiveTab("approved")}
                  type="button"
                  role="tab"
                >
                  <FaCheckCircle className="me-2" />
                  Approved Events ({approvedEvents.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "rejected" ? "active" : ""}`}
                  onClick={() => setActiveTab("rejected")}
                  type="button"
                  role="tab"
                >
                  <FaTimesCircle className="me-2" />
                  Rejected Events ({rejectedEvents.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "users" ? "active" : ""}`}
                  onClick={() => setActiveTab("users")}
                  type="button"
                  role="tab"
                >
                  <FaUsers className="me-2" />
                  Users ({reportData?.users?.length || 0})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === "registrations" ? "active" : ""}`}
                  onClick={() => setActiveTab("registrations")}
                  type="button"
                  role="tab"
                >
                  <FaClipboardList className="me-2" />
                  Registrations ({reportData?.registrations?.length || 0})
                </button>
              </li>
            </ul>
          </div>

          <div className="card-body p-4">
            {/* Pending Events Tab */}
            {activeTab === "pending" && (
              <div>
                <h5 className="mb-3">Pending Events</h5>
                {pendingEvents.length === 0 ? (
                  <p className="text-center text-muted py-4">No pending events</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-sm">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>City</th>
                          <th>Category</th>
                          <th>Date</th>
                          <th>Organizer</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingEvents.map((event) => (
                          <tr key={event.id}>
                            <td>{event.title}</td>
                            <td>{event.city}</td>
                            <td>{event.category}</td>
                            <td>{event.eventDate}</td>
                            <td>{event.organizer || "N/A"}</td>
                            <td>
                              <button
                                onClick={() => handleApprove(event.id)}
                                className="btn btn-success btn-sm me-2"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(event.id)}
                                className="btn btn-danger btn-sm"
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Approved Events Tab */}
            {activeTab === "approved" && (
              <div>
                <h5 className="mb-3">Approved Events</h5>
                {approvedEvents.length === 0 ? (
                  <p className="text-center text-muted py-4">No approved events</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-sm">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>City</th>
                          <th>Category</th>
                          <th>Date</th>
                          <th>Organizer</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {approvedEvents.map((event) => (
                          <tr key={event.id}>
                            <td>{event.title}</td>
                            <td>{event.city}</td>
                            <td>{event.category}</td>
                            <td>{event.eventDate}</td>
                            <td>{event.organizer || "N/A"}</td>
                            <td>
                              <span className="badge bg-success">APPROVED</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Rejected Events Tab */}
            {activeTab === "rejected" && (
              <div>
                <h5 className="mb-3">Rejected Events</h5>
                {rejectedEvents.length === 0 ? (
                  <p className="text-center text-muted py-4">No rejected events</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-sm">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>City</th>
                          <th>Category</th>
                          <th>Date</th>
                          <th>Organizer</th>
                          <th>Rejection Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rejectedEvents.map((event) => (
                          <tr key={event.id}>
                            <td>{event.title}</td>
                            <td>{event.city}</td>
                            <td>{event.category}</td>
                            <td>{event.eventDate}</td>
                            <td>{event.organizer || "N/A"}</td>
                            <td className="text-danger">{event.rejectionReason || "N/A"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Users Tab */}
            {activeTab === "users" && reportData && (
              <div>
                <h5 className="mb-3">All Users</h5>
                {reportData.users.length === 0 ? (
                  <p className="text-center text-muted py-4">No users found</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-sm">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Mobile</th>
                          <th>City</th>
                          <th>Role</th>
                          <th>Active</th>
                          <th>Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.users.map((user) => (
                          <tr key={user.id}>
                            <td>{user.name}</td>
                            <td>{user.email}</td>
                            <td>{user.mobile || "-"}</td>
                            <td>{user.city || "-"}</td>
                            <td>
                              <span className={`badge ${user.role === "ADMIN" ? "bg-danger" : "bg-primary"}`}>
                                {user.role}
                              </span>
                            </td>
                            <td>{user.active ? "Yes" : "No"}</td>
                            <td>{user.createdAt?.slice(0, 10) || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Registrations Tab */}
            {activeTab === "registrations" && reportData && (
              <div>
                <h5 className="mb-3">Volunteer Registrations</h5>
                {reportData.registrations.length === 0 ? (
                  <p className="text-center text-muted py-4">No registrations found</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-sm">
                      <thead>
                        <tr>
                          <th>Volunteer</th>
                          <th>Email</th>
                          <th>Event</th>
                          <th>City</th>
                          <th>Event Date</th>
                          <th>Registration Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.registrations.map((registration) => (
                          <tr key={registration.registrationId}>
                            <td>{registration.volunteerName}</td>
                            <td>{registration.volunteerEmail}</td>
                            <td>{registration.eventTitle}</td>
                            <td>{registration.city}</td>
                            <td>{registration.eventDate}</td>
                            <td>{registration.registrationDate?.slice(0, 10) || "-"}</td>
                            <td>
                              <span className={`badge ${
                                registration.registrationStatus === "CONFIRMED" ? "bg-success" :
                                registration.registrationStatus === "PENDING" ? "bg-warning text-dark" :
                                "bg-danger"
                              }`}>
                                {registration.registrationStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
