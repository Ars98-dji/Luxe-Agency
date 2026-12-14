import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { money } from '@/lib/format';

export interface MapPoint {
    slug: string;
    title: string;
    price: number;
    transaction: 'rent' | 'sale';
    lat: number;
    lng: number;
}

function compactPrice(p: MapPoint) {
    return money(p.price, { compact: true }).replace(' FCFA', '');
}

function FitBounds({ points }: { points: MapPoint[] }) {
    const map = useMap();
    useEffect(() => {
        if (!points.length) return;
        const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }, [points, map]);
    return null;
}

/** Price-pill markers on a light basemap (CARTO, free with attribution). */
export default function PropertyMap({ points, activeSlug, className, single }: { points: MapPoint[]; activeSlug?: string | null; className?: string; single?: boolean }) {
    const navigate = useNavigate();
    const center = useMemo<[number, number]>(() => (points[0] ? [points[0].lat, points[0].lng] : [6.3654, 2.4183]), [points]);

    return (
        <MapContainer center={center} zoom={single ? 14 : 7} scrollWheelZoom={!single} className={className} attributionControl>
            <TileLayer
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            {!single && <FitBounds points={points} />}
            {points.map((p) => (
                <Marker
                    key={p.slug}
                    position={[p.lat, p.lng]}
                    zIndexOffset={p.slug === activeSlug ? 1000 : 0}
                    icon={L.divIcon({
                        className: '',
                        html: single
                            ? '<div class="price-marker is-active">●</div>'
                            : `<div class="price-marker ${p.slug === activeSlug ? 'is-active' : ''}">${compactPrice(p)}</div>`,
                        iconSize: [0, 0],
                    })}
                    eventHandlers={single ? {} : { click: () => navigate(`/properties/${p.slug}`) }}
                    title={p.title}
                />
            ))}
        </MapContainer>
    );
}
