import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/auth/presentation/register_screen.dart';
import '../features/home/presentation/home_shell.dart';
import '../features/search/presentation/artisan_detail_screen.dart';
import '../features/tutorials/presentation/tutorial_detail_screen.dart';
import '../features/messages/presentation/chat_screen.dart';
import '../features/bookings/presentation/booking_detail_screen.dart';
import '../features/tutorials/presentation/my_purchases_screen.dart';

GoRouter createRouter(AuthProvider auth) {
  return GoRouter(
    initialLocation: '/',
    refreshListenable: auth,
    redirect: (context, state) {
      final loggedIn = auth.status == AuthStatus.authenticated;
      final loggingIn = state.matchedLocation == '/login' || state.matchedLocation == '/register';
      final loc = state.matchedLocation;
      if (auth.status == AuthStatus.unknown) return null;
      if (!loggedIn && !loggingIn) {
        if (loc == '/' || loc.startsWith('/tutorials') || loc.startsWith('/artisans')) return null;
        return '/login';
      }
      if (loggedIn && loggingIn) return '/';
      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (c, s) => const HomeShell()),
      GoRoute(path: '/login', builder: (c, s) => const LoginScreen()),
      GoRoute(path: '/register', builder: (c, s) => const RegisterScreen()),
      GoRoute(path: '/artisans/:id', builder: (c, s) => ArtisanDetailScreen(id: int.tryParse(s.pathParameters['id'] ?? '') ?? 0)),
      GoRoute(path: '/tutorials/:id', builder: (c, s) => TutorialDetailScreen(id: int.tryParse(s.pathParameters['id'] ?? '') ?? 0)),
      GoRoute(path: '/messages/:id', builder: (c, s) => ChatScreen(conversationId: int.tryParse(s.pathParameters['id'] ?? '') ?? 0)),
      GoRoute(path: '/bookings/:id', builder: (c, s) => BookingDetailScreen(id: int.tryParse(s.pathParameters['id'] ?? '') ?? 0)),
      GoRoute(path: '/me/tutorials', builder: (c, s) => const MyPurchasesScreen()),
    ],
  );
}