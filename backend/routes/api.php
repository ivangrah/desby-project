<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ClientReviewController;
use App\Http\Controllers\Api\EntryCodeController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\ForumController;
use App\Http\Controllers\Api\QuoteRequestController;
use App\Http\Controllers\Api\ReferralController;
use App\Http\Controllers\Api\ArtisanCardController;
use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\DepositController;
use App\Http\Controllers\Api\InterventionReportController;
use App\Http\Controllers\Api\EstimatorController;
use App\Http\Controllers\Api\ArtisanController;
use App\Http\Controllers\Api\DevisController;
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
use App\Http\Controllers\Api\EscrowController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AdminBillingController;
use App\Http\Controllers\Api\AdminSystemController;
use App\Http\Controllers\Api\AdminReportController;
use App\Http\Controllers\Api\KycController;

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
Route::get('/estimate', [EstimatorController::class, 'show']);
Route::get('/categories/{category}', [CategoryController::class, 'show']);
Route::get('/artisans', [ArtisanController::class, 'index']);
Route::get('/artisans/{id}', [ArtisanController::class, 'show']);
Route::get('/artisans/{userId}/slots', [AvailabilityController::class, 'slots']);
// Catalogue tutoriels public (lecture) ; l'achat et la bibliothèque restent authentifiés
Route::get('/tutorials', [\App\Http\Controllers\Api\TutorialController::class, 'index']);
Route::get('/tutorials/{tutorial}', [\App\Http\Controllers\Api\TutorialController::class, 'show'])->whereNumber('tutorial');
// Compteur de vues d'une réalisation du portfolio (consultation publique)
Route::post('/portfolios/{portfolio}/view', [PortfolioController::class, 'trackView'])->middleware('throttle:30,1');

// Fichiers privés servis par URL signée (pas d'auth : la signature HMAC est
// le contrôle d'accès ; elle expire après 6 h — voir FileController)
Route::get('/files/kyc/{kyc}/{field}', [\App\Http\Controllers\FileController::class, 'kyc'])->name('files.kyc');
Route::get('/files/message/{message}', [\App\Http\Controllers\FileController::class, 'message'])->name('files.message');
Route::get('/files/quote/{quoteResponse}', [\App\Http\Controllers\FileController::class, 'quoteAttachment'])->name('files.quote');
Route::get('/files/tutorial/{tutorial}', [\App\Http\Controllers\FileController::class, 'tutorial'])->name('files.tutorial');

