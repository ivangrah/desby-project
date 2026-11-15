import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../providers/auth_provider.dart';
import '../../search/presentation/search_screen.dart';
import '../../tutorials/presentation/tutorials_screen.dart';
import '../../bookings/presentation/bookings_screen.dart';
import '../../profile/presentation/profile_screen.dart';
import '../../messages/presentation/conversations_screen.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final authed = auth.status == AuthStatus.authenticated;
    final tabs = <Widget>[
      const SearchScreen(),
      const TutorialsScreen(),
      if (authed) const ConversationsScreen(),
      if (authed) const BookingsScreen(),
      const ProfileScreen(),
    ];
    final items = <BottomNavigationBarItem>[
      const BottomNavigationBarItem(icon: Icon(Icons.search), label: 'Artisans'),
      const BottomNavigationBarItem(icon: Icon(Icons.school_outlined), label: 'Tutoriels'),
      if (authed) const BottomNavigationBarItem(icon: Icon(Icons.chat_bubble_outline), label: 'Messages'),
      if (authed) const BottomNavigationBarItem(icon: Icon(Icons.calendar_month_outlined), label: 'Réservations'),
      const BottomNavigationBarItem(icon: Icon(Icons.person_outline), label: 'Profil'),
    ];
    final safeIndex = _index.clamp(0, tabs.length - 1);
    return Scaffold(
      body: IndexedStack(index: safeIndex, children: tabs),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: safeIndex,
        onTap: (i) => setState(() => _index = i),
        items: items,
      ),
    );
  }
}