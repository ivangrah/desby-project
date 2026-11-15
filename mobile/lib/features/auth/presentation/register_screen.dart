import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../../core/theme/app_theme.dart';
import '../../../providers/auth_provider.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});
  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _form = GlobalKey<FormState>();
  String _role = 'client';
  final _first = TextEditingController();
  final _last = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController(text: '+225');
  final _password = TextEditingController();
  final _password2 = TextEditingController();
  bool _accepted = false;
  bool _obscure = true;

  @override
  void dispose() { for (final c in [_first,_last,_email,_phone,_password,_password2]) { c.dispose(); } super.dispose(); }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    if (!_accepted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Vous devez accepter les conditions d\'utilisation.')));
      return;
    }
    final auth = context.read<AuthProvider>();
    final ok = await auth.register({
      'first_name': _first.text.trim(),
      'last_name': _last.text.trim(),
      'email': _email.text.trim(),
      'phone': _phone.text.trim(),
      'password': _password.text,
      'password_confirmation': _password2.text,
      'role': _role,
      'accepted_terms': true,
    });
    if (!mounted) return;
    if (ok) {
      context.go('/');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(auth.error ?? 'Inscription impossible.'), backgroundColor: AppColors.error));
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Créer un compte')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _form,
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'client', label: Text('Client'), icon: Icon(Icons.person_outline)),
                  ButtonSegment(value: 'artisan', label: Text('Artisan'), icon: Icon(Icons.handyman_outlined)),
                ],
                selected: {_role},
                onSelectionChanged: (s) => setState(() => _role = s.first),
              ),
              const SizedBox(height: 16),
              Row(children: [
                Expanded(child: TextFormField(controller: _first, decoration: const InputDecoration(labelText: 'Prénom *'), validator: (v)=>v==null||v.trim().isEmpty?'Requis':null)),
                const SizedBox(width: 12),
                Expanded(child: TextFormField(controller: _last, decoration: const InputDecoration(labelText: 'Nom *'), validator: (v)=>v==null||v.trim().isEmpty?'Requis':null)),
              ]),
              const SizedBox(height: 12),
              TextFormField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email *'), validator: (v)=>v==null||!v.contains('@')?'Email invalide':null),
              const SizedBox(height: 12),
              TextFormField(controller: _phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Téléphone *'), validator: (v)=>v==null||v.trim().length<8?'Numéro invalide':null),
              const SizedBox(height: 12),
              TextFormField(
                controller: _password, obscureText: _obscure,
                decoration: InputDecoration(labelText: 'Mot de passe *', suffixIcon: IconButton(icon: Icon(_obscure?Icons.visibility:Icons.visibility_off), onPressed: ()=>setState(()=>_obscure=!_obscure))),
                validator: (v)=>v==null||v.length<8?'8 caractères minimum':null,
              ),
              const SizedBox(height: 12),
              TextFormField(controller: _password2, obscureText: _obscure, decoration: const InputDecoration(labelText: 'Confirmer le mot de passe *'), validator: (v)=>v!=_password.text?'Les mots de passe ne correspondent pas':null),
              const SizedBox(height: 8),
              CheckboxListTile(
                value: _accepted,
                onChanged: (v) => setState(() => _accepted = v ?? false),
                controlAffinity: ListTileControlAffinity.leading,
                contentPadding: EdgeInsets.zero,
                title: const Text("J'accepte les conditions d'utilisation et la politique de confidentialité", style: TextStyle(fontSize: 13)),
              ),
              const SizedBox(height: 8),
              ElevatedButton(
                onPressed: (auth.loading || !_accepted) ? null : _submit,
                child: auth.loading ? const SizedBox(height: 22, width: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text("Finaliser l'inscription"),
              ),
              const SizedBox(height: 8),
              TextButton(onPressed: () => context.go('/login'), child: const Text('Déjà un compte ? Se connecter')),
            ]),
          ),
        ),
      ),
    );
  }
}