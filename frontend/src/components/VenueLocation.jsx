import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

const FALLBACK_NAME = "Dhaka International University";
const FALLBACK_ADDRESS = "Satarkul, Badda, Dhaka-1212, Bangladesh";
const FALLBACK_SEARCH =
  "https://www.google.com/maps/search/?api=1&query=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh";
const FALLBACK_DIR =
  "https://www.google.com/maps/dir/?api=1&destination=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh";
const FALLBACK_EMBED =
  "https://www.google.com/maps?q=Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh&output=embed";

export default function VenueLocation() {
  const { site_config } = useAuth();
  const cfg = site_config || {};
  const venueFlag = cfg.venue_flag || "Venue & Location";
  const venueTitlePrefix = cfg.venue_title_prefix || "Dhaka International";
  const venueTitleAccent = cfg.venue_title_accent || "University";
  const venueName = cfg.venue_name || FALLBACK_NAME;
  const venueAddress = cfg.venue_address || FALLBACK_ADDRESS;
  const venuePinLabel = cfg.venue_pin_label || "Fest venue";
  const mapsSearch = cfg.venue_maps_search_url || FALLBACK_SEARCH;
  const mapsDir = cfg.venue_maps_dir_url || FALLBACK_DIR;
  const mapsEmbed = cfg.venue_maps_embed_url || FALLBACK_EMBED;

  const [live, setLive] = useState(false);
  const [copyLabel, setCopyLabel] = useState(null);
  const [shareLabel, setShareLabel] = useState(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${venueName}, ${venueAddress}`);
      setCopyLabel("Copied \u2713");
    } catch {
      setCopyLabel("Press Ctrl+C");
    }
    setTimeout(() => setCopyLabel(null), 1800);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: venueName, text: venueAddress, url: mapsSearch });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(mapsSearch);
      setShareLabel("Link copied \u2713");
    } catch {
      setShareLabel("Open map to copy");
    }
    setTimeout(() => setShareLabel(null), 1800);
  };

  return (
    <section className="venue-band bg-band" aria-labelledby="heading-venue">
      <div className="venue-wrap">
        <div className="venue-head reveal-item">
          <div>
            <span className="venue-flag">{venueFlag}</span>
            <h2 id="heading-venue" className="venue-title">
              <span className="venue-title-ink">{venueTitlePrefix}</span> <span>{venueTitleAccent}</span>
            </h2>
          </div>
          <a className="venue-btn venue-btn--dark" href={mapsSearch} target="_blank" rel="noopener">
            Open in Google Maps <span>&#8599;</span>
          </a>
        </div>

        <div className={`venue-map reveal-item${live ? " is-live" : ""}`} id="venueMap">
          <div className="venue-off">
            <b>{venueName}</b>
            <span>{venueAddress}</span>
            <span>The map loads when you are online.</span>
          </div>
          <iframe
            src={mapsEmbed}
            title={`Map of ${venueName}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <button
            className="venue-shield"
            id="venueShield"
            type="button"
            aria-label="Activate the map to pan and zoom"
            onClick={() => setLive(true)}
          >
            <i>Click to explore the map</i>
          </button>
          <span className="venue-pin">{venuePinLabel}</span>
        </div>

        <div className="venue-cells reveal-item">
          <div className="venue-cell">
            <small>Address</small>
            <strong>{venueAddress}</strong>
            <button className="venue-btn venue-btn--line" id="venueCopyBtn" type="button" onClick={handleCopy}>
              {copyLabel || (
                <>
                  Copy address <span>&#10697;</span>
                </>
              )}
            </button>
          </div>
          <div className="venue-cell">
            <small>Getting here</small>
            <strong>Get directions from where you are</strong>
            <a className="venue-btn venue-btn--red" href={mapsDir} target="_blank" rel="noopener">
              Directions <span>&rarr;</span>
            </a>
          </div>
          <div className="venue-cell">
            <small>Share</small>
            <strong>Send the location to your team</strong>
            <button className="venue-btn venue-btn--line" id="venueShareBtn" type="button" onClick={handleShare}>
              {shareLabel || (
                <>
                  Share link <span>&#8599;</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
