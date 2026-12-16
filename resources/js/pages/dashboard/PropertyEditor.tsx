import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ExternalLink, GripVertical, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { api, errorMessage, fieldErrors, type FieldErrors } from '@/lib/api';
import type { FloorType, OwnerProperty, PropertyStatus, PropertyType, Room, RoomType, Transaction, WallSide } from '@/lib/types';
import { cn } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/Field';
import { Card, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';

const TourViewer = lazy(() => import('@/components/tour/TourViewer'));

const TYPES: PropertyType[] = ['villa', 'apartment', 'house', 'studio', 'office', 'land'];
const STATUSES: PropertyStatus[] = ['draft', 'available', 'rented', 'sold'];
const FEATURES = ['pool', 'garden', 'parking', 'security', 'generator', 'air_conditioning', 'water_tank', 'terrace', 'sea_view', 'elevator', 'gym', 'fitted_kitchen'];
const ROOM_TYPES: RoomType[] = ['living', 'bedroom', 'kitchen', 'bathroom', 'office', 'dining'];
const FLOORS: FloorType[] = ['wood', 'tile', 'marble', 'concrete'];
const WALLS: WallSide[] = ['n', 's', 'e', 'w'];

type Tab = 'details' | 'photos' | 'rooms';

interface DetailsForm {
    title: { fr: string; en: string };
    description: { fr: string; en: string };
    type: PropertyType;
    transaction: Transaction;
    status: PropertyStatus;
    price: string;
    city: string;
    district: string;
    address: string;
    latitude: string;
    longitude: string;
    surface: string;
    bedrooms: string;
    bathrooms: string;
    year_built: string;
    furnished: boolean;
    is_featured: boolean;
    is_published: boolean;
    features: string[];
}

const EMPTY: DetailsForm = {
    title: { fr: '', en: '' }, description: { fr: '', en: '' }, type: 'apartment', transaction: 'rent', status: 'available',
    price: '', city: '', district: '', address: '', latitude: '', longitude: '', surface: '', bedrooms: '0', bathrooms: '0',
    year_built: '', furnished: false, is_featured: false, is_published: true, features: [],
};

function toForm(p: OwnerProperty): DetailsForm {
    const s = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));
    return {
        title: { fr: p.title_i18n.fr ?? '', en: p.title_i18n.en ?? '' },
        description: { fr: p.description_i18n?.fr ?? '', en: p.description_i18n?.en ?? '' },
        type: p.type, transaction: p.transaction, status: p.status, price: s(p.price), city: p.city, district: p.district ?? '',
        address: p.address ?? '', latitude: s(p.latitude), longitude: s(p.longitude), surface: s(p.surface), bedrooms: s(p.bedrooms),
        bathrooms: s(p.bathrooms), year_built: s(p.year_built), furnished: p.furnished, is_featured: p.is_featured,
        is_published: p.is_published, features: p.features,
    };
}

function toPayload(f: DetailsForm) {
    const n = (v: string) => (v === '' ? null : Number(v));
    return {
        ...f,
        title: { fr: f.title.fr, en: f.title.en || null },
        description: { fr: f.description.fr || null, en: f.description.en || null },
        price: n(f.price), surface: n(f.surface), bedrooms: n(f.bedrooms), bathrooms: n(f.bathrooms), year_built: n(f.year_built),
        latitude: n(f.latitude), longitude: n(f.longitude), district: f.district || null, address: f.address || null,
    };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <Card className="p-5">
            <h2 className="mb-4 font-sans text-sm font-semibold">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        </Card>
    );
}

