import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../providers/auth_provider.dart';

class ArtisanDetailScreen extends StatefulWidget {
  final int id;
  const ArtisanDetailScreen({super.key, required this.id});
  @override
  State<ArtisanDetailScreen> createState() => _ArtisanDetailScreenState();
}

class _ArtisanDetailScreenState extends State<ArtisanDetailScreen> {
  Map<String, dynamic>? _artisan;
  bool _loading = true;
  String? _error;
  bool _contacting = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/artisans/${widget.id}');
      final data = res.data as Map<String, dynamic>;
      _artisan = (data['artisan'] ?? data['data'] ?? data) as Map<String, dynamic>;
      _error = null;
    } catch (e) { _error = e.toString(); }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _contact() async {
    final auth = context.read<AuthProvider>();
    if (auth.status != AuthStatus.authenticated) {
      if (mounted) context.push('/login');
      return;
    }
    final userId = _artisan?['user_id'] ?? _artisan?['id'] ?? widget.id;
    setState(() => _contacting = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.post('/conversations/start', data: {'user_id': userId});
      final data = res.data as Map<String, dynamic>;
      final conv = data['conversation'] as Map<String, dynamic>?;
      final convId = conv?['id'];
      if (mounted && convId is int) {
        context.push('/messages/$convId');
      } else if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Impossible d\'ouvrir la discussion.')));
      }
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.error));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Impossible d\'ouvrir la discussion.')));
    }
    if (mounted) setState(() => _contacting = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    if (_error != null || _artisan == null) return Scaffold(appBar: AppBar(), body: Center(child: Padding(padding: const EdgeInsets.all(20), child: Text(_error ?? 'Artisan introuvable.'))));
    final a = _artisan!;
    final user = a['user'] is Map<String, dynamic> ? a['user'] as Map<String, dynamic> : <String, dynamic>{};
    final name = '${user['first_name'] ?? a['first_name'] ?? ''} ${user['last_name'] ?? a['last_name'] ?? ''}'.trim();
    final bio = (a['bio'] ?? '').toString();
    final city = (user['city'] ?? a['city']) as String?;
    final rating = a['average_rating'];
    final reviews = a['total_reviews'];
    final exp = a['experience_years'];
    final phone = a['phone_masked'] as String?;
    final cats = <String>[];
    final rawCats = a['categories'];
    if (rawCats is List) {
      for (final c in rawCats) { if (c is Map && c['name'] != null) cats.add(c['name'].toString()); }
    }
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: Text(name.isEmpty ? 'Artisan' : name)),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: const EdgeInsets.all(20), children: [
          Row(children: [
            CircleAvatar(radius: 36, backgroundColor: AppColors.bordeauxSoft, child: Text(name.isNotEmpty ? name[0] : '?', style: const TextStyle(fontSize: 26, color: AppColors.bordeaux, fontWeight: FontWeight.bold))),
            const SizedBox(width: 16),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.navy)),
              if (city != null) Text(city, style: TextStyle(color: AppColors.navy.withValues(alpha: .6))),
              if (rating != null) Padding(padding: const EdgeInsets.only(top: 4), child: Row(children: [const Icon(Icons.star, color: AppColors.sun, size: 18), const SizedBox(width: 4), Text('$rating${reviews != null ? ' ($reviews avis)' : ''}')])),
            ])),
          ]),
          const SizedBox(height: 16),
          if (cats.isNotEmpty) Wrap(spacing: 8, runSpacing: 8, children: cats.map((c) => Chip(label: Text(c))).toList()),
          const SizedBox(height: 16),
          if (bio.isNotEmpty) ...[
            const Text('À propos', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            const SizedBox(height: 6),
            Text(bio),
            const SizedBox(height: 16),
          ],
          Card(child: Column(children: [
            if (exp != null) ListTile(leading: const Icon(Icons.workspace_premium_outlined), title: const Text('Expérience'), subtitle: Text('$exp ans')),
            if (phone != null) ListTile(leading: const Icon(Icons.phone_outlined), title: const Text('Téléphone'), subtitle: Text(phone)),
            ListTile(leading: const Icon(Icons.verified_outlined), title: const Text('Statut'), subtitle: Text((a['verification_status'] ?? (a['is_approved'] == true ? 'approved' : '—')).toString())),
          ])),
          const SizedBox(height: 20),
          ElevatedButton.icon(
            onPressed: _contacting ? null : _contact,
            icon: _contacting ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.chat_bubble_outline),
            label: Text(auth.status == AuthStatus.authenticated ? 'Contacter' : 'Se connecter pour contacter'),
          ),
        ]),
      ),
    );
  }
}