// Routes protégées (Authentifiées)
Route::middleware(['auth:sanctum', 'not.suspended', 'verified.email'])->group(function () {
    
    // Auth & Profil
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/user', [AuthController::class, 'user']);
    Route::post('/auth/email/verify', [EmailVerificationController::class, 'verify'])->middleware('throttle:20,1');
    Route::post('/auth/email/resend', [EmailVerificationController::class, 'resend'])->middleware('throttle:10,1');
    Route::post('/auth/email/change', [EmailVerificationController::class, 'change'])->middleware('throttle:5,10');
    Route::match(['put', 'patch'], '/profile/update', [ArtisanController::class, 'update']);
    Route::post('/profile/avatar', [ArtisanController::class, 'uploadAvatar'])->middleware('throttle:avatar');

    // Annonces (bandeaux) et factures
    Route::get('/announcements/active', [StatusController::class, 'announcements']);
    Route::get('/invoices', [InvoiceController::class, 'mine']);
    Route::get('/invoices/{transaction}/pdf', [InvoiceController::class, 'pdf']);
    Route::get('/invoices/booking/{booking}/pdf', [InvoiceController::class, 'bookingPdf']);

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
        Route::post('/portfolio/{portfolio}/feature', [PortfolioController::class, 'feature']);
        Route::delete('/portfolio/{portfolio}', [PortfolioController::class, 'destroy']);
        Route::get('/availabilities', [AvailabilityController::class, 'mine']);
        Route::put('/availabilities', [AvailabilityController::class, 'sync']);
        Route::get('/stats', [ArtisanStatsController::class, 'show']);
        Route::get('/health', [ArtisanStatsController::class, 'health'])->middleware('throttle:60,1');
        Route::get('/reviews', [ArtisanStatsController::class, 'reviews']);
        Route::post('/boost', [ArtisanStatsController::class, 'boost']);
        // Disponibilité en direct : visible immédiatement dans la recherche
        Route::get('/availability', [ArtisanController::class, 'availability']);
        Route::post('/availability', [ArtisanController::class, 'toggleAvailability']);
        // Devis : offres acceptées → PDF généré (DomPDF)
        Route::get('/devis', [DevisController::class, 'index']);
        Route::get('/devis/booking/{booking}/pdf', [DevisController::class, 'pdfForBooking']);
        Route::get('/devis/{message}/pdf', [DevisController::class, 'pdf']);
    });

    // Réservations (Bookings) — la création exige une identité vérifiée
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::get('/loyalty', [BookingController::class, 'loyalty']);
    Route::get('/referrals/me', [ReferralController::class, 'me'])->middleware('throttle:60,1');
    // (désactivé : endpoint conservé mais ReferralService renvoie 404 tant que REFERRAL_ENABLED=false)
    Route::get('/artisan/card', [ArtisanCardController::class, 'show'])->middleware('throttle:60,1');
    Route::get('/account/export', [AccountController::class, 'export'])->middleware('throttle:10,1');
    Route::delete('/account', [AccountController::class, 'destroy'])->middleware('throttle:5,1');
    Route::post('/bookings', [BookingController::class, 'store'])->middleware(['kyc.verified', 'throttle:bookings']);
    Route::get('/bookings/{booking}', [BookingController::class, 'show']);
    Route::match(['put', 'patch'], '/bookings/{booking}/status', [BookingController::class, 'updateStatus']);
    Route::get('/bookings/{booking}/tracking', [BookingController::class, 'tracking']);
    // Le client partage sa position GPS avec le technicien (pour qu'il trouve le domicile)
    Route::post('/bookings/{booking}/location', [BookingController::class, 'clientLocation'])->middleware('throttle:payments');

    // Escrow : paiement du client bloqué → libération des fonds / litige
    Route::post('/bookings/{booking}/release', [EscrowController::class, 'release']);
    Route::post('/bookings/{booking}/dispute', [EscrowController::class, 'dispute']);
    Route::post('/bookings/{booking}/resolve', [EscrowController::class, 'resolve']);

    // Évaluations (Reviews)
    Route::post('/reviews', [ReviewController::class, 'store'])->middleware('throttle:reviews');
    Route::post('/reviews/{review}/reply', [ReviewController::class, 'reply'])->middleware('throttle:reviews');
    Route::post('/reviews/{review}/report', [ReviewController::class, 'report'])->middleware('throttle:reviews');
    Route::post('/bookings/{booking}/client-review', [ClientReviewController::class, 'store'])->middleware('throttle:reviews');
    Route::post('/bookings/{booking}/entry-code/request', [EntryCodeController::class, 'requestCode'])->middleware('throttle:10,1');
    Route::get('/bookings/{booking}/entry-code/current', [EntryCodeController::class, 'current']);

    // Fil d'actu
    Route::get('/feed', [PostController::class, 'index'])->middleware('throttle:90,1');
    Route::post('/posts', [PostController::class, 'store'])->middleware('throttle:10,1');
    Route::post('/posts/{post}/like', [PostController::class, 'like'])->middleware('throttle:60,1');
    Route::delete('/posts/{post}', [PostController::class, 'destroy'])->middleware('throttle:30,1');
    // Forum techniciens (ouvert aux 3 plans)
    Route::get('/forum/categories', [ForumController::class, 'categories']);
    Route::get('/forum/threads', [ForumController::class, 'index'])->middleware('throttle:60,1');
    Route::post('/forum/threads', [ForumController::class, 'store'])->middleware('throttle:10,1');
    Route::get('/forum/threads/{thread}', [ForumController::class, 'show'])->middleware('throttle:60,1');
    Route::post('/forum/threads/{thread}/replies', [ForumController::class, 'reply'])->middleware('throttle:30,1');
    Route::delete('/forum/replies/{reply}', [ForumController::class, 'destroyReply'])->middleware('throttle:30,1');
    Route::delete('/forum/threads/{thread}', [ForumController::class, 'destroyThread'])->middleware('throttle:30,1');
    Route::post('/forum/react', [ForumController::class, 'react'])->middleware('throttle:90,1');
    Route::post('/forum/threads/{thread}/report', [ForumController::class, 'report'])->middleware('throttle:20,1');
    Route::patch('/forum/threads/{thread}', [ForumController::class, 'update'])->middleware('throttle:30,1');

    Route::get('/clients/{user}/reliability', [ClientReviewController::class, 'reliability'])->middleware('throttle:60,1');

    // Demande de devis publique
    Route::post('/quote-requests', [QuoteRequestController::class, 'store'])->middleware('throttle:30,1');
    Route::get('/quote-requests/mine', [QuoteRequestController::class, 'mine'])->middleware('throttle:60,1');
    Route::post('/quote-requests/{quoteRequest}/cancel', [QuoteRequestController::class, 'cancel'])->middleware('throttle:30,1');
    Route::post('/quote-requests/{quoteRequest}/accept/{response}', [QuoteRequestController::class, 'accept'])->middleware('throttle:30,1');
    Route::get('/artisan/quote-requests', [QuoteRequestController::class, 'open'])->middleware(['throttle:60,1', 'kyc.verified']);
    Route::post('/artisan/quote-requests/{quoteRequest}/respond', [QuoteRequestController::class, 'respond'])->middleware(['throttle:20,1', 'kyc.verified']);

    // Vérification d'identité (KYC)
    Route::get('/kyc/status', [KycController::class, 'status']);
    Route::post('/kyc/submit', [KycController::class, 'submit'])->middleware('throttle:kyc');

    // Messagerie (Conversations & Messages) — l'envoi exige une identité vérifiée
    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::get('/conversations/{conversation}/messages', [ConversationController::class, 'showMessages']);
    Route::post('/messages', [ConversationController::class, 'storeMessage'])->middleware(['throttle:messages', 'kyc.verified']);
    Route::post('/messages/{message}/offer', [ConversationController::class, 'respondOffer'])->middleware('kyc.verified');
    Route::post('/conversations/{conversation}/video-call', [ConversationController::class, 'videoCall'])->middleware('throttle:30,1');
    Route::get('/contacts', [ConversationController::class, 'contacts']);
    Route::get('/contacts/search', [ConversationController::class, 'searchContacts']);
    Route::get('/contacts/{userId}/bookings', [ConversationController::class, 'bookingsWith']);
    Route::delete('/contacts/{contactId}', [ConversationController::class, 'removeContact']);
    Route::post('/conversations/start', [ConversationController::class, 'start'])->middleware('kyc.verified');
    Route::get('/conversations/{conversation}/bookings', [ConversationController::class, 'negotiableBookings']);

    // Abonnements & Paiements réels
    Route::get('/subscription', [SubscriptionController::class, 'show']);
    Route::post('/subscription/cancel', [SubscriptionController::class, 'cancel']);
    Route::post('/subscription/resume', [SubscriptionController::class, 'resume']);
    Route::post('/payments/subscribe', [PaymentController::class, 'initiate'])->middleware('throttle:payments');
    Route::post('/bookings/{booking}/pay', [PaymentController::class, 'payBooking'])->middleware('throttle:payments');
    Route::post('/bookings/{booking}/pay-deposit', [DepositController::class, 'payDeposit'])->middleware('throttle:payments');
    Route::get('/bookings/{booking}/intervention-report', [InterventionReportController::class, 'show'])->middleware('throttle:30,1');

    // Tutoriels : bibliothèque et achat (catalogue public défini hors auth)
    Route::get('/tutorials/purchases', [\App\Http\Controllers\Api\TutorialController::class, 'purchases']);
    Route::post('/tutorials/{tutorial}/purchase', [\App\Http\Controllers\Api\TutorialController::class, 'purchase'])->whereNumber('tutorial')->middleware('throttle:20,1');

    // Espace artisan : gestion de ses tutoriels
    Route::middleware('role:artisan')->group(function () {
        Route::post('/artisan/tutorials', [\App\Http\Controllers\Api\TutorialController::class, 'store'])->middleware('throttle:20,1');
        Route::get('/artisan/tutorials', [\App\Http\Controllers\Api\TutorialController::class, 'mine']);
        Route::delete('/artisan/tutorials/{tutorial}', [\App\Http\Controllers\Api\TutorialController::class, 'destroy'])->middleware('throttle:20,1');
    });

    // Administration (Rôle: admin uniquement)
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/artisans/pending', [AdminController::class, 'getPendingArtisans']);
        Route::get('/portfolios', [PortfolioController::class, 'adminList']);
        Route::post('/portfolios/{portfolio}/feature', [PortfolioController::class, 'adminFeature'])->middleware('throttle:30,1');
        Route::post('/artisans/{id}/approve', [AdminController::class, 'approveArtisan']);
        Route::post('/artisans/{id}/reject', [AdminController::class, 'rejectArtisan']);
        Route::get('/stats', [AdminController::class, 'stats']);
        Route::get('/reviews', [AdminController::class, 'getReviews']);
        Route::post('/reviews/{review}/moderate', [AdminController::class, 'moderateReview']);
        Route::get('/forum-reports', [AdminController::class, 'getForumReports']);
        Route::post('/forum-reports/{thread}/moderate', [AdminController::class, 'moderateForumReport']);
        Route::get('/all-categories', [AdminController::class, 'allCategories']);

        // Comptes utilisateurs & tutoriels
        Route::get('/kyc/pending', [KycController::class, 'pending']);
        Route::post('/kyc/{kyc}/review', [KycController::class, 'review']);
        Route::get('/tutorials', [\App\Http\Controllers\Api\TutorialController::class, 'adminIndex']);
        Route::post('/tutorials/{tutorial}/approve', [\App\Http\Controllers\Api\TutorialController::class, 'adminApprove']);
        Route::post('/tutorials/{tutorial}/reject', [\App\Http\Controllers\Api\TutorialController::class, 'adminReject']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::get('/users/{user}', [AdminUserController::class, 'show']);
        Route::put('/users/{user}', [AdminUserController::class, 'update']);
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
        Route::post('/forum/threads/{thread}/pin', [ForumController::class, 'togglePin'])->middleware('throttle:30,1');
        Route::post('/forum/threads/{thread}/lock', [ForumController::class, 'toggleLock'])->middleware('throttle:30,1');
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

