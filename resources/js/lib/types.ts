export type Locale = 'fr' | 'en';
export type Translatable = { fr: string; en?: string | null };

export type PropertyType = 'villa' | 'apartment' | 'house' | 'studio' | 'office' | 'land';
export type Transaction = 'rent' | 'sale';
export type PropertyStatus = 'draft' | 'available' | 'rented' | 'sold';
export type RoomType = 'living' | 'bedroom' | 'kitchen' | 'bathroom' | 'office' | 'dining';
export type FloorType = 'wood' | 'tile' | 'marble' | 'concrete';
export type WallSide = 'n' | 's' | 'e' | 'w';

export interface Room {
    id?: number;
    name: string;
    name_i18n: Translatable;
    type: RoomType;
    width: number;
    length: number;
    height: number;
    floor: FloorType;
    wall_color: string;
    window_wall: WallSide;
}

export interface Property {
    id: number;
    reference: string;
    slug: string;
    title: string;
    description: string | null;
    type: PropertyType;
    transaction: Transaction;
    status: PropertyStatus;
    price: number;
    city: string;
    district: string | null;
    latitude: number | null;
    longitude: number | null;
    surface: number;
    bedrooms: number;
    bathrooms: number;
    year_built: number | null;
    furnished: boolean;
    features: string[];
    is_featured: boolean;
    cover?: string | null;
    images?: { id: number; url: string }[];
    rooms?: Room[];
    rooms_count?: number;
    has_tour?: boolean;
    published_at: string | null;
}

export interface OwnerProperty extends Property {
    title_i18n: Translatable;
    description_i18n: Translatable | null;
    address: string | null;
    views_count: number;
    is_published: boolean;
    owner?: { id: number; name: string };
    active_lease?: { id: number; tenant: string; monthly_rent: number } | null;
    created_at: string;
}

export interface Paginated<T> {
    data: T[];
    meta: { current_page: number; last_page: number; total: number; per_page: number };
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'owner';
    company: string | null;
    is_demo: boolean;
}

export interface Tenant {
    id: number;
    full_name: string;
    email: string | null;
    phone: string;
    profession: string | null;
    id_number: string | null;
    notes: string | null;
    active_leases: { id: number; property: string | null; monthly_rent: number }[];
}

export interface Lease {
    id: number;
    status: 'active' | 'ended';
    start_date: string;
    end_date: string | null;
    monthly_rent: number;
    deposit: number;
    payment_day: number;
    property?: { id: number; reference: string; title: string; city: string };
    tenant?: { id: number; full_name: string; phone: string };
    balance?: number;
}

export type PaymentStatus = 'paid' | 'partial' | 'overdue' | 'pending';
export type PaymentMethod = 'cash' | 'mobile_money' | 'bank_transfer' | 'card';

export interface RentPayment {
    id: number;
    period: string;
    due_date: string;
    amount_due: number;
    amount_paid: number;
    balance: number;
    paid_at: string | null;
    method: PaymentMethod | null;
    receipt_number: string | null;
    status: PaymentStatus;
    lease?: Lease;
}

export interface VisitRequest {
    id: number;
    name: string;
    email: string;
    phone: string;
    preferred_date: string;
    time_slot: 'morning' | 'afternoon' | 'evening';
    mode: 'onsite' | 'video';
    message: string | null;
    status: 'pending' | 'confirmed' | 'declined' | 'done';
    created_at: string;
    property: { reference: string; title: string; slug: string } | null;
}

export interface ContactMessage {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    subject: 'buy' | 'rent' | 'management' | 'other';
    message: string;
    read: boolean;
    created_at: string;
    property: string | null;
}

export interface MaintenanceTicket {
    id: number;
    title: string;
    description: string | null;
    priority: 'low' | 'normal' | 'urgent';
    status: 'open' | 'in_progress' | 'resolved';
    cost: number | null;
    created_at: string;
    resolved_at: string | null;
    property: { id: number; label: string } | null;
}

export interface PropertyOption {
    id: number;
    label: string;
    transaction: Transaction;
    price: number;
    status: PropertyStatus;
}
