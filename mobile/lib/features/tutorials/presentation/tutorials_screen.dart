import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/tutorial.dart';

class TutorialsScreen extends StatefulWidget {
  const TutorialsScreen({super.key});
  @override
  State<TutorialsScreen> createState() => _TutorialsScreenState();
}

class _TutorialsScreenState extends State<TutorialsScreen> {
  List<TutorialItem>? _items;
  bool _loading = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/tutorials', query: {'per_page': 20});
      final data = res.data as Map<String, dynamic>;
      final list = (data['tutorials'] ?? []) as List;
      _items = list.whereType<Map>().map((e) => TutorialItem.fromJson(Map<String, dynamic>.from(e))).toList();
    } catch (_) { _items = []; }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Tutoriels')),
      body: _loading && _items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: (_items == null || _items!.isEmpty)
                  ? ListView(children: const [SizedBox(height: 120), Center(child: Text('Aucun tutoriel disponible pour le moment.'))])
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _items!.length,
                      separatorBuilder: (context, index) => const SizedBox(height: 12),
                      itemBuilder: (c, i) {
                        final t = _items![i];
                        return Card(
                          child: InkWell(
                            onTap: () => context.push('/tutorials/${t.id}'),
                            borderRadius: BorderRadius.circular(16),
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Row(children: [
                                  Container(height: 44, width: 44, decoration: BoxDecoration(color: AppColors.bordeauxSoft, borderRadius: BorderRadius.circular(12)), child: const Icon(Icons.play_circle_fill, color: AppColors.bordeaux)),
                                  const SizedBox(width: 12),
                                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                    Text(t.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                                    if (t.categoryName != null) Text(t.categoryName!, style: TextStyle(fontSize: 12, color: AppColors.navy.withValues(alpha: .55))),
                                  ])),
                                ]),
                                const SizedBox(height: 8),
                                Text(t.description, maxLines: 2, overflow: TextOverflow.ellipsis),
                                const SizedBox(height: 10),
                                Row(children: [
                                  Text(t.price == 0 ? 'Gratuit' : '${t.price} FCFA', style: const TextStyle(color: AppColors.bordeaux, fontWeight: FontWeight.w800)),
                                  const Spacer(),
                                  const Icon(Icons.chevron_right),
                                ]),
                              ]),
                            ),
                          ),
                        );
                      },
                    ),
            ),
    );
  }
}