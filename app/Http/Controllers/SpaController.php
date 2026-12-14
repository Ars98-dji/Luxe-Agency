<?php

namespace App\Http\Controllers;

use App\Models\Property;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Str;

/**
 * Serves the React app. Property pages get their own meta tags so links
 * shared on WhatsApp, LinkedIn or Facebook show the right title and photo.
 */
class SpaController extends Controller
{
    public function __invoke(): View
    {
        return view('app', ['meta' => $this->defaults()]);
    }

    public function property(string $slug): View
    {
        $property = Property::published()->with('images')->where('slug', $slug)->first();

        if (! $property) {
            return $this->__invoke();
        }

        return view('app', ['meta' => [
            'title' => $property->translate('title').' · Luxe Agency',
            'description' => Str::limit((string) $property->translate('description'), 155),
            'image' => $property->coverUrl() ?? $this->defaults()['image'],
        ]]);
    }

    private function defaults(): array
    {
        return [
            'title' => __('app.meta_title'),
            'description' => __('app.meta_description'),
            'image' => asset('images/og-cover.jpg'),
        ];
    }
}
