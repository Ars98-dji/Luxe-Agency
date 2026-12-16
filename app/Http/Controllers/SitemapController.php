<?php

namespace App\Http\Controllers;

use App\Models\Property;
use Illuminate\Http\Response;

/** sitemap.xml for search engines: public pages and every published property. */
class SitemapController extends Controller
{
    public function __invoke(): Response
    {
        $urls = collect(['/', '/buy', '/rent', '/properties', '/management', '/about', '/contact'])
            ->map(fn (string $path) => ['loc' => url($path), 'lastmod' => null]);

        Property::published()->select(['slug', 'updated_at'])->orderByDesc('updated_at')->get()
            ->each(function (Property $property) use ($urls) {
                $urls->push(['loc' => url("properties/{$property->slug}"), 'lastmod' => $property->updated_at?->toDateString()]);
                $urls->push(['loc' => url("properties/{$property->slug}/tour"), 'lastmod' => $property->updated_at?->toDateString()]);
            });

        // Built here rather than in a Blade view: hosts with short_open_tag on parse "<?xml" as PHP.
        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
        foreach ($urls as $url) {
            $xml .= '  <url><loc>'.e($url['loc']).'</loc>'.($url['lastmod'] ? '<lastmod>'.$url['lastmod'].'</lastmod>' : '').'</url>'."\n";
        }

        return response($xml.'</urlset>'."\n", 200, ['Content-Type' => 'application/xml']);
    }
}
