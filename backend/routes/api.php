<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ArtisanController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PortfolioController;
use App\Http\Controllers\Api\AvailabilityController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ArtisanStatsController;
use App\Http\Controllers\Api\PlanController;
use App\Http\Controllers\Api\StatusController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AdminBillingController;
use App\Http\Controllers\Api\AdminSystemController;
use App\Http\Controllers\Api\AdminReportController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Routes publiques d'Authentification
Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/auth/email/check', [EmailVerificationController::class, 'check'])->middleware('throttle:30,1');
Route::post('/auth/google', [AuthController::class, 'google'])->middleware('throttle:login');
Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password');
Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password');

// Route Webhook publique pour Genius Pay
Route::post('/payments/webhook', [PaymentController::class, 'webhook']);

// Routes publiques de consultation
Route::get('/status', [StatusController::class, 'show']);
Route::get('/plans', [PlanController::class, 'index']);
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/{category}', [CategoryController::class, 'show']);
Route::get('/artisans', [ArtisanController::class, 'index']);
Route::get('/artisans/{id}', [ArtisanController::class, 'show']);
Route::get('/artisans/{userId}/slots', [AvailabilityController::class, 'slots']);

// Routes protégées (Authentifiées)
Route::middleware(['auth:sanctum', 'not.suspended', 'verified.email'])->group(function () {
    
    // Auth & Profil
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/user', [AuthController::class, 'user']);
    Route::post('/auth/email/verify', [EmailVerificationController::class, 'verify'])->middleware('throttle:20,1');
    Route::post('/auth/email/resend', [EmailVerificationController::class, 'resend'])->middleware('throttle:10,1');
    Route::post('/auth/email/change', [EmailVerificationController::class, 'change'])->middleware('throttle:5,10');
    Route::match(['put', 'patch'], '/profile/update', [ArtisanController::class, 'update']);
    Route::post('/profile/avatar', [ArtisanController::class, 'uploadAvatar']);

    // Annonces (bandeaux) et factures
    Route::get('/announcements/active', [StatusController::class, 'announcements']);
    Route::get('/invoices', [InvoiceController::class, 'mine']);
    Route::get('/invoices/{transaction}/pdf', [InvoiceController::class, 'pdf']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);

    // Favoris (clients)
    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::get('/favorites/ids', [FavoriteController::class, 'ids']);
    Route::post('/favorites/{artisanId}/toggle', [FavoriteController::class, 'toggle']);

    // Espace artisan : portfolio, planning, statistiques, avis, boost
    Route::middleware('role:artisan')->prefix('artisan')->group(function () {
        Route::get('/portfolio', [PortfolioController::class, 'index']);
        Route::post('/portfolio', [PortfolioController::class, 'store']);
        Route::match(['put', 'patch'], '/portfolio/{portfolio}', [PortfolioController::class, 'update']);
        Route::delete('/portfolio/{portfolio}', [PortfolioController::class, 'destroy']);
        Route::get('/availabilities', [AvailabilityController::class, 'mine']);
        Route::put('/availabilities', [AvailabilityController::class, 'sync']);
        Route::get('/stats', [ArtisanStatsController::class, 'show']);
        Route::get('/reviews', [ArtisanStatsController::class, 'reviews']);
        Route::post('/boost', [ArtisanStatsController::class, 'boost']);
    });

    // Réservations (Bookings)
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::post('/bookings', [BookingController::class, 'store']);
    Route::get('/bookings/{booking}', [BookingController::class, 'show']);
    Route::match(['put', 'patch'], '/bookings/{booking}/status', [BookingController::class, 'updateStatus']);

    // Évaluations (Reviews)
    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::post('/reviews/{review}/reply', [ReviewController::class, 'reply']);
    Route::post('/reviews/{review}/report', [ReviewController::class, 'report']);

    // Messagerie (Conversations & Messages)
    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::get('/conversations/{conversation}/messages', [ConversationController::class, 'showMessages']);
    Route::post('/messages', [ConversationController::class, 'storeMessage'])->middleware('throttle:messages');
    Route::post('/messages/{message}/offer', [ConversationController::class, 'respondOffer']);
    Route::get('/contacts', [ConversationController::class, 'contacts']);
    Route::get('/contacts/search', [ConversationController::class, 'searchContacts']);
    Route::get('/contacts/{userId}/bookings', [ConversationController::class, 'bookingsWith']);
    Route::delete('/contacts/{contactId}', [ConversationController::class, 'removeContact']);
    Route::post('/conversations/start', [ConversationController::class, 'start']);
    Route::get('/conversations/{conversation}/bookings', [ConversationController::class, 'negotiableBookings']);

    // Abonnements & Paiements réels
    Route::get('/subscription', [SubscriptionController::class, 'show']);
    Route::post('/subscription/cancel', [SubscriptionController::class, 'cancel']);
    Route::post('/subscription/resume', [SubscriptionController::class, 'resume']);
    Route::post('/payments/subscribe', [PaymentController::class, 'initiate']);

    // Administration (Rôle: admin uniquement)
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/artisans/pending', [AdminController::class, 'getPendingArtisans']);
        Route::post('/artisans/{id}/approve', [AdminController::class, 'approveArtisan']);
        Route::post('/artisans/{id}/reject', [AdminController::class, 'rejectArtisan']);
        Route::get('/stats', [AdminController::class, 'stats']);
        Route::get('/reviews', [AdminController::class, 'getReviews']);
        Route::post('/reviews/{review}/moderate', [AdminController::class, 'moderateReview']);
        Route::get('/all-categories', [AdminController::class, 'allCategories']);

        // Comptes utilisateurs
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::get('/users/{user}', [AdminUserController::class, 'show']);
        Route::put('/users/{user}', [AdminUserController::class, 'update']);
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
        Route::post('/users/{user}/suspend', [AdminUserController::class, 'suspend']);
        Route::post('/users/{user}/unsuspend', [AdminUserController::class, 'unsuspend']);
        Route::post('/users/{user}/reset-password', [AdminUserController::class, 'resetPassword']);
        Route::post('/users/{user}/role', [AdminUserController::class, 'changeRole']);

        // Offres d'abonnement
        Route::get('/plans', [PlanController::class, 'adminIndex']);
        Route::post('/plans', [PlanController::class, 'store']);
        Route::put('/plans/{plan}', [PlanController::class, 'update']);
        Route::delete('/plans/{plan}', [PlanController::class, 'destroy']);

        // Facturation
        Route::get('/transactions', [AdminBillingController::class, 'transactions']);
        Route::post('/transactions/{transaction}/refund', [AdminBillingController::class, 'refund']);
        Route::get('/subscriptions', [AdminBillingController::class, 'subscriptions']);
        Route::post('/subscriptions/grant', [AdminBillingController::class, 'grant']);
        Route::post('/subscriptions/{user}/revoke', [AdminBillingController::class, 'revoke']);

        // Système : arrêt d'urgence, annonces, audit, rapports PDF
        Route::get('/maintenance', [AdminSystemController::class, 'maintenance']);
        Route::post('/maintenance', [AdminSystemController::class, 'setMaintenance']);
        Route::get('/announcements', [AdminSystemController::class, 'announcements']);
        Route::post('/announcements', [AdminSystemController::class, 'sendAnnouncement']);
        Route::delete('/announcements/{announcement}', [AdminSystemController::class, 'retractAnnouncement']);
        Route::get('/audit-logs', [AdminSystemController::class, 'auditLogs']);
        Route::post('/bookings/{booking}/cancel', [AdminSystemController::class, 'cancelBooking']);
        Route::get('/reports/export', [AdminReportController::class, 'export']);
        Route::get('/users', [AdminController::class, 'getUsers']);
        Route::get('/bookings', [AdminController::class, 'getBookings']);
        Route::post('/categories', [AdminController::class, 'storeCategory']);
        Route::match(['put', 'patch'], '/categories/{category}', [AdminController::class, 'updateCategory']);
        Route::delete('/categories/{category}', [AdminController::class, 'deleteCategory']);
    });

});
