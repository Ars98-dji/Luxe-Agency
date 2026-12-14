<?php

return [
    // Public demo account shown on the login page.
    'email' => env('DEMO_EMAIL', 'demo@luxe-agency.com'),
    'password' => env('DEMO_PASSWORD', 'demo2026'),

    // Demo data is restored on the first demo login after this many hours.
    // Shared hosting often has no cron, so the reset is triggered lazily.
    'reset_after_hours' => (int) env('DEMO_RESET_AFTER_HOURS', 24),
];