function DetailsTab({ property, onSaved }: { property?: OwnerProperty; onSaved: (p: OwnerProperty, created: boolean) => void }) {
    const { t } = useTranslation();
    const [form, setForm] = useState<DetailsForm>(property ? toForm(property) : EMPTY);
    const [errors, setErrors] = useState<FieldErrors>({});

    const save = useMutation({
        mutationFn: async () => {
            const payload = toPayload(form);
            const { data } = property
                ? await api.put<{ data: OwnerProperty }>(`/owner/properties/${property.id}`, payload)
                : await api.post<{ data: OwnerProperty }>('/owner/properties', payload);
            return data.data;
        },
        onSuccess: (p) => { setErrors({}); onSaved(p, !property); },
        onError: (e) => setErrors(fieldErrors(e)),
    });

    const set = <K extends keyof DetailsForm>(key: K, value: DetailsForm[K]) => setForm((f) => ({ ...f, [key]: value }));
    const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

    return (
        <form onSubmit={submit} className="space-y-5" noValidate>
            <Section title={t('dashboard.editor.sections.general')}>
                <Input label={t('dashboard.editor.titleFr')} value={form.title.fr} onChange={(e) => set('title', { ...form.title, fr: e.target.value })} error={errors['title.fr']} />
                <Input label={t('dashboard.editor.titleEn')} value={form.title.en} onChange={(e) => set('title', { ...form.title, en: e.target.value })} error={errors['title.en']} hint={t('dashboard.editor.englishHint')} />
                <Textarea label={t('dashboard.editor.descriptionFr')} rows={6} value={form.description.fr} onChange={(e) => set('description', { ...form.description, fr: e.target.value })} error={errors['description.fr']} />
                <Textarea label={t('dashboard.editor.descriptionEn')} rows={6} value={form.description.en} onChange={(e) => set('description', { ...form.description, en: e.target.value })} error={errors['description.en']} />
                <Select label={t('listings.type')} value={form.type} onChange={(e) => set('type', e.target.value as PropertyType)} error={errors.type}>
                    {TYPES.map((v) => <option key={v} value={v}>{t(`types.${v}`)}</option>)}
                </Select>
                <Select label={t('listings.transaction')} value={form.transaction} onChange={(e) => set('transaction', e.target.value as Transaction)} error={errors.transaction}>
                    <option value="rent">{t('transactions.rent')}</option>
                    <option value="sale">{t('transactions.sale')}</option>
                </Select>
            </Section>

            <Section title={t('dashboard.editor.sections.pricing')}>
                <Input label={t('dashboard.editor.price')} type="number" inputMode="numeric" min={0} value={form.price} onChange={(e) => set('price', e.target.value)} error={errors.price}
                    hint={form.transaction === 'rent' ? t('dashboard.editor.priceHintRent') : t('dashboard.editor.priceHintSale')} />
                <Select label={t('property.fields.status')} value={form.status} onChange={(e) => set('status', e.target.value as PropertyStatus)} error={errors.status}>
                    {STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
                </Select>
                <div className="flex flex-col gap-2.5 sm:col-span-2">
                    <Checkbox label={t('dashboard.editor.published')} checked={form.is_published} onChange={(e) => set('is_published', e.target.checked)} />
                    <Checkbox label={t('dashboard.editor.featured')} checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} />
                </div>
            </Section>

            <Section title={t('dashboard.editor.sections.location')}>
                <Input label={t('listings.city')} value={form.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
                <Input label={t('dashboard.editor.district')} value={form.district} onChange={(e) => set('district', e.target.value)} error={errors.district} />
                <Input wrapperClassName="sm:col-span-2" label={t('dashboard.editor.address')} value={form.address} onChange={(e) => set('address', e.target.value)} error={errors.address} />
                <Input label={t('dashboard.editor.latitude')} type="number" step="any" value={form.latitude} onChange={(e) => set('latitude', e.target.value)} error={errors.latitude} hint={t('dashboard.editor.coordsHint')} />
                <Input label={t('dashboard.editor.longitude')} type="number" step="any" value={form.longitude} onChange={(e) => set('longitude', e.target.value)} error={errors.longitude} />
            </Section>

            <Section title={t('dashboard.editor.sections.specs')}>
                <Input label={`${t('property.fields.surface')} (m²)`} type="number" min={0} value={form.surface} onChange={(e) => set('surface', e.target.value)} error={errors.surface} />
                <Input label={t('property.fields.yearBuilt')} type="number" value={form.year_built} onChange={(e) => set('year_built', e.target.value)} error={errors.year_built} />
                <Input label={t('property.fields.bedrooms')} type="number" min={0} value={form.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} error={errors.bedrooms} />
                <Input label={t('property.fields.bathrooms')} type="number" min={0} value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} error={errors.bathrooms} />
                <Checkbox className="sm:col-span-2" label={t('dashboard.editor.furnished')} checked={form.furnished} onChange={(e) => set('furnished', e.target.checked)} />
                <fieldset className="sm:col-span-2">
                    <legend className="mb-2 text-[13px] font-medium text-slate-700">{t('property.amenities')}</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {FEATURES.map((f) => (
                            <Checkbox key={f} label={t(`features.${f}`)} checked={form.features.includes(f)}
                                onChange={(e) => set('features', e.target.checked ? [...form.features, f] : form.features.filter((x) => x !== f))} />
                        ))}
                    </div>
                </fieldset>
            </Section>

            {save.isError && Object.keys(errors).length === 0 && <p className="text-sm text-danger">{errorMessage(save.error, t('errors.generic'))}</p>}
            <div className="sticky bottom-0 -mx-1 flex justify-end border-t border-line bg-[#f6f5f2]/95 px-1 py-3 backdrop-blur">
                <Button type="submit" loading={save.isPending}>{save.isPending ? t('common.saving') : t('common.save')}</Button>
            </div>
        </form>
    );
}

