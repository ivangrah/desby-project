import 'package:flutter/foundation.dart';
import '../core/network/api_client.dart';
import '../models/user.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthProvider extends ChangeNotifier {
  final ApiClient api;
  AuthStatus status = AuthStatus.unknown;
  AppUser? user;
  bool loading = false;
  String? error;

  AuthProvider(this.api);

  Future<void> init() async {
    final token = await api.getToken();
    if (token == null || token.isEmpty) {
      status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }
    try {
      final res = await api.get('/auth/user');
      final data = res.data as Map<String, dynamic>;
      user = AppUser.fromJson((data['user'] ?? data) as Map<String, dynamic>);
      status = AuthStatus.authenticated;
    } catch (_) {
      await api.clearToken();
      user = null;
      status = AuthStatus.unauthenticated;
    }
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    loading = true; error = null; notifyListeners();
    try {
      final res = await api.post('/auth/login', data: {'email': email, 'password': password});
      final data = res.data as Map<String, dynamic>;
      final token = data['access_token'] ?? data['token'];
      if (token is String) await api.setToken(token);
      user = AppUser.fromJson((data['user'] ?? {}) as Map<String, dynamic>);
      status = AuthStatus.authenticated;
      loading = false; notifyListeners();
      return true;
    } on ApiException catch (e) {
      error = e.message; loading = false; notifyListeners(); return false;
    } catch (_) {
      error = 'Connexion impossible.'; loading = false; notifyListeners(); return false;
    }
  }

  Future<bool> register(Map<String, dynamic> payload) async {
    loading = true; error = null; notifyListeners();
    try {
      final res = await api.post('/auth/register', data: payload);
      final data = res.data as Map<String, dynamic>;
      final token = data['access_token'] ?? data['token'];
      if (token is String) await api.setToken(token);
      user = AppUser.fromJson((data['user'] ?? {}) as Map<String, dynamic>);
      status = AuthStatus.authenticated;
      loading = false; notifyListeners();
      return true;
    } on ApiException catch (e) {
      error = e.message; loading = false; notifyListeners(); return false;
    } catch (_) {
      error = "Inscription impossible."; loading = false; notifyListeners(); return false;
    }
  }

  Future<void> logout() async {
    try { await api.post('/auth/logout'); } catch (_) {}
    await api.clearToken();
    user = null;
    status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  Future<void> refreshUser() async {
    try {
      final res = await api.get('/auth/user');
      final data = res.data as Map<String, dynamic>;
      user = AppUser.fromJson((data['user'] ?? data) as Map<String, dynamic>);
      notifyListeners();
    } catch (_) {}
  }
}