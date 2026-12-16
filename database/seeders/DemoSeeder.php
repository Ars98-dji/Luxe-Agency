<?php

namespace Database\Seeders;

use App\Models\ContactMessage;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\Property;
use App\Models\RentPayment;
use App\Models\Tenant;
use App\Models\User;
use App\Models\VisitRequest;
use App\Support\RentLedger;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Realistic demo data for a West African agency (prices in XOF).
 * Safe to run repeatedly: users are upserted, everything else is recreated by the installer.
 */
class DemoSeeder extends Seeder
{
    private const IMG = 'https://images.unsplash.com/photo-%s?auto=format&fit=crop&w=1600&q=80';

    public function run(): void
    {
        $agency = User::updateOrCreate(['email' => config('admin.email')], [
            'name' => 'Agence Luxe',
            'password' => config('admin.password') ?: Str::random(40),
            'role' => User::ROLE_ADMIN,
            'company' => 'Luxe Agency',
            'phone' => '+229 01 97 00 00 00',
        ]);
        $koffi = User::updateOrCreate(['email' => 'koffi.mensah@example.com'], [
            'name' => 'Koffi Mensah', 'password' => Str::random(32), 'role' => User::ROLE_OWNER, 'phone' => '+229 01 96 12 34 56',
        ]);
        $aicha = User::updateOrCreate(['email' => 'aicha.diallo@example.com'], [
            'name' => 'Aïcha Diallo', 'password' => Str::random(32), 'role' => User::ROLE_OWNER, 'phone' => '+225 07 08 45 12 90',
        ]);

        $owners = ['agency' => $agency, 'koffi' => $koffi, 'aicha' => $aicha];
        $properties = [];
        foreach ($this->properties() as $i => $data) {
            $images = $data['images'];
            $rooms = $data['rooms'] ?? [];
            $owner = $owners[$data['owner']];
            unset($data['images'], $data['rooms'], $data['owner']);

            $property = Property::create([
                ...$data,
                'owner_id' => $owner->id,
                'reference' => sprintf('LA-%04d', $i + 101),
                'published_at' => $data['status'] === 'draft' ? null : now()->subDays(60 - $i * 4),
            ]);

            foreach ($images as $position => $photo) {
                $property->images()->create(['path' => sprintf(self::IMG, $photo), 'position' => $position, 'is_seed' => true]);
            }
            foreach ($rooms as $position => $room) {
                $property->rooms()->create([...$room, 'position' => $position]);
            }
            $properties[$data['slug']] = $property;
        }

        $this->seedRentals($properties, $owners);
        $this->seedInbound($properties);
    }

