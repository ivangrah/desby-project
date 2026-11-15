class AppConfig {
  // URL de base de l'API Laravel (sans slash final). Ajuster selon l'environnement.
  // Émulateur Android : http://10.0.2.2:8000/api
  // iOS simulateur / desktop : http://127.0.0.1:8000/api
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:8000/api',
  );

  static const String appName = 'Desby';
}