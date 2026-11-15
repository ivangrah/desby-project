class AppUser {
  final int id;
  final String firstName;
  final String lastName;
  final String email;
  final String? phone;
  final String? city;
  final String? avatar;
  final String role; // client, artisan, admin
  final String? kycStatus;
  final bool emailVerified;
  final Map<String, dynamic> raw;

  AppUser({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    this.phone,
    this.city,
    this.avatar,
    required this.role,
    this.kycStatus,
    required this.emailVerified,
    this.raw = const {},
  });

  String get fullName => '$firstName $lastName'.trim();
  bool get isArtisan => role == 'artisan';
  bool get isClient => role == 'client';

  factory AppUser.fromJson(Map<String, dynamic> j) => AppUser(
        id: j['id'] as int,
        firstName: (j['first_name'] ?? '') as String,
        lastName: (j['last_name'] ?? '') as String,
        email: (j['email'] ?? '') as String,
        phone: j['phone'] as String?,
        city: j['city'] as String?,
        avatar: j['avatar'] as String?,
        role: (j['role'] ?? 'client') as String,
        kycStatus: j['kyc_status'] as String?,
        emailVerified: j['email_verified_at'] != null,
        raw: j,
      );
}