    private function seedRentals(array $properties, array $owners): void
    {
        $tenants = [
            ['agency', 'Serge Adjovi', 'serge.adjovi@example.com', '+229 01 97 45 21 08', 'Ingénieur télécoms'],
            ['agency', 'Mariam Koné', 'mariam.kone@example.com', '+225 07 58 33 10 47', 'Consultante RH'],
            ['agency', 'David Laurent', 'd.laurent@example.com', '+229 01 61 22 87 30', 'Expatrié, ONG'],
            ['koffi', 'Estelle Houngbédji', 'estelle.h@example.com', '+229 01 95 78 14 66', 'Pharmacienne'],
            ['aicha', 'Yao Kouassi', 'yao.kouassi@example.com', '+225 05 44 90 21 13', 'Chef de projet'],
            ['agency', 'Nadia Amoussou', null, '+228 90 12 45 78', 'Étudiante'],
            ['agency', 'Cabinet Akomedi', 'contact@akomedi.example.com', '+229 21 30 44 55', 'Cabinet comptable'],
        ];

        $created = [];
        foreach ($tenants as [$owner, $name, $email, $phone, $job]) {
            $created[$name] = Tenant::create([
                'owner_id' => $owners[$owner]->id, 'full_name' => $name, 'email' => $email,
                'phone' => $phone, 'profession' => $job,
            ]);
        }

        // [property slug, tenant, months ago it started, rent, months left unpaid, partial month]
        $leases = [
            ['appartement-standing-haie-vive', 'Serge Adjovi', 14, 450000, 0, false],
            ['residence-les-palmiers-cocody', 'Mariam Koné', 9, 650000, 1, false],
            ['villa-contemporaine-fidjrosse', 'David Laurent', 20, 1200000, 0, true],
            ['duplex-cadjehoun', 'Estelle Houngbédji', 6, 380000, 2, false],
            ['appartement-riviera-golf', 'Yao Kouassi', 11, 550000, 0, false],
            ['studio-meuble-be-kpota', 'Nadia Amoussou', 4, 120000, 1, false],
            ['plateau-bureaux-ganhi', 'Cabinet Akomedi', 16, 900000, 0, false],
        ];

        foreach ($leases as [$slug, $tenantName, $monthsAgo, $rent, $unpaid, $partial]) {
            $tenant = $created[$tenantName];
            $start = now()->subMonths($monthsAgo)->startOfMonth()->addDays(rand(0, 9));

            $lease = Lease::create([
                'property_id' => $properties[$slug]->id,
                'tenant_id' => $tenant->id,
                'start_date' => $start,
                'end_date' => $monthsAgo > 10 ? $start->copy()->addYears(2) : $start->copy()->addYear(),
                'monthly_rent' => $rent,
                'deposit' => $rent * 2,
                'payment_day' => 5,
                'status' => Lease::STATUS_ACTIVE,
            ]);
            $properties[$slug]->update(['status' => 'rented']);
            RentLedger::backfill($lease);

            $payments = $lease->payments()->reorder('period')->get();
            $paidCount = $payments->count() - $unpaid;
            foreach ($payments->take($paidCount) as $payment) {
                $isPartial = $partial && $payment->is($payments->get($paidCount - 1));
                $this->settle($payment, $isPartial ? (int) ($payment->amount_due * 0.5) : $payment->amount_due);
            }
        }
    }

    private function settle(RentPayment $payment, int $amount): void
    {
        $payment->amount_paid = $amount;
        $payment->paid_at = $payment->due_date->copy()->addDays(rand(-4, 6))->min(today());
        $payment->method = collect(RentPayment::METHODS)->random();
        if ($amount >= $payment->amount_due) {
            $payment->receipt_number = RentLedger::nextReceiptNumber();
        }
        $payment->save();
    }

