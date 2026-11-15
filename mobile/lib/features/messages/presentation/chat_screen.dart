import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/conversation.dart';
import '../../../providers/auth_provider.dart';

class ChatScreen extends StatefulWidget {
  final int conversationId;
  const ChatScreen({super.key, required this.conversationId});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  List<ChatMessage>? _messages;
  bool _loading = false;
  bool _sending = false;
  final _controller = TextEditingController();
  final _scroll = ScrollController();
  Timer? _timer;

  @override
  void initState() { super.initState(); _load(); _timer = Timer.periodic(const Duration(seconds: 10), (_) => _load(silent: true)); }
  @override
  void dispose() { _timer?.cancel(); _controller.dispose(); _scroll.dispose(); super.dispose(); }

  Future<void> _load({bool silent = false}) async {
    if (!silent) setState(() => _loading = true);
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/conversations/${widget.conversationId}/messages');
      final data = res.data as Map<String, dynamic>;
      final list = (data['messages'] ?? []) as List;
      _messages = list.whereType<Map>().map((e) => ChatMessage.fromJson(Map<String, dynamic>.from(e))).toList();
    } catch (_) { if (!silent) _messages = []; }
    if (mounted) {
      setState(() => _loading = false);
      if (!silent) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
        });
      }
    }
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      final api = context.read<ApiClient>();
      await api.post('/messages', data: {'conversation_id': widget.conversationId, 'content': text});
      _controller.clear();
      await _load();
      if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.error));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Envoi impossible.')));
    }
    if (mounted) setState(() => _sending = false);
  }

  @override
  Widget build(BuildContext context) {
    final me = context.watch<AuthProvider>().user?.id;
    return Scaffold(
      appBar: AppBar(title: const Text('Discussion')),
      body: Column(children: [
        Expanded(
          child: _loading && _messages == null
              ? const Center(child: CircularProgressIndicator())
              : ListView.builder(
                  controller: _scroll,
                  padding: const EdgeInsets.all(12),
                  itemCount: _messages?.length ?? 0,
                  itemBuilder: (c, i) {
                    final m = _messages![i];
                    final mine = m.senderId == me;
                    final display = m.type == 'text' || m.type == 'offer' || m.type == 'quote' ? (m.content.isNotEmpty ? m.content : '[message]')
                        : m.type == 'image' ? '📷 Photo' : m.type == 'audio' ? '🎤 Message vocal' : '📎 Pièce jointe';
                    return Align(
                      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                      child: Container(
                        margin: const EdgeInsets.symmetric(vertical: 4),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
                        decoration: BoxDecoration(color: mine ? AppColors.bordeaux : Colors.white, borderRadius: BorderRadius.circular(14), border: mine ? null : Border.all(color: AppColors.navy.withValues(alpha: .08))),
                        child: Text(display, style: TextStyle(color: mine ? Colors.white : AppColors.navy)),
                      ),
                    );
                  },
                ),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
            child: Row(children: [
              Expanded(child: TextField(controller: _controller, minLines: 1, maxLines: 4, decoration: const InputDecoration(hintText: 'Écrire un message…'))),
              const SizedBox(width: 8),
              IconButton.filled(
                onPressed: _sending ? null : _send,
                style: IconButton.styleFrom(backgroundColor: AppColors.bordeaux, foregroundColor: Colors.white),
                icon: _sending ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.send),
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}