function PhotosTab({ property, onChange }: { property: OwnerProperty; onChange: (p: OwnerProperty) => void }) {
    const { t } = useTranslation();
    const toast = useToast();
    const input = useRef<HTMLInputElement>(null);
    const [images, setImages] = useState(property.images ?? []);
    const [dragging, setDragging] = useState<number | null>(null);

    useEffect(() => { setImages(property.images ?? []); }, [property.images]);

    const upload = useMutation({
        mutationFn: async (files: FileList) => {
            const body = new FormData();
            Array.from(files).forEach((f) => body.append('images[]', f));
            return (await api.post<{ data: OwnerProperty }>(`/owner/properties/${property.id}/images`, body)).data.data;
        },
        onSuccess: onChange,
        onError: (e) => toast(Object.values(fieldErrors(e))[0] ?? errorMessage(e, t('errors.generic')), 'error'),
    });
    const remove = useMutation({
        mutationFn: (id: number) => api.delete(`/owner/properties/${property.id}/images/${id}`),
        onSuccess: (_, id) => onChange({ ...property, images: images.filter((i) => i.id !== id) }),
    });
    const reorder = useMutation({
        mutationFn: (order: number[]) => api.put(`/owner/properties/${property.id}/images/order`, { order }),
    });

    const drop = (target: number) => {
        if (dragging === null || dragging === target) return;
        const next = [...images];
        const [moved] = next.splice(dragging, 1);
        next.splice(target, 0, moved);
        setImages(next);
        setDragging(null);
        reorder.mutate(next.map((i) => i.id));
        onChange({ ...property, images: next });
    };

    return (
        <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">{t('dashboard.editor.photosHint')}</p>
                <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files?.length && upload.mutate(e.target.files)} />
                <Button variant="secondary" onClick={() => input.current?.click()} loading={upload.isPending} icon={<ImagePlus className="size-4" />}>
                    {upload.isPending ? t('dashboard.editor.uploading') : t('dashboard.editor.upload')}
                </Button>
            </div>
            {images.length === 0 ? (
                <p className="rounded-md border border-dashed border-line py-12 text-center text-sm text-slate-500">{t('dashboard.editor.photosEmpty')}</p>
            ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {images.map((img, i) => (
                        <li key={img.id} draggable onDragStart={() => setDragging(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)}
                            className={cn('group relative aspect-[4/3] cursor-grab overflow-hidden rounded-md border bg-sand', dragging === i ? 'border-brass opacity-50' : 'border-line')}>
                            <img src={img.url.replace('w=1600', 'w=500')} alt="" className="size-full object-cover" draggable={false} />
                            {i === 0 && <span className="absolute left-2 top-2 rounded bg-ink px-1.5 py-0.5 text-[11px] font-medium text-white">{t('dashboard.editor.cover')}</span>}
                            <GripVertical className="absolute bottom-2 left-2 size-4 text-white drop-shadow" />
                            <button onClick={() => remove.mutate(img.id)} className="absolute right-2 top-2 rounded bg-white/90 p-1.5 text-slate-600 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus:opacity-100" aria-label={t('common.delete')}>
                                <Trash2 className="size-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

type RoomDraft = Omit<Room, 'name'> & { key: string };

function newRoom(t: (k: string) => string, type: RoomType = 'bedroom'): RoomDraft {
    return {
        key: crypto.randomUUID(), type, name_i18n: { fr: t(`rooms.${type}`), en: '' },
        width: 4, length: 3.6, height: 2.8, floor: 'tile', wall_color: '#EEEAE2', window_wall: 's',
    };
}

function RoomsTab({ property, onChange }: { property: OwnerProperty; onChange: (p: OwnerProperty) => void }) {
    const { t } = useTranslation();
    const locale = useLocale();
    const toast = useToast();
    const [rooms, setRooms] = useState<RoomDraft[]>(() => (property.rooms ?? []).map((r) => ({ ...r, key: String(r.id) })));
    const [active, setActive] = useState(0);
    const [errors, setErrors] = useState<FieldErrors>({});

    const save = useMutation({
        mutationFn: async () => {
            const payload = rooms.map(({ key: _k, id: _i, ...r }) => ({ ...r, name: { fr: r.name_i18n.fr, en: r.name_i18n.en || null } }));
            return (await api.put<{ data: OwnerProperty }>(`/owner/properties/${property.id}/rooms`, { rooms: payload })).data.data;
        },
        onSuccess: (p) => { setErrors({}); onChange(p); toast(t('dashboard.editor.roomsSaved')); },
        onError: (e) => setErrors(fieldErrors(e)),
    });

    const update = (i: number, patch: Partial<RoomDraft>) => setRooms((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    const preview: Room[] = rooms.map((r) => ({ ...r, name: (locale === 'en' && r.name_i18n.en) || r.name_i18n.fr || t(`rooms.${r.type}`) }));
    const err = (i: number, field: string) => errors[`rooms.${i}.${field}`];

    return (
        <div className="grid gap-5 xl:grid-cols-[1fr_1.1fr]">
            <div className="space-y-3">
                <p className="text-sm text-slate-500">{t('dashboard.editor.roomsHint')}</p>
                {rooms.map((room, i) => (
                    <Card key={room.key} className={cn('p-4', active === i && 'border-ink')}>
                        <div onFocus={() => setActive(i)} onClick={() => setActive(i)} className="grid grid-cols-6 gap-3">
                            <Input wrapperClassName="col-span-6 sm:col-span-3" label={t('dashboard.editor.roomName')} value={room.name_i18n.fr} onChange={(e) => update(i, { name_i18n: { ...room.name_i18n, fr: e.target.value } })} error={err(i, 'name.fr')} />
                            <Input wrapperClassName="col-span-6 sm:col-span-3" label={t('dashboard.editor.roomNameEn')} value={room.name_i18n.en ?? ''} onChange={(e) => update(i, { name_i18n: { ...room.name_i18n, en: e.target.value } })} />
                            <Select wrapperClassName="col-span-3" label={t('dashboard.editor.roomType')} value={room.type} onChange={(e) => update(i, { type: e.target.value as RoomType })}>
                                {ROOM_TYPES.map((v) => <option key={v} value={v}>{t(`rooms.${v}`)}</option>)}
                            </Select>
                            <Select wrapperClassName="col-span-3" label={t('tour.floor')} value={room.floor} onChange={(e) => update(i, { floor: e.target.value as FloorType })}>
                                {FLOORS.map((v) => <option key={v} value={v}>{t(`floors.${v}`)}</option>)}
                            </Select>
                            <Input wrapperClassName="col-span-2" label={t('dashboard.editor.width')} type="number" step="0.1" min={1.5} max={15} value={room.width} onChange={(e) => update(i, { width: Number(e.target.value) })} error={err(i, 'width')} />
                            <Input wrapperClassName="col-span-2" label={t('dashboard.editor.length')} type="number" step="0.1" min={1.5} max={15} value={room.length} onChange={(e) => update(i, { length: Number(e.target.value) })} error={err(i, 'length')} />
                            <Input wrapperClassName="col-span-2" label={t('dashboard.editor.height')} type="number" step="0.1" min={2.2} max={5} value={room.height} onChange={(e) => update(i, { height: Number(e.target.value) })} error={err(i, 'height')} />
                            
                            <Select wrapperClassName="col-span-2" label={t('dashboard.editor.window')} value={room.window_wall} onChange={(e) => update(i, { window_wall: e.target.value as WallSide })}>
                                {WALLS.map((v) => <option key={v} value={v}>{t(`walls.${v}`)}</option>)}
                            </Select>
                            <label className="col-span-2 flex flex-col gap-1.5 text-[13px] font-medium text-slate-700">
                                {t('dashboard.editor.wallColor')}
                                <input type="color" value={room.wall_color} onChange={(e) => update(i, { wall_color: e.target.value.toUpperCase() })} className="h-10 w-full cursor-pointer rounded-md border border-line bg-white p-1" />
                            </label>
                            <div className="col-span-2 flex items-end justify-end">
                                <Button variant="ghost" size="sm" onClick={() => { setRooms(rooms.filter((_, j) => j !== i)); setActive(Math.max(0, i - 1)); }} icon={<Trash2 className="size-4" />}>
                                    {t('common.delete')}
                                </Button>
                            </div>
                        </div>
                    </Card>
                ))}
                <div className="flex justify-between gap-2">
                    <Button variant="secondary" onClick={() => { setRooms([...rooms, newRoom(t)]); setActive(rooms.length); }} icon={<Plus className="size-4" />} disabled={rooms.length >= 12}>
                        {t('dashboard.editor.addRoom')}
                    </Button>
                    <Button onClick={() => save.mutate()} loading={save.isPending}>{t('dashboard.editor.saveRooms')}</Button>
                </div>
                {errors.rooms && <p className="text-sm text-danger">{errors.rooms}</p>}
            </div>
            <div className="xl:sticky xl:top-24 xl:self-start">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{t('dashboard.editor.preview')}</p>
                <Suspense fallback={<Skeleton className="h-[460px]" />}>
                    {preview.length ? (
                        <TourViewer key={preview.length} rooms={preview} initialRoom={active} compact className="h-[460px] rounded-lg border border-line" onRoomChange={setActive} />
                    ) : (
                        <div className="flex h-[460px] items-center justify-center rounded-lg border border-dashed border-line bg-white text-sm text-slate-500">{t('dashboard.editor.noRooms')}</div>
                    )}
                </Suspense>
            </div>
        </div>
    );
}

export default function PropertyEditor() {
    const { id } = useParams();
    const { t } = useTranslation();
    const locale = useLocale();
    const navigate = useNavigate();
    const toast = useToast();
    const client = useQueryClient();
    const [tab, setTab] = useState<Tab>('details');
    const isNew = !id;

    const query = useQuery({
        queryKey: ['owner', 'property', id, locale],
        queryFn: async () => (await api.get<{ data: OwnerProperty }>(`/owner/properties/${id}`)).data.data,
        enabled: !isNew,
    });
    const property = query.data;
    useDocumentTitle(isNew ? t('dashboard.editor.newTitle') : property?.title);

    const destroy = useMutation({
        mutationFn: () => api.delete(`/owner/properties/${id}`),
        onSuccess: () => {
            client.invalidateQueries({ queryKey: ['owner'] });
            toast(t('dashboard.editor.deleted'));
            navigate('/dashboard/properties');
        },
    });

    const updateCache = (p: OwnerProperty) => {
        client.setQueryData(['owner', 'property', String(p.id), locale], p);
        client.invalidateQueries({ queryKey: ['owner', 'properties'] });
        client.invalidateQueries({ queryKey: ['property'] });
    };

    if (!isNew && query.isError) return <ErrorState onRetry={() => query.refetch()} />;
    if (!isNew && !property) return <Skeleton className="h-96" />;

    const tabs: Tab[] = ['details', 'photos', 'rooms'];

    return (
        <>
            <Link to="/dashboard/properties" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink">
                <ArrowLeft className="size-4" /> {t('dashboard.properties.title')}
            </Link>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-sans text-2xl font-semibold tracking-tight">{isNew ? t('dashboard.editor.newTitle') : property!.title}</h1>
                    {property && <p className="mt-1 text-sm text-slate-500">{property.reference}</p>}
                </div>
                {property && (
                    <div className="flex gap-2">
                        {property.is_published && (
                            <a href={`/properties/${property.slug}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-white px-4 text-sm text-ink hover:bg-slate-50">
                                <ExternalLink className="size-4" /> {t('dashboard.properties.openPublic')}
                            </a>
                        )}
                        <Button variant="ghost" onClick={() => window.confirm(t('dashboard.editor.deleteConfirm')) && destroy.mutate()} loading={destroy.isPending} icon={<Trash2 className="size-4" />}>
                            {t('common.delete')}
                        </Button>
                    </div>
                )}
            </div>

            <div className="mb-5 flex gap-1 border-b border-line" role="tablist">
                {tabs.map((key) => (
                    <button key={key} role="tab" aria-selected={tab === key} disabled={isNew && key !== 'details'} onClick={() => setTab(key)}
                        className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                            tab === key ? 'border-ink text-ink' : 'border-transparent text-slate-500 hover:text-ink')}>
                        {t(`dashboard.editor.tabs.${key}`)}
                        {key === 'photos' && property?.images ? ` (${property.images.length})` : ''}
                        {key === 'rooms' && property?.rooms ? ` (${property.rooms.length})` : ''}
                    </button>
                ))}
            </div>
            {isNew && <p className="mb-4 text-sm text-slate-500">{t('dashboard.editor.saveFirst')}</p>}

            {tab === 'details' && (
                <DetailsTab
                    key={property?.id ?? 'new'}
                    property={property}
                    onSaved={(p, created) => {
                        updateCache(p);
                        if (created) {
                            toast(t('dashboard.editor.created'));
                            navigate(`/dashboard/properties/${p.id}`, { replace: true });
                            setTab('photos');
                        } else {
                            toast(t('dashboard.editor.saved'));
                        }
                    }}
                />
            )}
            {tab === 'photos' && property && <PhotosTab property={property} onChange={updateCache} />}
            {tab === 'rooms' && property && <RoomsTab key={property.id} property={property} onChange={updateCache} />}
        </>
    );
}
