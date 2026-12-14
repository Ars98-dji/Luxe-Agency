import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { useTranslation } from 'react-i18next';
import { Camera, Eye, Moon, Ruler, Sofa, Sun, Sunset, View } from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { FloorType, Room } from '@/lib/types';
import { cn } from '@/lib/format';
import RoomModel from './RoomModel';
import { LIGHTING, type Lighting } from './lighting';

export type ViewMode = 'overview' | 'inside';

const FLOORS: FloorType[] = ['wood', 'tile', 'marble', 'concrete'];
const WALL_SWATCHES = ['#F1ECE3', '#E3E7EA', '#DCE3D8', '#E8DCCB', '#D9D2E0', '#C9D3D6'];

function supportsWebGL(): boolean {
    try {
        const canvas = document.createElement('canvas');
        return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
        return false;
    }
}

function Scene({ room, mode, lighting, floor, wallColor, furnished, showDimensions }: {
    room: Room;
    mode: ViewMode;
    lighting: Lighting;
    floor: FloorType;
    wallColor: string;
    furnished: boolean;
    showDimensions: boolean;
}) {
    const controls = useRef<OrbitControlsImpl>(null);
    const { camera, gl } = useThree();
    const preset = LIGHTING[lighting];
    const span = Math.max(room.width, room.length);

    // Start opposite the window so it stays visible: walls between the camera and the room are cut away.
    useEffect(() => {
        const away = { n: [0.6, 1], s: [-0.6, -1], e: [-1, 0.6], w: [1, -0.6] }[room.window_wall];
        if (mode === 'overview') {
            camera.position.set(away[0] * span * 1.15, span * 1.1 + room.height, away[1] * span * 1.15);
            controls.current?.target.set(0, room.height * 0.3, 0);
        } else {
            // Stand near the back of the room, looking towards the window.
            const dx = room.window_wall === 'e' ? -1 : room.window_wall === 'w' ? 1 : 0;
            const dz = room.window_wall === 's' ? -1 : room.window_wall === 'n' ? 1 : 0;
            const x = dx * room.width * 0.3;
            const z = dz * room.length * 0.3;
            camera.position.set(x, 1.6, z);
            controls.current?.target.set(x - dx * 0.5, 1.55, z - dz * 0.5);
        }
        controls.current?.update();
    }, [room, mode, camera, span]);

    useEffect(() => {
        gl.toneMappingExposure = preset.exposure;
    }, [gl, preset]);

    return (
        <>
            <color attach="background" args={[preset.background]} />
            <ambientLight intensity={preset.ambient} />
            <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemi]} />
            <directionalLight
                position={preset.sunPosition}
                intensity={preset.sun}
                color={preset.sunColor}
                castShadow
                shadow-mapSize={[1024, 1024]}
                shadow-bias={-0.0004}
                shadow-camera-left={-span}
                shadow-camera-right={span}
                shadow-camera-top={span}
                shadow-camera-bottom={-span}
            />
            <RoomModel
                room={room}
                floor={floor}
                wallColor={wallColor}
                furnished={furnished}
                showDimensions={showDimensions}
                lighting={lighting}
                cutaway={mode === 'overview'}
            />
            {mode === 'overview' && <ContactShadows position={[0, -0.159, 0]} scale={span * 2.5} opacity={0.35} blur={2.5} far={2} />}
            <OrbitControls
                ref={controls}
                makeDefault
                enablePan={false}
                enableZoom={mode === 'overview'}
                rotateSpeed={mode === 'inside' ? -0.35 : 0.6}
                minDistance={mode === 'overview' ? span * 0.6 : 0}
                maxDistance={mode === 'overview' ? span * 2.6 : 1}
                maxPolarAngle={mode === 'overview' ? Math.PI * 0.46 : Math.PI * 0.85}
                minPolarAngle={mode === 'overview' ? 0.15 : Math.PI * 0.15}
                enableDamping
                dampingFactor={0.08}
            />
        </>
    );
}

interface TourViewerProps {
    rooms: Room[];
    initialRoom?: number;
    compact?: boolean;
    onRoomChange?: (index: number) => void;
    className?: string;
}

