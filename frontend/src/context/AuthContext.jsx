import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiGet, apiPost } from "../api";

const AuthContext = createContext(null);

const DEFAULT_SITE_CONFIG = {
  site_title: "Dr. M I Patwari National Fest - 2027",
  site_short_name: "DMIPF '27",
  site_tagline: "Let Infinity Be Your Limit",
  site_logo: "/static/images/fest-logo-2027.png",
  event_dates_label: "Jan 23–24, 2027",
  nav_links: [
    { label: "Home", path: "/", exact: true, enabled: true },
    { label: "Segments", path: "/contests/", exact: false, enabled: true },
    { label: "Schedule", path: "/schedule/", exact: false, enabled: true },
    { label: "Antiquity", path: "/antiquity/", exact: false, enabled: true },
    { label: "Track", path: "/track/", exact: false, enabled: true },
    { label: "Support", path: "/support/", exact: false, enabled: true },
  ],
  hero_doors_suffix: "One National Stage.",
  hero_doors_cta: "View all segments",
  hero_statement_suffix: "ONE NATIONAL STAGE.",
  hero_statement_lead:
    "Dr. M I Patwari National Fest - 2027 brings engineering, AI, robotics, and programming teams to Dhaka International University.",
  hero_ring_photos: [],
  segments_heading: "Competition Lineup",
  segments_cta_label: "Filter All Segments",
  schedule_section_heading: "Schedule & Notices",
  day1_badge: "Friday · Opening",
  day1_title: "23 JAN",
  day1_empty: "Check the full timetable for Day 1 sessions.",
  day2_badge: "Saturday · Finals",
  day2_title: "24 JAN",
  day2_empty: "Finals & prize giving ceremony across all tracks.",
  bulletins_badge: "Bulletins",
  bulletins_title: "UPDATES",
  bulletins_empty: "No active circulars right now.",
  capacity_badge: "Live Team Capacity",
  capacity_heading: "Going Fast",
  fee_banner_heading: "THE FEE YOU SEE IS THE FEE YOU PAY. NO SURPRISES AT CHECKOUT.",
  fee_banner_body:
    "Preliminary idea and Kaggle stages are free to enter. Paid tracks verify mobile-banking transactions directly through your tracking code.",
  facts_prize_label: "Total Prize Pool",
  facts_prize_subtext: "Distributed across champions and runners-up in all active segments.",
  facts_segments_label: "National Segments",
  facts_segments_subtext: "Robotics, hackathon, datathon, CTF, circuit solving, math olympiad, and quiz.",
  guests_heading: "Guests & Jury",
  steps_heading: "PICK → REGISTER → TRACK → COMPETE",
  steps_cta_label: "Register Your Team",
  steps_items: [
    { num: "01", title: "Pick Segment", description: "Review team sizes, rules, and slot availability." },
    { num: "02", title: "Register Team", description: "Get your instant dmipn- tracking code." },
    { num: "03", title: "Portal & Exam", description: "Check payment approval and take online MCQ tests." },
    { num: "04", title: "Compete Onsite", description: "Report at DIU on 23–24 January 2027." },
  ],
  partners_heading_prefix: "Partners",
  partners_heading_accent: "& Sponsors",
  partners_subtext: "The clubs, departments and companies that make the national stage possible.",
  partners_cta_label: "Become a Club Partner",
  venue_flag: "Venue & Location",
  venue_title_prefix: "Dhaka International",
  venue_title_accent: "University",
  venue_name: "Dhaka International University",
  venue_address: "Satarkul, Badda, Dhaka-1212, Bangladesh",
  venue_pin_label: "Fest venue",
  venue_maps_search_url:
    "https://www.google.com/maps/search/?api=1&query=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh",
  venue_maps_dir_url:
    "https://www.google.com/maps/dir/?api=1&destination=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh",
  venue_maps_embed_url:
    "https://www.google.com/maps?q=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh&output=embed",
  contests_page_title: "Competition Segments",
  contests_page_subtitle:
    "Filter all active tracks at Dr. M I Patwari National Fest - 2027. Check slot limits, rules, and team requirements.",
  schedule_page_title: "Schedule & Notices",
  schedule_page_subtitle: "Full two-day event timetable and official organizing committee announcements.",
  schedule_day1_tab: "Day 1 · 23 Jan",
  schedule_day2_tab: "Day 2 · 24 Jan",
  antiquity_page_title: "Antiquity Archive",
  antiquity_page_subtitle:
    "Past Dhaka International University carnivals and engineering fests in high-contrast poster photography.",
  club_partner_page_title: "Club Partner",
  club_partner_page_subtitle:
    "Register your university engineering or computing club as an official campus partner for 2027.",
  support_page_title: "Support Desk",
  support_page_subtitle:
    "Segment coordinators and organizing committee contacts for registration, technical rules, and logistics.",
  data_protection_title: "Data Protection",
  data_protection_subtitle:
    "How Dr. M I Patwari National Fest - 2027 handles participant, payment, and assessment records.",
  data_protection_sections: [],
  footer_description:
    "Organized by Department of CSE and EEE, Dhaka International University. Bringing together algorithmic thinkers, builders, and innovators.",
  footer_host_label: "Hosted By",
  footer_host_name: "Dhaka International University",
  footer_host_url: "https://diu.ac/",
  footer_host_logo: "/static/images/diu-logo.png",
  footer_copyright: "© 2027 DIU Computer Programming Club · Dhaka International University",
  footer_credits_prefix: "Developed by",
  footer_credits_name: "Brace Laboratory",
  footer_credits_url: "https://www.bracelaboratory.com/",
  footer_quick_links: [
    { label: "Team Registration", path: "/register/" },
    { label: "Track Registration Status", path: "/track/" },
    { label: "Event Schedule", path: "/schedule/" },
    { label: "All Segments", path: "/contests/" },
    { label: "Club Partner", path: "/club-partner/" },
    { label: "Support", path: "/support/" },
    { label: "Data Protection", path: "/data-protection/" },
  ],
};

export function AuthProvider({ children }) {
  const [bootstrap, setBootstrap] = useState({
    loading: true,
    user: null,
    is_manager: false,
    is_participant: false,
    footer_segments: [[], []],
    footer_sponsors: [],
    site_config: DEFAULT_SITE_CONFIG,
  });
  const [flash, setFlash] = useState(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiGet("/api/bootstrap/");
      setBootstrap({
        loading: false,
        user: data.user || null,
        is_manager: Boolean(data.is_manager),
        is_participant: Boolean(data.is_participant),
        footer_segments: data.footer_segments || [[], []],
        footer_sponsors: data.footer_sponsors || [],
        site_config: { ...DEFAULT_SITE_CONFIG, ...(data.site_config || {}) },
      });
    } catch {
      setBootstrap((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const showFlash = useCallback((text, level = "ok") => {
    setFlash({ text, level, id: Date.now() });
  }, []);

  const clearFlash = useCallback(() => setFlash(null), []);

  const logout = useCallback(async () => {
    await apiPost("/api/auth/logout/", {});
    await refreshBootstrap();
    showFlash("You have been signed out.", "ok");
  }, [refreshBootstrap, showFlash]);

  return (
    <AuthContext.Provider
      value={{
        ...bootstrap,
        flash,
        showFlash,
        clearFlash,
        refreshBootstrap,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
