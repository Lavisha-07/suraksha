import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

export default function RoutingMap({ from, to }) {
  const [routeCoords, setRouteCoords] = useState([]);
  const [distance, setDistance] = useState(null);
  const [time, setTime] = useState(null);

  useEffect(() => {
    if (!from || !to) return;

    const fetchRoute = async () => {
      try {
        // Step 1: Convert place names → coordinates
        const geoFrom = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${from}`
        ).then((res) => res.json());

        const geoTo = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${to}`
        ).then((res) => res.json());

        if (!geoFrom.length || !geoTo.length) {
          alert("Location not found ❌");
          return;
        }

        const start = [
          parseFloat(geoFrom[0].lat),
          parseFloat(geoFrom[0].lon),
        ];
        const end = [
          parseFloat(geoTo[0].lat),
          parseFloat(geoTo[0].lon),
        ];

        // Step 2: Get route from OSRM
        const routeRes = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`
        ).then((res) => res.json());

        const coords = routeRes.routes[0].geometry.coordinates.map(
          ([lng, lat]) => [lat, lng]
        );

        setRouteCoords(coords);

        // Distance (km)
        const dist = routeRes.routes[0].distance / 1000;
        setDistance(dist.toFixed(2));

        // Time (minutes)
        const duration = routeRes.routes[0].duration / 60;
        setTime(Math.round(duration));
      } catch (err) {
        console.error(err);
        alert("Error fetching route ❌");
      }
    };

    fetchRoute();
  }, [from, to]);

  return (
    <div className="space-y-3">
      {/* Distance + Time UI */}
      {distance && time && (
        <div className="bg-white rounded-xl p-3 shadow-sm border flex justify-between text-sm">
          <div>
            <p className="text-slate-400 text-xs">Distance</p>
            <p className="font-bold text-violet-700">{distance} km</p>
          </div>
          <div>
            <p className="text-slate-400 text-xs">Time</p>
            <p className="font-bold text-violet-700">{time} min</p>
          </div>
        </div>
      )}

      {/* Map */}
      <div className="rounded-2xl overflow-hidden border">
        <MapContainer
          center={[20.5937, 78.9629]} // India center
          zoom={5}
          style={{ height: "300px", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Route Line */}
          {routeCoords.length > 0 && (
            <Polyline positions={routeCoords} color="#7c3aed" />
          )}

          {/* Start Marker */}
          {routeCoords.length > 0 && (
            <Marker position={routeCoords[0]}>
              <Popup>Start 📍</Popup>
            </Marker>
          )}

          {/* End Marker */}
          {routeCoords.length > 0 && (
            <Marker position={routeCoords[routeCoords.length - 1]}>
              <Popup>Destination 📍</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
}