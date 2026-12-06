import { useEffect, useState } from "react";
import {
  FaCheckCircle,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSave,
  FaUserCircle,
  FaUserShield
} from "react-icons/fa";
import Swal from "sweetalert2";

import Navbar from "../../components/Navbar";
import { getProfile, updateProfile } from "../../services/profileService";

const Profile = () => {

  const [profile, setProfile] = useState({
    name: "",
    mobile: "",
    city: "",
    email: "",
    role: ""
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [hasSaved, setHasSaved] = useState(false);

  useEffect(() => {
    let active = true;

    getProfile()
      .then((response) => {
        if (active) {
          setProfile(response.data);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError("We couldn’t load your profile. Please try again.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    setHasSaved(false);
    setProfile({
      ...profile,
      [event.target.name]: event.target.value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setHasSaved(false);

    try {
      await updateProfile({
        name: profile.name,
        mobile: profile.mobile,
        city: profile.city
      });
      setHasSaved(true);
      await Swal.fire({
        icon: "success",
        title: "Profile updated",
        text: "Your personal details have been saved."
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: error.response?.data?.message || "Please check your details and try again."
      });
    } finally {
      setIsSaving(false);
    }
  };

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (

    <>

      <Navbar />

      <main className="container profile-page">
        <header className="profile-page-heading">
          <div>
            <p className="profile-eyebrow">Account settings</p>
            <h1>My profile</h1>
            <p>Keep your contact details current so organizers can reach you.</p>
          </div>
          {hasSaved && (
            <span className="profile-saved-note" role="status">
              <FaCheckCircle aria-hidden="true" /> Changes saved
            </span>
          )}
        </header>

        {loadError && (
          <div className="profile-load-error" role="alert">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        )}

        <div className="profile-layout">
          <aside className="profile-summary">
            <div className="profile-avatar" aria-hidden="true">
              {initials || <FaUserCircle />}
            </div>
            <p className="profile-summary-label">Volunteer account</p>
            <h2>{profile.name || (isLoading ? "Loading profile" : "Your profile")}</h2>
            <p className="profile-summary-email">{profile.email || "Your email address"}</p>
            <span className="profile-role-badge">
              <FaUserShield aria-hidden="true" />
              {profile.role || "Member"}
            </span>

            <div className="profile-summary-details">
              <div>
                <FaMapMarkerAlt aria-hidden="true" />
                <span>{profile.city || "City not added"}</span>
              </div>
              <div>
                <FaPhoneAlt aria-hidden="true" />
                <span>{profile.mobile || "Mobile not added"}</span>
              </div>
            </div>
          </aside>

          <section className="profile-editor" aria-labelledby="profile-details-heading">
            <div className="profile-editor-heading">
              <div>
                <h2 id="profile-details-heading">Personal details</h2>
                <p>Only your name, mobile number, and city can be changed here.</p>
              </div>
            </div>

            {isLoading ? (
              <div className="profile-loading" role="status">
                Loading your profile details...
              </div>
            ) : (
              <form className="profile-form" onSubmit={handleSubmit}>
                <div className="profile-form-grid">
                  <div className="profile-field">
                    <label htmlFor="profile-name">Full name</label>
                    <input
                      id="profile-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      value={profile.name}
                      onChange={handleChange}
                      className="form-control"
                      placeholder="Your full name"
                      required
                    />
                  </div>

                  <div className="profile-field">
                    <label htmlFor="profile-email">Email address</label>
                    <div className="profile-readonly-field">
                      <FaEnvelope aria-hidden="true" />
                      <input
                        id="profile-email"
                        type="email"
                        autoComplete="email"
                        value={profile.email}
                        readOnly
                        className="form-control"
                      />
                    </div>
                    <span className="profile-field-hint">Email is linked to your account and cannot be changed here.</span>
                  </div>

                  <div className="profile-field">
                    <label htmlFor="profile-mobile">Mobile number</label>
                    <input
                      id="profile-mobile"
                      type="tel"
                      name="mobile"
                      autoComplete="tel"
                      inputMode="tel"
                      value={profile.mobile}
                      onChange={handleChange}
                      className="form-control"
                      placeholder="Add a contact number"
                    />
                  </div>

                  <div className="profile-field">
                    <label htmlFor="profile-city">City</label>
                    <div className="profile-readonly-field">
                      <FaMapMarkerAlt aria-hidden="true" />
                      <input
                        id="profile-city"
                        type="text"
                        name="city"
                        autoComplete="address-level2"
                        value={profile.city}
                        onChange={handleChange}
                        className="form-control"
                        placeholder="Your city"
                      />
                    </div>
                  </div>

                  <div className="profile-field profile-field-role">
                    <label htmlFor="profile-role">Account role</label>
                    <input
                      id="profile-role"
                      type="text"
                      value={profile.role}
                      readOnly
                      className="form-control"
                    />
                    <span className="profile-field-hint">Role permissions are managed by the platform.</span>
                  </div>
                </div>

                <div className="profile-form-footer">
                  <p>Your profile details help organizers coordinate local opportunities.</p>
                  <button type="submit" className="profile-save-button" disabled={isSaving}>
                    <FaSave aria-hidden="true" />
                    {isSaving ? "Saving changes..." : "Save changes"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>

    </>

  );

};

export default Profile;