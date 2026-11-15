import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/artisan.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  List<ArtisanSummary>? _items;
  String _query = '';
  bool _loading = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/artisans', query: {if (_query.isNotEmpty) 'search': _query, 'per_page': 20});
      final data = res.data;
      List list = [];
      if (data is Map) list = (data['artisans'] ?? data['data'] ?? []) as List;
      if (data is List) list = data;
      _items = list.whereType<Map>().map((e) => ArtisanSummary.fromJson(Map<String, dynamic>.from(e))).toList();
    } catch (_) {
      _items = [];
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Artisans')),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
          child: TextField(
            decoration: InputDecoration(
              hintText: 'Rechercher un métier, une ville…',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: IconButton(icon: const Icon(Icons.tune), onPressed: _load),
            ),
            onSubmitted: (v) { _query = v; _load(); },
            onChanged: (v) => _query = v,
          ),
        ),
        Expanded(
          child: _loading && _items == null
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _load,
                  child: (_items == null || _items!.isEmpty)
                      ? ListView(children: const [SizedBox(height: 120), Center(child: Text('Aucun artisan trouvé.'))])
                      : ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: _items!.length,
                          separatorBuilder: (context, index) => const SizedBox(height: 10),
                          itemBuilder: (c, i) {
                            final a = _items![i];
                            return Card(
                              child: ListTile(
                                onTap: () => context.push('/artisans/${a.id}'),
                                leading: CircleAvatar(backgroundColor: AppColors.bordeauxSoft, child: Text(a.firstName.isNotEmpty ? a.firstName[0] : '?', style: const TextStyle(color: AppColors.bordeaux, fontWeight: FontWeight.bold))),
                                title: Text(a.fullName, style: const TextStyle(fontWeight: FontWeight.w700)),
                                subtitle: Text([if (a.categories.isNotEmpty) a.categories.first, if (a.city != null) a.city!].join(' · ')),
                                trailing: a.rating != null ? Row(mainAxisSize: MainAxisSize.min, children: [const Icon(Icons.star, color: AppColors.sun, size: 18), Text(a.rating!.toStringAsFixed(1))]) : const Icon(Icons.chevron_right),
                              ),
                            );
                          },
                        ),
                ),
        ),
      ]),
    );
  }
}