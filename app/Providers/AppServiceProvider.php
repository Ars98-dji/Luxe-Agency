<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Mail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Auth\Notifications\ResetPassword;
use App\Mail\BrevoTransport;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        RateLimiter::for('forms', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));
        RateLimiter::for('password', fn (Request $request) => Limit::perHour(5)->by($request->ip()));

        Mail::extend('brevo', fn () => new BrevoTransport((string) config('services.brevo.key')));

        // The reset link opens the React page; the e-mail follows the visitor's language.
        ResetPassword::createUrlUsing(fn ($user, string $token) => url('/reset-password').'?token='.$token.'&email='.urlencode($user->email));
        ResetPassword::toMailUsing(fn ($user, string $token) => (new MailMessage)
            ->subject(__('auth.reset_subject', ['app' => config('app.name')]))
            ->greeting(__('auth.reset_greeting'))
            ->line(__('auth.reset_line'))
            ->action(__('auth.reset_action'), url('/reset-password').'?token='.$token.'&email='.urlencode($user->email))
            ->line(__('auth.reset_expire', ['count' => config('auth.passwords.users.expire')]))
            ->line(__('auth.reset_ignore'))
            ->salutation(config('app.name')));

        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
    }
}
