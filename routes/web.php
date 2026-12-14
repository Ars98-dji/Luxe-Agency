<?php

use App\Http\Controllers\Api\Owner\RentPaymentController;
use App\Http\Controllers\InstallController;
use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

// PDF receipts are opened in a new tab, so they use the plain session guard.
Route::get('dashboard/receipts/{id}', [RentPaymentController::class, 'receipt'])
    ->middleware('auth')
    ->whereNumber('id');

// One-time setup on hosts without a terminal (see DEPLOYMENT.md).
Route::get('install', InstallController::class)->middleware('throttle:5,1');

// Everything else is rendered by the React app.
Route::get('properties/{slug}', [SpaController::class, 'property']);
Route::get('login', SpaController::class)->name('login');
Route::get('{any?}', SpaController::class)->where('any', '^(?!api|up|uploads|build).*$');
