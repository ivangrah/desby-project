import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../providers/auth_provider.dart';

class BookingsScreen extends StatefulWidget {
  const BookingsScreen({super.key});
  @override
  State<BookingsScreen> createState() => _BookingsScreenState();
}

class _BookingsScreenState extends State<BookingsScreen> {
  List<dynamic>? _items;
  bool _loading = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (auth.status != AuthStatus.authenticated) { setState(() => _items = []); return; }
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/bookings');
      final data = res.data as Map<String, dynamic>;
      _items = (data['bookings'] ?? []) as List;
    } catch (_) { _items = []; }
    if (mounted) setState(() => _loading = false);
  }

  String _statusLabel(String s) {
    const m = {
      'en_attente': 'En attente',
      'confirmee': 'Confirmée',
      'en_cours': 'En cours',
      'terminee': 'Terminée',
      'annulee': 'Annulée',
    };
    return m[s] ?? s;
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (auth.status != AuthStatus.authenticated) {
      return Scaffold(appBar: AppBar(title: const Text('Réservations')), body: Center(child: ElevatedButton(onPressed: ()=>context.go('/login'), child: const Text('Se connecter'))));
    }
    return Scaffold(
      appBar: AppBar(title: const Text('Mes réservations')),
      body: _loading && _items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: (_items == null || _items!.isEmpty)
                  ? ListView(children: const [SizedBox(height: 120), Center(child: Text('Aucune réservation pour le moment.'))])
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _items!.length,
                      separatorBuilder: (context, index) => const SizedBox(height: 10),
                      itemBuilder: (c, i) {
                        final b = Map<String, dynamic>.from(_items![i] as Map);
                        final status = (b['status'] ?? '').toString();
                        final desc = (b['description'] ?? 'Intervention').toString();
                        final id = b['id'];
                        return Card(child: ListTile(
                          onTap: id is int ? () async { await context.push('/bookings/$id'); _load(); } : null,
                          leading: const CircleAvatar(backgroundColor: AppColors.vertSoft, child: Icon(Icons.build, color: AppColors.vert)),
                          title: Text(desc, maxLines: 1, overflow: TextOverflow.ellipsis),
                          subtitle: Text('Statut : ${_statusLabel(status)}'),
                          trailing: const Icon(Icons.chevron_right),
                        ));
                      },
                    ),
            ),
    );
  }
}