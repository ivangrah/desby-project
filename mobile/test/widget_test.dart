import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:desby_mobile/core/theme/app_theme.dart';

void main() {
  test('AppTheme light theme uses Desby colors', () {
    final theme = AppTheme.light;
    expect(theme.colorScheme.primary, AppColors.bordeaux);
    expect(theme.scaffoldBackgroundColor, AppColors.background);
  });

  testWidgets('Material widgets can render with Desby theme', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light,
        home: const Scaffold(body: Text('Desby')),
      ),
    );
    expect(find.text('Desby'), findsOneWidget);
  });
}