export default function TourViewer({ rooms, initialRoom = 0, compact = false, onRoomChange, className }: TourViewerProps) {
    const { t } = useTranslation();
    const [index, setIndex] = useState(Math.min(initialRoom, Math.max(rooms.length - 1, 0)));
    const [mode, setMode] = useState<ViewMode>('overview');
    const [lighting, setLighting] = useState<Lighting>('day');
    const [furnished, setFurnished] = useState(true);
    const [showDimensions, setShowDimensions] = useState(!compact);
    const [overrides, setOverrides] = useState<Record<number, { floor?: FloorType; wall?: string }>>({});
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const webgl = useMemo(supportsWebGL, []);

    useEffect(() => {
        if (index > rooms.length - 1) setIndex(Math.max(rooms.length - 1, 0));
    }, [rooms.length, index]);

    const room = rooms[index];
    if (!webgl) return <div className={cn('flex items-center justify-center bg-sand p-8 text-center text-sm text-slate-600', className)}>{t('tour.unsupported')}</div>;
    if (!room) return <div className={cn('flex items-center justify-center bg-sand p-8 text-center text-sm text-slate-500', className)}>{t('tour.noRooms')}</div>;

    const floor = overrides[index]?.floor ?? room.floor;
    const wallColor = overrides[index]?.wall ?? room.wall_color;
    const night = lighting === 'night';

    const selectRoom = (i: number) => {
        setIndex(i);
        onRoomChange?.(i);
    };

    const screenshot = () => {
        const url = canvasRef.current?.toDataURL('image/jpeg', 0.92);
        if (!url) return;
        const a = document.createElement('a');
        a.href = url;
        a.download = `${room.name.replace(/\s+/g, '-').toLowerCase()}-3d.jpg`;
        a.click();
    };

    const pill = (active: boolean) =>
        cn('inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors', active ? 'bg-ink text-white' : 'text-slate-600 hover:bg-slate-100');

    return (
        <div className={cn('relative flex flex-col overflow-hidden', className)}>
            <div className="relative min-h-0 flex-1">
                <Canvas
                    ref={canvasRef}
                    shadows
                    dpr={[1, 2]}
                    camera={{ fov: mode === 'inside' ? 70 : 40, near: 0.05, far: 200 }}
                    gl={{ preserveDrawingBuffer: true, antialias: true }}
                    key={mode /* new camera fov per mode */}
                >
                    <Suspense fallback={null}>
                        <Scene room={room} mode={mode} lighting={lighting} floor={floor} wallColor={wallColor} furnished={furnished} showDimensions={showDimensions} />
                    </Suspense>
                </Canvas>

                {/* room info */}
                <div className={cn('pointer-events-none absolute left-4 top-4 rounded-lg px-3 py-2 shadow-sm backdrop-blur', night ? 'bg-black/40 text-white' : 'bg-white/90 text-ink')}>
                    <p className="text-sm font-semibold">{room.name}</p>
                    <p className={cn('text-xs tabular', night ? 'text-white/70' : 'text-slate-500')}>
                        {room.width} × {room.length} m · {t('tour.area', { value: (room.width * room.length).toFixed(1) })} · {t('tour.ceiling', { value: room.height })}
                    </p>
                </div>

                <p className={cn('pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-full px-3 py-1 text-xs sm:block', night ? 'bg-black/40 text-white/80' : 'bg-white/80 text-slate-500')}>
                    {mode === 'overview' ? t('tour.hintOverview') : t('tour.hintInside')}
                </p>
            </div>

            {/* controls */}
            <div className="border-t border-line bg-white">
                {rooms.length > 1 && (
                    <div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2" role="tablist" aria-label={t('tour.rooms')}>
                        {rooms.map((r, i) => (
                            <button key={i} role="tab" aria-selected={i === index} onClick={() => selectRoom(i)} className={cn(pill(i === index), 'shrink-0')}>
                                {r.name}
                            </button>
                        ))}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
                    <div className="flex gap-1" role="group" aria-label="View">
                        <button className={pill(mode === 'overview')} onClick={() => setMode('overview')}><View className="size-3.5" />{t('tour.viewOverview')}</button>
                        <button className={pill(mode === 'inside')} onClick={() => setMode('inside')}><Eye className="size-3.5" />{t('tour.viewInside')}</button>
                    </div>
                    <div className="flex gap-1" role="group" aria-label={t('tour.lighting')}>
                        {([['day', Sun], ['sunset', Sunset], ['night', Moon]] as const).map(([key, Icon]) => (
                            <button key={key} className={pill(lighting === key)} onClick={() => setLighting(key)} title={t(`tour.lights.${key}`)}>
                                <Icon className="size-3.5" /><span className={compact ? 'sr-only' : 'hidden md:inline'}>{t(`tour.lights.${key}`)}</span>
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-1">
                        <button className={pill(furnished)} onClick={() => setFurnished(!furnished)} aria-pressed={furnished}><Sofa className="size-3.5" />{t('tour.furnished')}</button>
                        <button className={pill(showDimensions)} onClick={() => setShowDimensions(!showDimensions)} aria-pressed={showDimensions}><Ruler className="size-3.5" />{t('tour.dimensions')}</button>
                    </div>
                    {!compact && (
                        <>
                            <label className="flex items-center gap-2 text-xs text-slate-600">
                                {t('tour.floor')}
                                <select
                                    value={floor}
                                    onChange={(e) => setOverrides({ ...overrides, [index]: { ...overrides[index], floor: e.target.value as FloorType } })}
                                    className="h-8 rounded-md border border-line bg-white px-2 text-xs"
                                >
                                    {FLOORS.map((f) => <option key={f} value={f}>{t(`floors.${f}`)}</option>)}
                                </select>
                            </label>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                {t('tour.walls')}
                                {WALL_SWATCHES.map((c) => (
                                    <button
                                        key={c}
                                        onClick={() => setOverrides({ ...overrides, [index]: { ...overrides[index], wall: c } })}
                                        className={cn('size-5 rounded-full border', wallColor.toLowerCase() === c.toLowerCase() ? 'border-ink ring-2 ring-ink/20' : 'border-slate-300')}
                                        style={{ background: c }}
                                        aria-label={c}
                                    />
                                ))}
                            </div>
                            <div className="ml-auto flex gap-1">
                                {overrides[index] && (
                                    <button className={pill(false)} onClick={() => setOverrides({ ...overrides, [index]: {} })}>{t('tour.reset')}</button>
                                )}
                                <button className={pill(false)} onClick={screenshot}><Camera className="size-3.5" />{t('tour.screenshot')}</button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