    private function seedInbound(array $properties): void
    {
        $visits = [
            ['villa-azure-haie-vive', 'Rodrigue Ahouansou', 'r.ahouansou@example.com', '+229 01 66 45 32 10', 2, 'morning', 'onsite', 'pending', 'Je souhaite visiter avec mon architecte.'],
            ['penthouse-horizon-cocody', 'Claire Martin', 'claire.martin@example.com', '+33 6 12 45 78 90', 3, 'afternoon', 'video', 'pending', 'I live in Paris, a video tour would be perfect.'],
            ['maison-familiale-calavi', 'Fabrice Gbaguidi', 'fabrice.g@example.com', '+229 01 94 77 21 03', 5, 'evening', 'onsite', 'confirmed', null],
            ['loft-agoe', 'Kossi Agbeko', 'kossi.agbeko@example.com', '+228 91 22 33 44', 1, 'morning', 'onsite', 'pending', 'Le loft est-il disponible dès le mois prochain ?'],
            ['villa-azure-haie-vive', 'Ibrahim Touré', 'ibrahim.toure@example.com', '+225 07 77 12 12 90', -6, 'afternoon', 'onsite', 'done', null],
            ['residence-akpakpa', 'Léa Dossou', 'lea.dossou@example.com', '+229 01 52 63 74 85', 7, 'afternoon', 'video', 'pending', null],
        ];
        foreach ($visits as [$slug, $name, $email, $phone, $inDays, $slot, $mode, $status, $message]) {
            VisitRequest::create([
                'property_id' => $properties[$slug]->id, 'name' => $name, 'email' => $email, 'phone' => $phone,
                'preferred_date' => today()->addDays($inDays), 'time_slot' => $slot, 'mode' => $mode,
                'status' => $status, 'message' => $message,
            ]);
        }

        $messages = [
            [null, 'Bernard Zinsou', 'bernard.zinsou@example.com', 'management', "Bonjour, je possède trois appartements à Calavi et je cherche une agence pour la gestion locative complète (encaissement, état des lieux, entretien). Quels sont vos honoraires ?", false],
            ['penthouse-horizon-cocody', 'Sarah Johnson', 'sarah.j@example.com', 'buy', 'Hello, is the price negotiable for a cash buyer? I would also like the land title details.', false],
            [null, 'Hervé Kpadonou', 'herve.k@example.com', 'rent', "Je cherche une villa de 4 chambres meublée à Cotonou pour une mission de 2 ans, budget autour de 1 500 000 FCFA.", true],
        ];
        foreach ($messages as [$slug, $name, $email, $subject, $text, $read]) {
            ContactMessage::create([
                'property_id' => $slug ? $properties[$slug]->id : null, 'name' => $name, 'email' => $email,
                'subject' => $subject, 'message' => $text, 'read_at' => $read ? now()->subDay() : null,
            ]);
        }

        $tickets = [
            ['duplex-cadjehoun', 'Fuite sous l\'évier de la cuisine', 'Signalée par la locataire, le plombier passe jeudi.', 'urgent', 'in_progress', null],
            ['villa-contemporaine-fidjrosse', 'Entretien annuel de la piscine', null, 'normal', 'open', null],
            ['appartement-standing-haie-vive', 'Remplacement du climatiseur du salon', 'Unité Samsung 18 000 BTU installée.', 'normal', 'resolved', 385000],
            ['residence-les-palmiers-cocody', 'Groupe électrogène : révision', null, 'low', 'open', null],
        ];
        foreach ($tickets as [$slug, $title, $desc, $priority, $status, $cost]) {
            MaintenanceTicket::create([
                'property_id' => $properties[$slug]->id, 'title' => $title, 'description' => $desc,
                'priority' => $priority, 'status' => $status, 'cost' => $cost,
                'resolved_at' => $status === 'resolved' ? now()->subDays(12) : null,
            ]);
        }
    }

