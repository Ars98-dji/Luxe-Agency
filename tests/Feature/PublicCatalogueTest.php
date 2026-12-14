<?php

namespace Tests\Feature;

use App\Models\Property;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogueTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DemoSeeder::class);
    }

    public function test_drafts_are_never_listed(): void
    {
        $slugs = collect($this->getJson('/api/properties?per_page=24')->assertOk()->json('data'))->pluck('slug');

        $this->assertNotContains('villa-en-renovation', $slugs);
        $this->assertSame(Property::published()->count(), $this->getJson('/api/properties')->json('meta.total'));
    }

    public function test_filters_and_sorting(): void
    {
        $rentals = $this->getJson('/api/properties?transaction=rent&city=Cotonou&sort=price_asc&per_page=24')->assertOk()->json('data');

        $this->assertNotEmpty($rentals);
        foreach ($rentals as $p) {
            $this->assertSame('rent', $p['transaction']);
            $this->assertSame('Cotonou', $p['city']);
        }
        $prices = array_column($rentals, 'price');
        $sorted = $prices;
        sort($sorted);
        $this->assertSame($sorted, $prices);
    }

    public function test_feature_and_tour_filters(): void
    {
        $withPool = $this->getJson('/api/properties?features[]=pool&has_tour=1&per_page=24')->json('data');

        foreach ($withPool as $p) {
            $this->assertContains('pool', $p['features']);
            $this->assertTrue($p['has_tour']);
        }
    }

    public function test_invalid_filter_is_rejected(): void
    {
        $this->getJson('/api/properties?type=castle')->assertUnprocessable()->assertJsonValidationErrors('type');
    }

    public function test_property_page_is_localized_and_counts_views(): void
    {
        $this->getJson('/api/properties/penthouse-horizon-cocody', ['X-Locale' => 'en'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Horizon Penthouse')
            ->assertJsonCount(3, 'data.rooms');

        $this->getJson('/api/properties/penthouse-horizon-cocody', ['X-Locale' => 'fr'])
            ->assertJsonPath('data.title', 'Penthouse Horizon');

        $this->assertSame(2, Property::where('slug', 'penthouse-horizon-cocody')->value('views_count'));
    }

    public function test_draft_property_returns_404(): void
    {
        $this->getJson('/api/properties/villa-en-renovation')->assertNotFound();
    }

    public function test_shared_property_link_has_its_own_meta_tags(): void
    {
        $this->get('/properties/villa-azure-haie-vive')
            ->assertOk()
            ->assertSee('<title>Villa Azure · Luxe Agency</title>', false)
            ->assertSee('og:image', false);
    }

    public function test_visit_request_is_validated_then_stored(): void
    {
        $this->postJson('/api/properties/villa-azure-haie-vive/visits', ['preferred_date' => now()->toDateString()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'preferred_date', 'time_slot', 'mode']);

        $this->postJson('/api/properties/villa-azure-haie-vive/visits', [
            'name' => 'Awa Bello', 'email' => 'awa@example.com', 'phone' => '+229 01 90 00 00 00',
            'preferred_date' => now()->addDays(3)->toDateString(), 'time_slot' => 'morning', 'mode' => 'video',
        ])->assertCreated();

        $this->assertDatabaseHas('visit_requests', ['email' => 'awa@example.com', 'status' => 'pending']);
    }

    public function test_validation_messages_follow_the_language(): void
    {
        $fr = $this->postJson('/api/contact', [], ['X-Locale' => 'fr'])->json('errors.email.0');
        $en = $this->postJson('/api/contact', [], ['X-Locale' => 'en'])->json('errors.email.0');

        $this->assertStringContainsString('obligatoire', $fr);
        $this->assertStringContainsString('required', $en);
    }
}
