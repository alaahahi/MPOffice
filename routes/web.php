<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\DocumentController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('dashboard');
})->name('home');

Route::middleware(['auth'])->group(function () {
    // Home is where the daily work starts: a new document.
    Route::get('dashboard', fn () => redirect()->route('documents.create'))->name('dashboard');

    // Documents (user-scoped)
    // A deleted document can still be opened from the log (read only, see the controller).
    Route::resource('documents', DocumentController::class)->withTrashed(['show']);
    Route::get('documents/{document}/print', [DocumentController::class, 'print'])
        ->name('documents.print');

    // The code printed on a letter. Strangers who read it only reach the sign-in page.
    Route::get('v/{token}', [DocumentController::class, 'scan'])->name('documents.scan');

    // Scanned papers
    Route::resource('scans', \App\Http\Controllers\ScanController::class)->only(['index', 'store', 'show', 'destroy']);

    // Document attachments
    Route::post('documents/{document}/attachments', [\App\Http\Controllers\DocumentAttachmentController::class, 'store'])
        ->name('documents.attachments.store');
    Route::delete('attachments/{attachment}', [\App\Http\Controllers\DocumentAttachmentController::class, 'destroy'])
        ->name('documents.attachments.destroy');
    Route::get('attachments/{attachment}', [\App\Http\Controllers\DocumentAttachmentController::class, 'show'])
        ->name('documents.attachments.show');
});

// Admin routes
Route::middleware(['auth', \App\Http\Middleware\EnsureAdmin::class])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/', [Admin\DashboardController::class, 'index'])->name('dashboard');
        Route::resource('documents', Admin\DocumentController::class)->only(['index', 'destroy']);
        Route::resource('users', Admin\UserController::class)->except(['show']);
        Route::get('settings', [Admin\SettingsController::class, 'edit'])->name('settings.edit');
        Route::post('settings', [Admin\SettingsController::class, 'update'])->name('settings.update');
        Route::delete('settings/copy-presets', [Admin\SettingsController::class, 'deleteCopyPreset'])->name('settings.copy_presets.destroy');

        Route::resource('templates', Admin\TemplateController::class)->only(['index', 'store', 'update', 'destroy']);

        // System / migration / logs
        Route::get('system', [Admin\SystemController::class, 'index'])->name('system.index');
        Route::post('system/migrate', [Admin\SystemController::class, 'migrate'])->name('system.migrate');
        Route::get('logs', [Admin\SystemController::class, 'logs'])->name('logs.index');
        Route::delete('logs', [Admin\SystemController::class, 'clearDocumentLogs'])->name('logs.clear');
        Route::delete('system/error-log', [Admin\SystemController::class, 'clearErrorLog'])->name('system.error_log.clear');
    });

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
