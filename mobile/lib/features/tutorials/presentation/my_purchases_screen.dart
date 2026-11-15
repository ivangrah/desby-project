import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';

class MyPurchasesScreen extends StatefulWidget {
  const MyPurchasesScreen({super.key});
  @override
  State<MyPurchasesScreen> createState() => _MyPurchasesScreenState();
}

class _MyPurchasesScreenState extends State<MyPurchasesScreen> {
  List<dynamic>? _items;
  bool _loading = true;
  String? _error;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/tutorials/purchases');
      final data = res.data as Map<String, dynamic>;
      _items = (data['purchases'] ?? []) as List;
      _error = null;
    } catch (e) { _error = e.toString(); _items = []; }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mes tutoriels achetés')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Padding(padding: const EdgeInsets.all(20), child: Text('Impossible de charger vos achats.\n$_error', textAlign: TextAlign.center)))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: (_items == null || _items!.isEmpty)
                      ? ListView(children: const [SizedBox(height: 120), Center(child: Text('Aucun tutoriel acheté pour le moment.'))])
                      : ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _items!.length,
                          separatorBuilder: (context, index) => const SizedBox(height: 10),
                          itemBuilder: (c, i) {
                            final p = Map<String, dynamic>.from(_items![i] as Map);
                            final author = p['author'] as Map<String, dynamic>?;
                            final authorName = author == null ? null : '${author['first_name'] ?? ''} ${author['last_name'] ?? ''}'.trim();
                            return Card(
                              child: ListTile(
                                onTap: () => context.push('/tutorials/${p['id']}'),
                                leading: Container(height: 44, width: 44, decoration: BoxDecoration(color: AppColors.vertSoft, borderRadius: BorderRadius.circular(12)), child: const Icon(Icons.play_circle_fill, color: AppColors.vert)),
                                title: Text((p['title'] ?? 'Tutoriel').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
                                subtitle: Text([if (authorName != null && authorName.isNotEmpty) authorName, if (p['paid_at'] != null) 'Acheté'].whereType<String>().join(' · ')),
                                trailing: const Icon(Icons.chevron_right),
                              ),
                            );
                          },
                        ),
                ),
    );
  }
}