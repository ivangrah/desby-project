class ArtisanSummary {
  final int id;
  final String firstName;
  final String lastName;
  final String? avatar;
  final String? city;
  final double? rating;
  final int? reviewsCount;
  final bool verified;
  final bool available;
  final List<String> categories;
  final String? bio;
  final Map<String, dynamic> raw;

  ArtisanSummary({
    required this.id,
    required this.firstName,
    required this.lastName,
    this.avatar,
    this.city,
    this.rating,
    this.reviewsCount,
    this.verified = false,
    this.available = false,
    this.categories = const [],
    this.bio,
    this.raw = const {},
  });

  String get fullName => '$firstName $lastName'.trim();

  factory ArtisanSummary.fromJson(Map<String, dynamic> j) {
    final profile = j['artisan_profile'] ?? j['profile'] ?? {};
    final cats = <String>[];
    final rawCats = profile is Map ? (profile['categories'] ?? j['categories']) : j['categories'];
    if (rawCats is List) {
      for (final c in rawCats) {
        if (c is Map && c['name'] != null) cats.add(c['name'].toString());
        if (c is String) cats.add(c);
      }
    }
    final avg = j['average_rating'] ?? j['rating'] ?? j['reviews_avg_rating'];
    return ArtisanSummary(
      id: j['id'] as int,
      firstName: (j['first_name'] ?? '') as String,
      lastName: (j['last_name'] ?? '') as String,
      avatar: j['avatar'] as String?,
      city: j['city'] as String?,
      rating: avg == null ? null : double.tryParse(avg.toString()),
      reviewsCount: j['reviews_count'] is int ? j['reviews_count'] as int : int.tryParse('${j['reviews_count'] ?? ''}'),
      verified: j['is_verified'] == true || j['is_approved'] == true || j['verification_status'] == 'verified',
      available: j['is_available'] == true || j['available'] == true,
      categories: cats,
      bio: (profile is Map ? profile['bio'] : null) as String? ?? j['bio'] as String?,
      raw: j,
    );
  }
}