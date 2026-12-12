/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { Compass, MapPin, Plus, Minus, LocateFixed } from "lucide-react";
import type { Hike } from "@/lib/hikes";
let loading: Promise<void> | undefined;
function loadMaps() {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    if (window.google?.maps?.Map) {
      resolve();
      return;
    }
    const callback = "mcclureMapsReady";
    (window as unknown as Record<string, unknown>)[callback] = () => {
      resolve();
      delete (window as unknown as Record<string, unknown>)[callback];
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"]}&loading=async&callback=${callback}&channel=${import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"]}&language=en&region=US`;
    script.async = true;
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Map could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
export default function TrailMap({
  hikes,
  selected,
  onSelect,
  state,
}: {
  hikes: Hike[];
  selected: string;
  onSelect: (id: string) => void;
  state: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    // Google’s browser key does not support the sandbox origin. Do not issue Maps requests there.
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
      setError("The live map is available in your Lovable preview.");
      return;
    }
    void loadMaps()
      .then(() => {
        if (!live || !host.current) return;
        map.current = new google.maps.Map(host.current, {
          center: { lat: 40.1, lng: -80.4 },
          zoom: 6.7,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#edf0e2" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#c5d9d6" }] },
            { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
          ],
        });
        setReady(true);
      })
      .catch(() => {
        if (live) setError("The map couldn’t load. Check your connection and refresh.");
      });
    return () => {
      live = false;
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready || !map.current) return;
    const unique = [
      ...new Map(
        hikes
          .filter((h) => Date.now() - Date.parse(h.coordinates_at) < 29 * 86400000)
          .map((h) => [h.place_id, h]),
      ).values(),
    ];
    const activePlace = hikes.find((h) => h.id === selected)?.place_id;
    const pins = unique.map((h) => {
      const pin = new google.maps.Marker({
        map: map.current,
        position: { lat: h.latitude, lng: h.longitude },
        title: h.park_name,
        label: { text: h.park_name, color: "#294b3c", fontSize: "12px", fontWeight: "600" },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: h.place_id === activePlace ? "#c8854d" : "#355e49",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
          scale: 9,
          labelOrigin: new google.maps.Point(0, 2.8),
        },
      });
      pin.addListener("click", () => onSelect(h.id));
      return pin;
    });
    const active = hikes.find((h) => h.id === selected);
    if (active && Date.now() - Date.parse(active.coordinates_at) < 29 * 86400000) {
      map.current.panTo({ lat: active.latitude, lng: active.longitude });
      map.current.setZoom(11);
    }
    return () =>
      pins.forEach((p) => {
        google.maps.event.clearInstanceListeners(p);
        p.setMap(null);
      });
  }, [ready, hikes, selected, onSelect]);
  useEffect(() => {
    if (!map.current || !ready) return;
    const centers: Record<string, google.maps.LatLngLiteral> = {
      Ohio: { lat: 40.4, lng: -82.8 },
      Pennsylvania: { lat: 40.9, lng: -77.8 },
      "West Virginia": { lat: 38.8, lng: -80.6 },
    };
    map.current.setCenter(centers[state] ?? { lat: 40.1, lng: -80.4 });
    map.current.setZoom(state ? 7 : 6.7);
  }, [state, ready]);
  return (
    <div className="map-surface">
      <div ref={host} className="google-map" aria-label="Hiking locations map" />
      {!ready && (
        <div className="map-loading">
          <Compass size={42} strokeWidth={1} />
          <p>{error || "Finding our corner of the world…"}</p>
          <span>OHIO · PENNSYLVANIA · WEST VIRGINIA</span>
        </div>
      )}
      <div className="map-caption">
        <span className="live-dot" /> Our hiking footprint
      </div>
      <div className="map-controls">
        <button
          aria-label="Zoom in"
          disabled={!ready}
          onClick={() => map.current?.setZoom((map.current.getZoom() ?? 7) + 1)}
        >
          <Plus size={19} />
        </button>
        <button
          aria-label="Zoom out"
          disabled={!ready}
          onClick={() => map.current?.setZoom((map.current.getZoom() ?? 7) - 1)}
        >
          <Minus size={19} />
        </button>
        <button
          aria-label="Show all locations"
          disabled={!ready}
          onClick={() => {
            if (!map.current) return;
            const valid = hikes.filter(
              (h) => Date.now() - Date.parse(h.coordinates_at) < 30 * 86400000,
            );
            if (valid.length) {
              const bounds = new google.maps.LatLngBounds();
              valid.forEach((h) => bounds.extend({ lat: h.latitude, lng: h.longitude }));
              map.current.fitBounds(bounds, 70);
            } else {
              map.current.setCenter({ lat: 40.1, lng: -80.4 });
              map.current.setZoom(6.7);
            }
          }}
        >
          <LocateFixed size={19} />
        </button>
      </div>
      <div className="map-legend">
        <MapPin size={15} />
        <span>Click a park to open its story</span>
      </div>
    </div>
  );
}
