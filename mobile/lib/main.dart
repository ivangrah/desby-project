import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/network/api_client.dart';
import 'core/theme/app_theme.dart';
import 'providers/auth_provider.dart';
import 'routing/app_router.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final api = ApiClient();
  final auth = AuthProvider(api)..init();
  runApp(DesbyApp(api: api, auth: auth));
}

class DesbyApp extends StatefulWidget {
  final ApiClient api;
  final AuthProvider auth;
  const DesbyApp({super.key, required this.api, required this.auth});

  @override
  State<DesbyApp> createState() => _DesbyAppState();
}

class _DesbyAppState extends State<DesbyApp> {
  late final _router = createRouter(widget.auth);

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<ApiClient>.value(value: widget.api),
        ChangeNotifierProvider<AuthProvider>.value(value: widget.auth),
      ],
      child: MaterialApp.router(
        title: 'Desby',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        routerConfig: _router,
      ),
    );
  }
}