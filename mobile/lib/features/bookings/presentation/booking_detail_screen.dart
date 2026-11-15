import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';

class BookingDetailScreen extends StatefulWidget {
  final int id;
  const BookingDetailScreen({super.key, required this.id});
  @override
  State<BookingDetailScreen> createState() => _BookingDetailScreenState();
}

class _BookingDetailScreenState extends State<BookingDetailScreen> {
  Map<String, dynamic>? _b;
  bool _loading = true;
  String? _error;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/bookings/${widget.id}');
      final data = res.data as Map<String, dynamic>;
      _b = Map<String, dynamic>.from((data['booking'] ?? data) as Map);
    } catch (e) { _error = e.toString(); }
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
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    if (_error != null || _b == null) return Scaffold(appBar: AppBar(), body: Center(child: Text(_error ?? 'Réservation introuvable.')));
    final b = _b!;
    final artisan = b['artisan'] as Map<String, dynamic>?;
    final client = b['client'] as Map<String, dynamic>?;
    final cat = b['category'] as Map<String, dynamic>?;
    final artisanName = artisan == null ? null : '${artisan['first_name'] ?? ''} ${artisan['last_name'] ?? ''}'.trim();
    final clientName = client == null ? null : '${client['first_name'] ?? ''} ${client['last_name'] ?? ''}'.trim();
    return Scaffold(
      appBar: AppBar(title: const Text('Détail réservation')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: const EdgeInsets.all(16), children: [
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(color: AppColors.vertSoft, borderRadius: BorderRadius.circular(999)), child: Text(_statusLabel((b['status'] ?? '').toString()), style: const TextStyle(color: AppColors.vert, fontWeight: FontWeight.w700))),
              const Spacer(),
              Text('#${b['id']}', style: TextStyle(color: AppColors.navy.withValues(alpha: .5))),
            ]),
            const SizedBox(height: 12),
            Text((b['description'] ?? 'Intervention').toString(), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.navy)),
            if (cat?['name'] != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(cat!['name'].toString(), style: TextStyle(color: AppColors.navy.withValues(alpha: .6)))),
          ]))),
          const SizedBox(height: 12),
          Card(child: Column(children: [
            if (artisanName != null && artisanName.isNotEmpty) ListTile(leading: const Icon(Icons.handyman_outlined), title: const Text('Artisan'), subtitle: Text(artisanName)),
            if (clientName != null && clientName.isNotEmpty) ListTile(leading: const Icon(Icons.person_outline), title: const Text('Client'), subtitle: Text(clientName)),
            ListTile(leading: const Icon(Icons.place_outlined), title: const Text('Adresse'), subtitle: Text((b['address'] ?? '—').toString())),
            ListTile(leading: const Icon(Icons.schedule), title: const Text('Date prévue'), subtitle: Text((b['scheduled_at'] ?? '—').toString())),
            if (b['estimated_price'] != null) ListTile(leading: const Icon(Icons.payments_outlined), title: const Text('Prix estimé'), subtitle: Text('${b['estimated_price']} FCFA')),
            if (b['final_price'] != null) ListTile(leading: const Icon(Icons.receipt_long_outlined), title: const Text('Prix final'), subtitle: Text('${b['final_price']} FCFA')),
            if (b['cancellation_reason'] != null) ListTile(leading: const Icon(Icons.info_outline), title: const Text('Motif annulation'), subtitle: Text(b['cancellation_reason'].toString())),
          ])),
        ]),
      ),
    );
  }
}