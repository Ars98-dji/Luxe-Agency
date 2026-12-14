export type Lighting = 'day' | 'sunset' | 'night';

export interface LightingPreset {
    background: string;
    sky: string;
    ambient: number;
    hemiSky: string;
    hemiGround: string;
    hemi: number;
    sun: number;
    sunColor: string;
    sunPosition: [number, number, number];
    lampsOn: boolean;
    lampIntensity: number;
    exposure: number;
}

export const LIGHTING: Record<Lighting, LightingPreset> = {
    day: {
        background: '#eef0f1', sky: '#bcd9ee', ambient: 0.35, hemiSky: '#ffffff', hemiGround: '#d9cfc0', hemi: 0.9,
        sun: 2.4, sunColor: '#fff6e8', sunPosition: [6, 9, 5], lampsOn: false, lampIntensity: 0, exposure: 1,
    },
    sunset: {
        background: '#e8ddd3', sky: '#f2a46b', ambient: 0.22, hemiSky: '#ffd8b0', hemiGround: '#8a6f5a', hemi: 0.55,
        sun: 2.2, sunColor: '#ffae6b', sunPosition: [9, 3, 4], lampsOn: true, lampIntensity: 1.6, exposure: 0.95,
    },
    night: {
        background: '#1a2233', sky: '#0f1a2e', ambient: 0.08, hemiSky: '#3a4a6a', hemiGround: '#1a1a1a', hemi: 0.18,
        sun: 0.15, sunColor: '#9fb4ff', sunPosition: [-4, 8, -3], lampsOn: true, lampIntensity: 3.2, exposure: 1.05,
    },
};
