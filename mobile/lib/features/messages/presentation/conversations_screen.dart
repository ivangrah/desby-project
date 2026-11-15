import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/conversation.dart';
import '../../../providers/auth_provider.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});
  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  List<ConversationItem>? _items;
  bool _loading = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    if (auth.status != AuthStatus.authenticated) { setState(() => _items = []); return; }
    setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/conversations');
      final data = res.data as Map<String, dynamic>;
      final list = (data['conversations'] ?? []) as List;
      final iAmClient = auth.user?.isClient ?? true;
      _items = list.whereType<Map>().map((e) => ConversationItem.fromJson(Map<String, dynamic>.from(e), iAmClient: iAmClient)).toList();
    } on ApiException catch (_) { _items = []; } catch (_) { _items = []; }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (auth.status != AuthStatus.authenticated) {
      return Scaffold(appBar: AppBar(title: const Text('Messages')), body: Center(child: ElevatedButton(onPressed: () => context.go('/login'), child: const Text('Se connecter'))));
    }
    return Scaffold(
      appBar: AppBar(title: const Text('Messages')),
      body: _loading && _items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: (_items == null || _items!.isEmpty)
                  ? ListView(children: const [SizedBox(height: 120), Center(child: Text('Aucune conversation pour le moment.'))])
                  : ListView.separated(
                      itemCount: _items!.length,
                      separatorBuilder: (context, index) => const Divider(height: 1),
                      itemBuilder: (c, i) {
                        final it = _items![i];
                        return ListTile(
                          onTap: () async { await context.push('/messages/${it.id}'); _load(); },
                          leading: CircleAvatar(backgroundColor: AppColors.bordeauxSoft, child: Text((it.otherName?.isNotEmpty == true ? it.otherName![0] : '?'), style: const TextStyle(color: AppColors.bordeaux, fontWeight: FontWeight.bold))),
                          title: Text(it.otherName ?? 'Conversation', style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Text(it.lastMessageText ?? '—', maxLines: 1, overflow: TextOverflow.ellipsis),
                          trailing: it.unreadCount > 0
                              ? Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: AppColors.bordeaux, borderRadius: BorderRadius.circular(12)), child: Text('${it.unreadCount}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)))
                              : null,
                        );
                      },
                    ),
            ),
    );
  }
}