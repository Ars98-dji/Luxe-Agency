<?php

namespace Tests\Feature;

use App\Models\Lease;
use App\Models\Property;
use App\Models\RentPayment;
use App\Models\Tenant;
use App\Models\User;
use App\Support\DemoReset;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OwnerAreaTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $koffi;
    private User $aicha;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DemoSeeder::class);
        $this->admin = User::where('email', config('demo.email'))->first();
        $this->koffi = User::where('email', 'koffi.mensah@example.com')->first();
        $this->aicha = User::where('email', 'aicha.diallo@example.com')->first();
    }

    public function test_guests_are_rejected(): void
    {
        $this->getJson('/api/owner/overview')->assertUnauthorized();
        $this->getJson('/api/session')->assertOk()->assertJsonPath('user', null);
    }

    public function test_login_with_wrong_password_fails(): void
    {
        $this->postJson('/api/login', ['email' => config('demo.email'), 'password' => 'nope'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_demo_login_works(): void
    {
        $this->postJson('/api/login', ['email' => config('demo.email'), 'password' => config('demo.password')])
            ->assertOk()->assertJsonPath('user.is_demo', true);
        $this->getJson('/api/owner/overview')->assertOk()->assertJsonStructure(['kpis', 'revenue', 'overdue']);
    }

    public function test_owners_only_see_their_own_data(): void
    {
        $koffiTenant = Tenant::where('owner_id', $this->koffi->id)->first();
        $koffiProperty = Property::where('owner_id', $this->koffi->id)->first();

        $this->actingAs($this->aicha);
        $this->getJson("/api/owner/properties/{$koffiProperty->id}")->assertNotFound();
        $this->putJson("/api/owner/tenants/{$koffiTenant->id}", ['full_name' => 'X', 'phone' => '12345678'])->assertNotFound();

        $ids = collect($this->getJson('/api/owner/properties')->json('data'))->pluck('id');
        $this->assertEqualsCanonicalizing(Property::where('owner_id', $this->aicha->id)->pluck('id')->all(), $ids->all());

        $this->actingAs($this->admin);
        $this->getJson("/api/owner/properties/{$koffiProperty->id}")->assertOk();
    }

    public function test_creating_a_lease_rents_the_property_and_schedules_rent(): void
    {
        $this->actingAs($this->koffi);
        $property = Property::create([
            'owner_id' => $this->koffi->id, 'title' => ['fr' => 'Studio test'], 'type' => 'studio', 'transaction' => 'rent',
            'status' => 'available', 'price' => 100000, 'city' => 'Cotonou', 'surface' => 30, 'published_at' => now(),
        ]);
        $tenant = Tenant::create(['owner_id' => $this->koffi->id, 'full_name' => 'Jean Test', 'phone' => '+229 01 00 00 00 00']);

        $this->postJson('/api/owner/leases', [
            'property_id' => $property->id, 'tenant_id' => $tenant->id,
            'start_date' => now()->subMonths(2)->startOfMonth()->toDateString(),
            'monthly_rent' => 100000, 'payment_day' => 5,
        ])->assertCreated();

        $this->assertSame('rented', $property->fresh()->status);
        $this->assertSame(3, RentPayment::whereHas('lease', fn ($q) => $q->where('tenant_id', $tenant->id))->count());

        // A second active lease on the same property is refused.
        $this->postJson('/api/owner/leases', [
            'property_id' => $property->id, 'tenant_id' => $tenant->id, 'start_date' => now()->toDateString(),
            'monthly_rent' => 100000, 'payment_day' => 5,
        ])->assertUnprocessable()->assertJsonValidationErrors('property_id');
    }

    public function test_listing_payments_twice_does_not_duplicate_lines(): void
    {
        $this->actingAs($this->admin);
        $first = count($this->getJson('/api/owner/payments')->assertOk()->json('data'));
        $second = count($this->getJson('/api/owner/payments')->assertOk()->json('data'));

        $this->assertSame($first, $second);
    }

    public function test_partial_then_full_payment_issues_a_receipt(): void
    {
        $payment = RentPayment::unpaid()->whereHas('lease.property', fn ($q) => $q->where('owner_id', $this->koffi->id))->first();
        $this->actingAs($this->koffi);

        $this->postJson("/api/owner/payments/{$payment->id}/record", ['amount' => 1000, 'method' => 'cash', 'paid_at' => today()->toDateString()])
            ->assertOk()->assertJsonPath('data.status', 'partial')->assertJsonPath('data.receipt_number', null);

        $this->postJson("/api/owner/payments/{$payment->id}/record", ['amount' => $payment->fresh()->balance() + 1, 'method' => 'cash', 'paid_at' => today()->toDateString()])
            ->assertUnprocessable();

        $this->postJson("/api/owner/payments/{$payment->id}/record", ['amount' => $payment->fresh()->balance(), 'method' => 'mobile_money', 'paid_at' => today()->toDateString()])
            ->assertOk()->assertJsonPath('data.status', 'paid');

        $this->assertNotNull($payment->fresh()->receipt_number);
        $this->get("/dashboard/receipts/{$payment->id}?lang=en")->assertOk()->assertHeader('content-type', 'application/pdf');
    }

    public function test_rooms_are_validated_and_replaced(): void
    {
        $property = Property::where('owner_id', $this->koffi->id)->first();
        $this->actingAs($this->koffi);

        $this->putJson("/api/owner/properties/{$property->id}/rooms", ['rooms' => [['name' => ['fr' => 'X'], 'type' => 'bedroom', 'width' => 40]]])
            ->assertUnprocessable()->assertJsonValidationErrors(['rooms.0.width', 'rooms.0.length']);

        $this->putJson("/api/owner/properties/{$property->id}/rooms", ['rooms' => [[
            'name' => ['fr' => 'Chambre', 'en' => 'Bedroom'], 'type' => 'bedroom', 'width' => 4, 'length' => 3.5,
            'height' => 2.8, 'floor' => 'wood', 'wall_color' => '#EEEEEE', 'window_wall' => 'n',
        ]]])->assertOk()->assertJsonCount(1, 'data.rooms');
    }

    public function test_demo_reset_restores_the_original_data(): void
    {
        $count = Property::count();
        Property::query()->first()->forceDelete();
        Lease::query()->update(['monthly_rent' => 1]);

        DemoReset::run();

        $this->assertSame($count, Property::count());
        $this->assertSame(0, Lease::where('monthly_rent', 1)->count());
        $this->assertSame(1, User::where('email', config('demo.email'))->count());
    }
}
