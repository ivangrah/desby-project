import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/theme/app_theme.dart';
import '../../../providers/auth_provider.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (auth.status == AuthStatus.unknown) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (auth.status != AuthStatus.authenticated || auth.user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Profil')),
        body: Center(child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.person_outline, size: 64, color: AppColors.bordeaux),
            const SizedBox(height: 12),
            const Text('Connectez-vous pour accéder à votre espace.'),
            const SizedBox(height: 16),
            ElevatedButton(onPressed: () => context.go('/login'), child: const Text('Se connecter')),
            const SizedBox(height: 8),
            OutlinedButton(onPressed: () => context.go('/register'), child: const Text('Créer un compte')),
          ]),
        )),
      );
    }
    final u = auth.user!;
    return Scaffold(
      appBar: AppBar(title: const Text('Mon profil')),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        Row(children: [
          CircleAvatar(radius: 34, backgroundColor: AppColors.bordeauxSoft, child: Text(u.firstName.isNotEmpty ? u.firstName[0] : '?', style: const TextStyle(fontSize: 24, color: AppColors.bordeaux, fontWeight: FontWeight.bold))),
          const SizedBox(width: 14),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(u.fullName, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: AppColors.navy)),
            Text(u.email, style: TextStyle(color: AppColors.navy.withValues(alpha: .6))),
            const SizedBox(height: 4),
            Chip(label: Text(u.isArtisan ? 'Artisan' : 'Client')),
          ])),
        ]),
        const SizedBox(height: 20),
        Card(child: Column(children: [
          ListTile(leading: const Icon(Icons.verified_user_outlined), title: const Text('Vérification (KYC)'), subtitle: Text(u.kycStatus ?? 'non soumis')),
          const Divider(height: 1),
          ListTile(leading: const Icon(Icons.phone_outlined), title: const Text('Téléphone'), subtitle: Text(u.phone ?? '—')),
          const Divider(height: 1),
          ListTile(leading: const Icon(Icons.location_on_outlined), title: const Text('Ville'), subtitle: Text(u.city ?? '—')),
          if (u.isClient) ...[
            const Divider(height: 1),
            ListTile(
              leading: const Icon(Icons.school_outlined),
              title: const Text('Mes tutoriels achetés'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/me/tutorials'),
            ),
          ],
        ])),
        const SizedBox(height: 20),
        OutlinedButton.icon(
          onPressed: () async { await auth.logout(); if (context.mounted) context.go('/login'); },
          icon: const Icon(Icons.logout),
          label: const Text('Se déconnecter'),
        ),
      ]),
    );
  }
}