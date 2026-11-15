import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:video_player/video_player.dart';
import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../../models/tutorial.dart';

class TutorialDetailScreen extends StatefulWidget {
  final int id;
  const TutorialDetailScreen({super.key, required this.id});
  @override
  State<TutorialDetailScreen> createState() => _TutorialDetailScreenState();
}

class _TutorialDetailScreenState extends State<TutorialDetailScreen> {
  TutorialItem? _t;
  bool _loading = true;
  String? _error;
  VideoPlayerController? _video;

  @override
  void initState() { super.initState(); _load(); }

  @override
  void dispose() { _video?.dispose(); super.dispose(); }

  Future<void> _load() async {
    try {
      final api = context.read<ApiClient>();
      final res = await api.get('/tutorials/${widget.id}');
      final data = res.data as Map<String, dynamic>;
      _t = TutorialItem.fromJson(Map<String, dynamic>.from(data['tutorial'] as Map));
      if (_t!.owned && _t!.videoUrl != null) {
        _video = VideoPlayerController.networkUrl(Uri.parse(_t!.videoUrl!));
        await _video!.initialize();
      }
    } catch (e) { _error = e.toString(); }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    if (_error != null || _t == null) return Scaffold(appBar: AppBar(), body: Center(child: Text(_error ?? 'Tutoriel introuvable.')));
    final t = _t!;
    return Scaffold(
      appBar: AppBar(title: Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis)),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (t.owned && _video != null && _video!.value.isInitialized) ...[
          AspectRatio(aspectRatio: _video!.value.aspectRatio, child: VideoPlayer(_video!)),
          const SizedBox(height: 8),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            IconButton(icon: Icon(_video!.value.isPlaying ? Icons.pause_circle : Icons.play_circle, size: 40, color: AppColors.bordeaux), onPressed: () { setState(() { _video!.value.isPlaying ? _video!.pause() : _video!.play(); }); }),
          ]),
          const SizedBox(height: 12),
        ] else Container(
          height: 180, decoration: BoxDecoration(color: AppColors.navy, borderRadius: BorderRadius.circular(16)),
          child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.lock_outline, color: Colors.white70, size: 40),
            const SizedBox(height: 8),
            Text(t.owned ? 'Vidéo indisponible' : 'Achetez ce tutoriel pour le visionner', style: const TextStyle(color: Colors.white70)),
          ])),
        ),
        const SizedBox(height: 16),
        Text(t.title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.navy)),
        const SizedBox(height: 6),
        Text(t.price == 0 ? 'Gratuit' : '${t.price} FCFA', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.bordeaux)),
        const SizedBox(height: 12),
        Text(t.description),
        const SizedBox(height: 20),
        if (!t.owned)
          ElevatedButton(onPressed: () { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Connectez-vous pour acheter ce tutoriel.'))); }, child: const Text('Acheter / Débloquer')),
      ]),
    );
  }
}