    private function properties(): array
    {
        return [
            [
                'owner' => 'agency', 'slug' => 'villa-azure-haie-vive', 'type' => 'villa', 'transaction' => 'sale', 'status' => 'available',
                'title' => ['fr' => 'Villa Azure', 'en' => 'Villa Azure'],
                'description' => [
                    'fr' => "Villa d'architecte de 420 m² sur une parcelle de 800 m² à Haie Vive, à deux pas des ambassades. Grandes baies vitrées sur le jardin, piscine à débordement, suite parentale avec dressing et bureau indépendant. Titre foncier disponible.",
                    'en' => 'Architect-designed 420 m² villa on an 800 m² plot in Haie Vive, a short walk from the embassies. Floor-to-ceiling windows onto the garden, infinity pool, master suite with walk-in closet and a separate study. Land title available.',
                ],
                'price' => 650000000, 'city' => 'Cotonou', 'district' => 'Haie Vive', 'latitude' => 6.3602, 'longitude' => 2.3936,
                'surface' => 420, 'bedrooms' => 5, 'bathrooms' => 5, 'year_built' => 2021, 'furnished' => false, 'is_featured' => true,
                'features' => ['pool', 'garden', 'parking', 'security', 'generator', 'air_conditioning', 'fitted_kitchen'],
                'images' => ['1613490493576-7fde63acd811', '1600607687644-c7171b42498f', '1600566753190-17f0baa2a6c3', '1616594039964-ae9021a400a0', '1552321554-5fefe8c9ef14'],
                'rooms' => [
                    ['name' => ['fr' => 'Séjour', 'en' => 'Living room'], 'type' => 'living', 'width' => 7.5, 'length' => 6, 'height' => 3.2, 'floor' => 'marble', 'wall_color' => '#F1ECE3', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Suite parentale', 'en' => 'Master suite'], 'type' => 'bedroom', 'width' => 5.2, 'length' => 4.6, 'height' => 3.0, 'floor' => 'wood', 'wall_color' => '#E8E1D5', 'window_wall' => 'e'],
                    ['name' => ['fr' => 'Cuisine', 'en' => 'Kitchen'], 'type' => 'kitchen', 'width' => 4.5, 'length' => 3.8, 'height' => 3.0, 'floor' => 'tile', 'wall_color' => '#F4F2EE', 'window_wall' => 'n'],
                    ['name' => ['fr' => 'Bureau', 'en' => 'Study'], 'type' => 'office', 'width' => 3.6, 'length' => 3.4, 'height' => 3.0, 'floor' => 'wood', 'wall_color' => '#DCE3E1', 'window_wall' => 'w'],
                ],
            ],
            [
                'owner' => 'aicha', 'slug' => 'penthouse-horizon-cocody', 'type' => 'apartment', 'transaction' => 'sale', 'status' => 'available',
                'title' => ['fr' => 'Penthouse Horizon', 'en' => 'Horizon Penthouse'],
                'description' => [
                    'fr' => "Dernier étage d'une résidence sécurisée de Cocody Ambassades. 260 m² avec une terrasse de 90 m² face à la lagune, ascenseur privatif et deux places de parking. Livré entièrement rénové.",
                    'en' => 'Top floor of a gated residence in Cocody Ambassades. 260 m² with a 90 m² terrace overlooking the lagoon, private lift access and two parking spaces. Delivered fully renovated.',
                ],
                'price' => 480000000, 'city' => 'Abidjan', 'district' => 'Cocody Ambassades', 'latitude' => 5.3420, 'longitude' => -3.9880,
                'surface' => 260, 'bedrooms' => 4, 'bathrooms' => 3, 'year_built' => 2018, 'furnished' => false, 'is_featured' => true,
                'features' => ['terrace', 'elevator', 'parking', 'security', 'air_conditioning', 'generator'],
                'images' => ['1512917774080-9991f1c4c750', '1600210492486-724fe5c67fb0', '1600573472550-8090b5e0745e', '1631049307264-da0ec9d70304'],
                'rooms' => [
                    ['name' => ['fr' => 'Séjour panoramique', 'en' => 'Panoramic lounge'], 'type' => 'living', 'width' => 8, 'length' => 5.5, 'height' => 3.0, 'floor' => 'wood', 'wall_color' => '#EEEAE2', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Salle à manger', 'en' => 'Dining room'], 'type' => 'dining', 'width' => 4.5, 'length' => 4, 'height' => 3.0, 'floor' => 'wood', 'wall_color' => '#E6DDD0', 'window_wall' => 'e'],
                    ['name' => ['fr' => 'Chambre principale', 'en' => 'Main bedroom'], 'type' => 'bedroom', 'width' => 4.8, 'length' => 4.2, 'height' => 2.8, 'floor' => 'wood', 'wall_color' => '#D9DED8', 'window_wall' => 'n'],
                ],
            ],
            [
                'owner' => 'agency', 'slug' => 'appartement-standing-haie-vive', 'type' => 'apartment', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Appartement de standing', 'en' => 'Upscale apartment'],
                'description' => [
                    'fr' => '3 pièces de 120 m² au 2e étage, climatisé, avec balcon, gardiennage 24 h/24 et groupe électrogène. Idéal pour un cadre ou un couple.',
                    'en' => '120 m² two-bedroom apartment on the 2nd floor, air-conditioned, with a balcony, 24/7 guard and backup generator. Ideal for a professional or a couple.',
                ],
                'price' => 450000, 'city' => 'Cotonou', 'district' => 'Haie Vive', 'latitude' => 6.3591, 'longitude' => 2.3961,
                'surface' => 120, 'bedrooms' => 2, 'bathrooms' => 2, 'year_built' => 2019, 'furnished' => true, 'is_featured' => false,
                'features' => ['air_conditioning', 'security', 'generator', 'parking', 'water_tank'],
                'images' => ['1522708323590-d24dbb6b0267', '1502672260266-1c1ef2d93688', '1505691938895-1758d7feb511'],
                'rooms' => [
                    ['name' => ['fr' => 'Salon', 'en' => 'Living room'], 'type' => 'living', 'width' => 5.5, 'length' => 4.5, 'height' => 2.8, 'floor' => 'tile', 'wall_color' => '#F1ECE3', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Chambre 1', 'en' => 'Bedroom 1'], 'type' => 'bedroom', 'width' => 4, 'length' => 3.6, 'height' => 2.8, 'floor' => 'tile', 'wall_color' => '#E3E7EA', 'window_wall' => 'e'],
                    ['name' => ['fr' => 'Chambre 2', 'en' => 'Bedroom 2'], 'type' => 'bedroom', 'width' => 3.5, 'length' => 3.2, 'height' => 2.8, 'floor' => 'tile', 'wall_color' => '#EDE4D8', 'window_wall' => 'w'],
                ],
            ],
            [
                'owner' => 'agency', 'slug' => 'villa-contemporaine-fidjrosse', 'type' => 'villa', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Villa contemporaine en bord de mer', 'en' => 'Contemporary beachside villa'],
                'description' => [
                    'fr' => "Villa de 4 chambres à 300 m de la plage de Fidjrossè. Piscine, jardin tropical, cuisine équipée et logement de gardien. Bail de 2 ans minimum.",
                    'en' => 'Four-bedroom villa 300 m from Fidjrossè beach. Pool, tropical garden, fitted kitchen and caretaker lodge. Two-year minimum lease.',
                ],
                'price' => 1200000, 'city' => 'Cotonou', 'district' => 'Fidjrossè', 'latitude' => 6.3555, 'longitude' => 2.3540,
                'surface' => 310, 'bedrooms' => 4, 'bathrooms' => 4, 'year_built' => 2020, 'furnished' => true, 'is_featured' => true,
                'features' => ['pool', 'garden', 'sea_view', 'security', 'generator', 'fitted_kitchen', 'air_conditioning'],
                'images' => ['1613977257363-707ba9348227', '1600585154526-990dced4db0d', '1600566753086-00f18fb6b3ea', '1556909114-f6e7ad7d3136'],
                'rooms' => [
                    ['name' => ['fr' => 'Séjour ouvert', 'en' => 'Open-plan living'], 'type' => 'living', 'width' => 8.5, 'length' => 6.5, 'height' => 3.4, 'floor' => 'concrete', 'wall_color' => '#F3EFE8', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Chambre vue mer', 'en' => 'Sea-view bedroom'], 'type' => 'bedroom', 'width' => 4.8, 'length' => 4.4, 'height' => 3.0, 'floor' => 'wood', 'wall_color' => '#DDE6E8', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Cuisine', 'en' => 'Kitchen'], 'type' => 'kitchen', 'width' => 4.2, 'length' => 3.6, 'height' => 3.0, 'floor' => 'tile', 'wall_color' => '#F4F2EE', 'window_wall' => 'n'],
                    ['name' => ['fr' => 'Salle de bain', 'en' => 'Bathroom'], 'type' => 'bathroom', 'width' => 3.2, 'length' => 2.6, 'height' => 2.8, 'floor' => 'marble', 'wall_color' => '#EEF0EF', 'window_wall' => 'e'],
                ],
            ],
            [
                'owner' => 'aicha', 'slug' => 'residence-les-palmiers-cocody', 'type' => 'house', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Résidence Les Palmiers', 'en' => 'Les Palmiers residence'],
                'description' => [
                    'fr' => 'Maison de ville de 4 pièces dans une cité fermée de la Riviera 3. Jardin privatif, garage, quartier calme proche des écoles internationales.',
                    'en' => 'Three-bedroom townhouse in a gated community in Riviera 3. Private garden, garage, quiet area close to international schools.',
                ],
                'price' => 650000, 'city' => 'Abidjan', 'district' => 'Riviera 3', 'latitude' => 5.3650, 'longitude' => -3.9600,
                'surface' => 180, 'bedrooms' => 3, 'bathrooms' => 3, 'year_built' => 2016, 'furnished' => false, 'is_featured' => false,
                'features' => ['garden', 'parking', 'security', 'generator', 'water_tank'],
                'images' => ['1570129477492-45c003edd2be', '1600121848594-d8644e57abab', '1586023492125-27b2c045efd7'],
            ],
            [
                'owner' => 'koffi', 'slug' => 'duplex-cadjehoun', 'type' => 'apartment', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Duplex lumineux', 'en' => 'Bright duplex'],
                'description' => [
                    'fr' => 'Duplex de 140 m² près de l\'aéroport, deux chambres à l\'étage, grande pièce de vie et terrasse. Charges d\'eau comprises.',
                    'en' => '140 m² duplex near the airport, two upstairs bedrooms, large living area and terrace. Water charges included.',
                ],
                'price' => 380000, 'city' => 'Cotonou', 'district' => 'Cadjèhoun', 'latitude' => 6.3660, 'longitude' => 2.3870,
                'surface' => 140, 'bedrooms' => 2, 'bathrooms' => 2, 'year_built' => 2015, 'furnished' => false, 'is_featured' => false,
                'features' => ['terrace', 'parking', 'water_tank'],
                'images' => ['1560448204-e02f11c3d0e2', '1493809842364-78817add7ffb', '1484154218962-a197022b5858'],
                'rooms' => [
                    ['name' => ['fr' => 'Pièce de vie', 'en' => 'Living area'], 'type' => 'living', 'width' => 6.5, 'length' => 5, 'height' => 2.8, 'floor' => 'tile', 'wall_color' => '#F2EEE6', 'window_wall' => 'w'],
                    ['name' => ['fr' => 'Chambre', 'en' => 'Bedroom'], 'type' => 'bedroom', 'width' => 3.8, 'length' => 3.5, 'height' => 2.6, 'floor' => 'wood', 'wall_color' => '#E5E0EA', 'window_wall' => 'n'],
                ],
            ],
            [
                'owner' => 'aicha', 'slug' => 'appartement-riviera-golf', 'type' => 'apartment', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Appartement Riviera Golf', 'en' => 'Riviera Golf apartment'],
                'description' => [
                    'fr' => 'Appartement de 3 chambres avec vue sur le golf, résidence avec piscine commune et salle de sport.',
                    'en' => 'Three-bedroom apartment overlooking the golf course, in a residence with a shared pool and gym.',
                ],
                'price' => 550000, 'city' => 'Abidjan', 'district' => 'Riviera Golf', 'latitude' => 5.3560, 'longitude' => -3.9690,
                'surface' => 150, 'bedrooms' => 3, 'bathrooms' => 2, 'year_built' => 2017, 'furnished' => false, 'is_featured' => false,
                'features' => ['pool', 'gym', 'elevator', 'security', 'parking'],
                'images' => ['1600607687920-4e2a09cf159d', '1600210492486-724fe5c67fb0'],
            ],
            [
                'owner' => 'agency', 'slug' => 'studio-meuble-be-kpota', 'type' => 'studio', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Studio meublé', 'en' => 'Furnished studio'],
                'description' => [
                    'fr' => 'Studio de 35 m² entièrement meublé, internet fibre inclus. Parfait pour un étudiant ou un séjour professionnel.',
                    'en' => 'Fully furnished 35 m² studio with fibre internet included. Perfect for a student or a work stay.',
                ],
                'price' => 120000, 'city' => 'Lomé', 'district' => 'Bè Kpota', 'latitude' => 6.1500, 'longitude' => 1.2500,
                'surface' => 35, 'bedrooms' => 1, 'bathrooms' => 1, 'year_built' => 2022, 'furnished' => true, 'is_featured' => false,
                'features' => ['air_conditioning', 'security'],
                'images' => ['1560185007-cde436f6a4d0', '1505691938895-1758d7feb511'],
                'rooms' => [
                    ['name' => ['fr' => 'Studio', 'en' => 'Studio'], 'type' => 'bedroom', 'width' => 5.5, 'length' => 4.5, 'height' => 2.7, 'floor' => 'wood', 'wall_color' => '#ECE6DC', 'window_wall' => 's'],
                ],
            ],
            [
                'owner' => 'agency', 'slug' => 'plateau-bureaux-ganhi', 'type' => 'office', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Plateau de bureaux', 'en' => 'Open-plan office floor'],
                'description' => [
                    'fr' => 'Plateau de 220 m² au cœur du quartier d\'affaires de Ganhi, cloisonnable, fibre optique, ascenseur et parking visiteurs.',
                    'en' => '220 m² office floor in the heart of the Ganhi business district, can be partitioned, fibre, lift and visitor parking.',
                ],
                'price' => 900000, 'city' => 'Cotonou', 'district' => 'Ganhi', 'latitude' => 6.3530, 'longitude' => 2.4330,
                'surface' => 220, 'bedrooms' => 0, 'bathrooms' => 2, 'year_built' => 2012, 'furnished' => false, 'is_featured' => false,
                'features' => ['elevator', 'parking', 'generator', 'air_conditioning', 'security'],
                'images' => ['1497366216548-37526070297c', '1497366811353-6870744d04b2'],
                'rooms' => [
                    ['name' => ['fr' => 'Open space', 'en' => 'Open space'], 'type' => 'office', 'width' => 10, 'length' => 7, 'height' => 3.0, 'floor' => 'concrete', 'wall_color' => '#EEF0F0', 'window_wall' => 's'],
                ],
            ],
            [
                'owner' => 'koffi', 'slug' => 'maison-familiale-calavi', 'type' => 'house', 'transaction' => 'sale', 'status' => 'available',
                'title' => ['fr' => 'Maison familiale avec jardin', 'en' => 'Family home with garden'],
                'description' => [
                    'fr' => 'Maison de plain-pied de 4 chambres sur 500 m², quartier résidentiel calme d\'Abomey-Calavi, proche de l\'université. Forage et citerne.',
                    'en' => 'Single-storey four-bedroom house on 500 m² in a quiet residential area of Abomey-Calavi, near the university. Borehole and water tank.',
                ],
                'price' => 85000000, 'city' => 'Abomey-Calavi', 'district' => 'Tankpè', 'latitude' => 6.4480, 'longitude' => 2.3550,
                'surface' => 190, 'bedrooms' => 4, 'bathrooms' => 2, 'year_built' => 2014, 'furnished' => false, 'is_featured' => false,
                'features' => ['garden', 'parking', 'water_tank'],
                'images' => ['1568605114967-8130f3a36994', '1600585154340-be6161a56a0c'],
                'rooms' => [
                    ['name' => ['fr' => 'Salon', 'en' => 'Living room'], 'type' => 'living', 'width' => 6, 'length' => 5, 'height' => 3.0, 'floor' => 'tile', 'wall_color' => '#EFE7DA', 'window_wall' => 's'],
                    ['name' => ['fr' => 'Chambre des enfants', 'en' => "Children's room"], 'type' => 'bedroom', 'width' => 3.8, 'length' => 3.4, 'height' => 3.0, 'floor' => 'tile', 'wall_color' => '#DFE8E2', 'window_wall' => 'e'],
                ],
            ],
            [
                'owner' => 'agency', 'slug' => 'loft-agoe', 'type' => 'apartment', 'transaction' => 'rent', 'status' => 'available',
                'title' => ['fr' => 'Loft industriel', 'en' => 'Industrial loft'],
                'description' => [
                    'fr' => 'Loft de 110 m² avec mezzanine, grandes hauteurs sous plafond et cuisine ouverte. Quartier en plein essor.',
                    'en' => '110 m² loft with a mezzanine, high ceilings and an open kitchen. Up-and-coming neighbourhood.',
                ],
                'price' => 350000, 'city' => 'Lomé', 'district' => 'Agoè', 'latitude' => 6.2050, 'longitude' => 1.2120,
                'surface' => 110, 'bedrooms' => 2, 'bathrooms' => 1, 'year_built' => 2021, 'furnished' => false, 'is_featured' => true,
                'features' => ['fitted_kitchen', 'parking', 'security'],
                'images' => ['1515263487990-61b07816b324', '1600566753190-17f0baa2a6c3'],
                'rooms' => [
                    ['name' => ['fr' => 'Loft', 'en' => 'Loft'], 'type' => 'living', 'width' => 9, 'length' => 6, 'height' => 4.5, 'floor' => 'concrete', 'wall_color' => '#E7E3DD', 'window_wall' => 'n'],
                    ['name' => ['fr' => 'Cuisine ouverte', 'en' => 'Open kitchen'], 'type' => 'kitchen', 'width' => 4, 'length' => 3, 'height' => 4.5, 'floor' => 'concrete', 'wall_color' => '#E7E3DD', 'window_wall' => 'w'],
                ],
            ],
            [
                'owner' => 'koffi', 'slug' => 'residence-akpakpa', 'type' => 'house', 'transaction' => 'sale', 'status' => 'available',
                'title' => ['fr' => 'Immeuble de rapport', 'en' => 'Income-producing building'],
                'description' => [
                    'fr' => 'Immeuble R+2 de 6 appartements entièrement loués, rendement brut de 9 %. Vendu avec les baux en cours.',
                    'en' => 'Three-storey building with six fully let apartments, 9% gross yield. Sold with the current leases.',
                ],
                'price' => 210000000, 'city' => 'Cotonou', 'district' => 'Akpakpa', 'latitude' => 6.3700, 'longitude' => 2.4520,
                'surface' => 480, 'bedrooms' => 12, 'bathrooms' => 6, 'year_built' => 2010, 'furnished' => false, 'is_featured' => false,
                'features' => ['parking', 'water_tank', 'security'],
                'images' => ['1580587771525-78b9dba3b914', '1599809275671-b5942cabc7a2'],
            ],
            [
                'owner' => 'aicha', 'slug' => 'villa-marcory-zone-4', 'type' => 'villa', 'transaction' => 'sale', 'status' => 'sold',
                'title' => ['fr' => 'Villa Zone 4', 'en' => 'Zone 4 villa'],
                'description' => [
                    'fr' => 'Villa de 5 chambres à Marcory Zone 4, vendue en 2026.',
                    'en' => 'Five-bedroom villa in Marcory Zone 4, sold in 2026.',
                ],
                'price' => 390000000, 'city' => 'Abidjan', 'district' => 'Marcory Zone 4', 'latitude' => 5.3030, 'longitude' => -3.9810,
                'surface' => 350, 'bedrooms' => 5, 'bathrooms' => 4, 'year_built' => 2012, 'furnished' => false, 'is_featured' => false,
                'features' => ['pool', 'garden', 'security'],
                'images' => ['1605276374104-dee2a0ed3cd6', '1564013799919-ab600027ffc6'],
            ],
            [
                'owner' => 'agency', 'slug' => 'terrain-porto-novo', 'type' => 'land', 'transaction' => 'sale', 'status' => 'available',
                'title' => ['fr' => 'Terrain titré de 1 000 m²', 'en' => '1,000 m² titled plot'],
                'description' => [
                    'fr' => 'Parcelle plate avec titre foncier, viabilisée (eau, électricité), à 10 minutes du centre de Porto-Novo.',
                    'en' => 'Flat plot with land title, serviced (water, power), 10 minutes from Porto-Novo city centre.',
                ],
                'price' => 35000000, 'city' => 'Porto-Novo', 'district' => 'Ouando', 'latitude' => 6.5070, 'longitude' => 2.6150,
                'surface' => 1000, 'bedrooms' => 0, 'bathrooms' => 0, 'year_built' => null, 'furnished' => false, 'is_featured' => false,
                'features' => [],
                'images' => ['1500382017468-9049fed747ef'],
            ],
            [
                'owner' => 'agency', 'slug' => 'villa-en-renovation', 'type' => 'villa', 'transaction' => 'rent', 'status' => 'draft',
                'title' => ['fr' => 'Villa en cours de rénovation', 'en' => 'Villa under renovation'],
                'description' => ['fr' => 'Annonce en préparation.', 'en' => 'Listing in preparation.'],
                'price' => 800000, 'city' => 'Cotonou', 'district' => 'Cocotiers', 'latitude' => 6.3640, 'longitude' => 2.4010,
                'surface' => 260, 'bedrooms' => 4, 'bathrooms' => 3, 'year_built' => 2008, 'furnished' => false, 'is_featured' => false,
                'features' => ['garden', 'parking'],
                'images' => ['1600047509807-ba8f99d2cdde'],
            ],
        ];
    }
}
