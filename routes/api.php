<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\InboundController;
use App\Http\Controllers\Api\Owner;
use App\Http\Controllers\Api\PropertyController;
use Illuminate\Support\Facades\Route;

// Public catalogue
Route::get('properties', [PropertyController::class, 'index']);
Route::get('properties/map', [PropertyController::class, 'map']);
Route::get('properties/featured', [PropertyController::class, 'featured']);
Route::get('properties/meta', [PropertyController::class, 'meta']);
Route::get('properties/{slug}', [PropertyController::class, 'show']);
Route::get('properties/{slug}/similar', [PropertyController::class, 'similar']);

Route::middleware('throttle:forms')->group(function () {
    Route::post('properties/{slug}/visits', [InboundController::class, 'visit']);
    Route::post('contact', [InboundController::class, 'contact']);
});

// Authentication (session cookie, same domain)
Route::get('session', [AuthController::class, 'session']);
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('logout', [AuthController::class, 'logout'])->middleware('auth');
Route::post('forgot-password', [PasswordResetController::class, 'forgot'])->middleware('throttle:password');
Route::post('reset-password', [PasswordResetController::class, 'reset'])->middleware('throttle:password');

// Owner / agency back office
Route::middleware('auth')->prefix('owner')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::get('overview', Owner\OverviewController::class);

    Route::get('properties/options', [Owner\PropertyController::class, 'options']);
    Route::apiResource('properties', Owner\PropertyController::class)->parameters(['properties' => 'id']);
    Route::post('properties/{id}/images', [Owner\PropertyController::class, 'uploadImages']);
    Route::put('properties/{id}/images/order', [Owner\PropertyController::class, 'reorderImages']);
    Route::delete('properties/{id}/images/{imageId}', [Owner\PropertyController::class, 'deleteImage']);
    Route::put('properties/{id}/rooms', [Owner\PropertyController::class, 'syncRooms']);

    Route::apiResource('tenants', Owner\TenantController::class)->except('show')->parameters(['tenants' => 'id']);

    Route::get('leases', [Owner\LeaseController::class, 'index']);
    Route::post('leases', [Owner\LeaseController::class, 'store']);
    Route::post('leases/{id}/end', [Owner\LeaseController::class, 'end']);

    Route::get('payments', [Owner\RentPaymentController::class, 'index']);
    Route::post('payments/{id}/record', [Owner\RentPaymentController::class, 'record']);

    Route::get('visits', [Owner\InboxController::class, 'visits']);
    Route::patch('visits/{id}', [Owner\InboxController::class, 'updateVisit']);
    Route::get('messages', [Owner\InboxController::class, 'messages']);
    Route::post('messages/{id}/read', [Owner\InboxController::class, 'markRead']);

    Route::apiResource('maintenance', Owner\MaintenanceController::class)->except('show')->parameters(['maintenance' => 'id']);
});
