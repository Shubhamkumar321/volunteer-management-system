import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaCompass,
  FaDownload,
  FaMapMarkerAlt,
  FaPlus,
  FaRegCalendarCheck,
  FaUser
} from "react-icons/fa";

import Navbar from "../../components/Navbar";
import { useAuth } from "../../context/AuthContext";
import {
  getMyEvents,
  getMyRegistrations,
  getPublicEvents
} from "../../services/eventService";

const emptySummary = {
  registrations: [],
  events: [],
  opportunities: []
};

const resultData = (result) =>
  result.status === "fulfilled" ? result.value.data : [];

const formatDate = (date) => {
  if (!date) {
    return "Date to be announced";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(`${date}T00:00:00`));
};

const exportToCSV = (data, filename = "dashboard-report.csv") => {
  if (!data || data.length === 0) {
    alert("No data to export");
    return;
  }

  // Get column headers from first object
  const headers = Object.keys(data[0]);
  
  // Create CSV content
  const csvContent = [
    headers.join(","),
    ...data.map(row =>
      headers.map(header => {
        const value = row[header];
        // Handle strings with commas or quotes
        if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(",")
    )
  ].join("\n");

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};

const Dashboard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(emptySummary);
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      getMyRegistrations(),
      getMyEvents(),
      getPublicEvents()
    ]).then((results) => {
      if (!active) {
        return;
      }

      setSummary({
        registrations: resultData(results[0]),
        events: resultData(results[1]),
        opportunities: resultData(results[2])
      });
      setHasLoadError(results.some((result) => result.status === "rejected"));
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const activeRegistrations = summary.registrations.filter(
    (registration) => registration.registrationStatus !== "CANCELLED"
  );
  const approvedEvents = summary.events.filter(
    (event) => event.status === "APPROVED"
  );
  const pendingEvents = summary.events.filter(
    (event) => event.status === "PENDING"
  );
  const sortedOpportunities = [...summary.opportunities].sort((first, second) => {
    const dateOrder = (first.eventDate || "").localeCompare(second.eventDate || "");
    return dateOrder || (first.startTime || "").localeCompare(second.startTime || "");
  });
  const cityMatches = user?.city
    ? sortedOpportunities.filter(
      (event) => event.city?.toLowerCase() === user.city.toLowerCase()
    )
    : [];
  const suggestedEvents = [
    ...cityMatches,
    ...sortedOpportunities.filter((event) => !cityMatches.includes(event))
  ].slice(0, 3);

  const handleExportDashboard = () => {
    const exportData = [
      {
        section: "Dashboard Summary",
        metric: "Active Registrations",
        value: activeRegistrations.length,
        date: new Date().toLocaleDateString()
      },
      {
        section: "Dashboard Summary",
        metric: "Events Created",
        value: summary.events.length,
        date: new Date().toLocaleDateString()
      },
      {
        section: "Dashboard Summary",
        metric: "Approved Events",
        value: approvedEvents.length,
        date: new Date().toLocaleDateString()
      },
      {
        section: "Dashboard Summary",
        metric: "Awaiting Review",
        value: pendingEvents.length,
        date: new Date().toLocaleDateString()
      },
      ...activeRegistrations.map(reg => ({
        section: "Active Registrations",
        eventTitle: reg.eventTitle,
        city: reg.city || "Location to be announced",
        status: reg.registrationStatus,
        date: new Date().toLocaleDateString()
      })),
      ...summary.events.map(event => ({
        section: "Events Created",
        title: event.title,
        city: event.city,
        date: formatDate(event.eventDate),
        status: event.status
      })),
      ...suggestedEvents.map(event => ({
        section: "Upcoming Opportunities",
        title: event.title,
        city: event.city,
        date: formatDate(event.eventDate),
        category: event.category || "General"
      }))
    ];

    const filename = `dashboard-report-${new Date().toISOString().split('T')[0]}.csv`;
    exportToCSV(exportData, filename);
  };

  const stats = [
    {
      label: "Active registrations",
      value: activeRegistrations.length,
      icon: <FaRegCalendarCheck aria-hidden="true" />,
      tone: "green"
    },
    {
      label: "Events created",
      value: summary.events.length,
      icon: <FaCalendarAlt aria-hidden="true" />,
      tone: "blue"
    },
    {
      label: "Approved events",
      value: approvedEvents.length,
      icon: <FaCheckCircle aria-hidden="true" />,
      tone: "gold"
    },
    {
      label: "Awaiting review",
      value: pendingEvents.length,
      icon: <FaClock aria-hidden="true" />,
      tone: "coral"
    }
  ];

  const quickLinks = [
    { to: "/events", label: "Explore events", icon: <FaCompass aria-hidden="true" /> },
    { to: "/create-event", label: "Create an event", icon: <FaPlus aria-hidden="true" /> },
    { to: "/my-registrations", label: "My registrations", icon: <FaRegCalendarCheck aria-hidden="true" /> },
    { to: "/my-events", label: "My events", icon: <FaCalendarAlt aria-hidden="true" /> }
  ];

  return (
    <>
      <Navbar />

      <main className="container user-dashboard">
        <section className="user-dashboard-welcome">
          <div>
            <p className="user-dashboard-eyebrow">Your volunteer space</p>
            <h1>Welcome back, {user?.name || "volunteer"}</h1>
            <p className="user-dashboard-intro">
              Keep track of your commitments and find a new way to help.
            </p>
          </div>
          <div className="user-dashboard-welcome-actions">
            <Link className="user-dashboard-primary" to="/events">
              Find an opportunity <FaArrowRight aria-hidden="true" />
            </Link>
            <button 
              className="user-dashboard-export-btn"
              onClick={handleExportDashboard}
              title="Export dashboard details as CSV"
            >
              <FaDownload aria-hidden="true" /> Export Report
            </button>
          </div>
        </section>

        {hasLoadError && (
          <div className="user-dashboard-alert" role="status">
            Some dashboard information could not be loaded. You can still use the links below.
          </div>
        )}

        <section className="user-dashboard-stats" aria-label="Your activity summary">
          {stats.map((stat) => (
            <article className={`user-dashboard-stat user-dashboard-stat-${stat.tone}`} key={stat.label}>
              <span className="user-dashboard-stat-icon">{stat.icon}</span>
              <div>
                <p>{stat.label}</p>
                <strong>{loading ? "--" : stat.value}</strong>
              </div>
            </article>
          ))}
        </section>

        <nav className="user-dashboard-actions" aria-label="Quick actions">
          {quickLinks.map((action) => (
            <Link to={action.to} key={action.to}>
              <span>{action.icon}</span>
              {action.label}
              <FaArrowRight className="user-dashboard-action-arrow" aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <div className="user-dashboard-content">
          <section className="user-dashboard-section" aria-labelledby="registrations-heading">
            <div className="user-dashboard-section-heading">
              <div>
                <p className="user-dashboard-eyebrow">Your commitments</p>
                <h2 id="registrations-heading">Recent registrations</h2>
              </div>
              <Link to="/my-registrations">View all <FaArrowRight aria-hidden="true" /></Link>
            </div>

            {loading ? (
              <p className="user-dashboard-empty" role="status">Loading your registrations...</p>
            ) : summary.registrations.length === 0 ? (
              <div className="user-dashboard-empty">
                <FaRegCalendarCheck aria-hidden="true" />
                <p>You haven’t joined an event yet.</p>
                <Link to="/events">Explore opportunities</Link>
              </div>
            ) : (
              <div className="user-dashboard-list">
                {summary.registrations.slice(0, 4).map((registration) => (
                  <article className="user-dashboard-list-item" key={registration.registrationId}>
                    <div className="user-dashboard-item-icon"><FaCalendarAlt aria-hidden="true" /></div>
                    <div className="user-dashboard-item-copy">
                      <h3>{registration.eventTitle}</h3>
                      <p>{registration.city || "Location to be announced"}</p>
                    </div>
                    <span className={`user-dashboard-status user-dashboard-status-${registration.registrationStatus?.toLowerCase()}`}>
                      {registration.registrationStatus}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="user-dashboard-section" aria-labelledby="opportunities-heading">
            <div className="user-dashboard-section-heading">
              <div>
                <p className="user-dashboard-eyebrow">Make your next move</p>
                <h2 id="opportunities-heading">Upcoming opportunities</h2>
              </div>
              <Link to="/events">Browse all <FaArrowRight aria-hidden="true" /></Link>
            </div>

            {loading ? (
              <p className="user-dashboard-empty" role="status">Finding upcoming events...</p>
            ) : suggestedEvents.length === 0 ? (
              <div className="user-dashboard-empty">
                <FaCompass aria-hidden="true" />
                <p>No upcoming events are available right now.</p>
                <Link to="/events">Check events</Link>
              </div>
            ) : (
              <div className="user-dashboard-list">
                {suggestedEvents.map((event) => (
                  <article className="user-dashboard-list-item" key={event.id}>
                    <div className="user-dashboard-item-icon user-dashboard-item-icon-blue">
                      <FaMapMarkerAlt aria-hidden="true" />
                    </div>
                    <div className="user-dashboard-item-copy">
                      <h3>{event.title}</h3>
                      <p>{event.city} · {formatDate(event.eventDate)}</p>
                    </div>
                    <Link
                      className="user-dashboard-item-link"
                      to={event.category
                        ? `/events?category=${encodeURIComponent(event.category)}`
                        : "/events"}
                      aria-label={`View ${event.category || "all"} events`}
                    >
                      <FaArrowRight aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="user-dashboard-section user-dashboard-created" aria-labelledby="created-heading">
          <div className="user-dashboard-section-heading">
            <div>
              <p className="user-dashboard-eyebrow">Organizer activity</p>
              <h2 id="created-heading">Events you created</h2>
            </div>
            <Link to="/my-events">Manage my events <FaArrowRight aria-hidden="true" /></Link>
          </div>

          {loading ? (
            <p className="user-dashboard-empty" role="status">Loading your events...</p>
          ) : summary.events.length === 0 ? (
            <div className="user-dashboard-empty">
              <FaUser aria-hidden="true" />
              <p>You haven’t created an event yet.</p>
              <Link to="/create-event">Create your first event</Link>
            </div>
          ) : (
            <div className="user-dashboard-created-list">
              {summary.events.slice(0, 3).map((event) => (
                <article className="user-dashboard-created-item" key={event.id}>
                  <div>
                    <h3>{event.title}</h3>
                    <p>{event.city} · {formatDate(event.eventDate)}</p>
                  </div>
                  <span className={`user-dashboard-status user-dashboard-status-${event.status?.toLowerCase()}`}>
                    {event.status}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
};

export default Dashboard;