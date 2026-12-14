<?php

namespace App\Support;

use App\Models\ContactMessage;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Models\RentPayment;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\VisitRequest;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;

/**
 * Restores the public demo data to its original state.
 *
 * Free hosting has no scheduler, so this runs lazily on the first demo login
 * once the data is older than config('demo.reset_after_hours').
 * Users, sessions and cache are left alone so the visitor stays logged in.
 */
class DemoReset
{
    private const CACHE_KEY = 'demo:last_reset';

    public static function runIfDue(): bool
    {
        $last = Cache::get(self::CACHE_KEY);

        if ($last && now()->diffInHours($last, true) < config('demo.reset_after_hours')) {
            return false;
        }

        self::run();

        return true;
    }

    public static function run(): void
    {
        // Children first so foreign keys never block the deletes.
        foreach ([RentPayment::class, Lease::class, Tenant::class, MaintenanceTicket::class,
            VisitRequest::class, ContactMessage::class, Room::class, PropertyImage::class] as $model) {
            $model::query()->delete();
        }
        Property::withTrashed()->forceDelete();

        $uploads = public_path('uploads');
        File::ensureDirectoryExists($uploads);
        foreach (File::files($uploads) as $file) {
            File::delete($file->getPathname());
        }
        foreach (File::directories($uploads) as $dir) {
            File::deleteDirectory($dir);
        }

        (new DemoSeeder)->run();

        Cache::forever(self::CACHE_KEY, now());
    }
}
