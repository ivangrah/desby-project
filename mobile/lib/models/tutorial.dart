class TutorialItem {
  final int id;
  final String title;
  final String description;
  final int price;
  final String? thumbnail;
  final String? videoUrl;
  final int purchaseCount;
  final double? rating;
  final String? categoryName;
  final String? authorName;
  final bool owned;
  final String? status;

  TutorialItem({
    required this.id,
    required this.title,
    required this.description,
    required this.price,
    this.thumbnail,
    this.videoUrl,
    this.purchaseCount = 0,
    this.rating,
    this.categoryName,
    this.authorName,
    this.owned = false,
    this.status,
  });

  factory TutorialItem.fromJson(Map<String, dynamic> j) {
    final cat = j['category'];
    final author = j['author'];
    return TutorialItem(
      id: j['id'] as int,
      title: (j['title'] ?? '') as String,
      description: (j['description'] ?? '') as String,
      price: (j['price'] ?? 0) is int ? j['price'] as int : int.tryParse('${j['price']}') ?? 0,
      thumbnail: j['thumbnail'] as String?,
      videoUrl: j['video_url'] as String?,
      purchaseCount: (j['purchase_count'] ?? 0) is int ? j['purchase_count'] as int : int.tryParse('${j['purchase_count']}') ?? 0,
      rating: j['rating'] == null ? null : double.tryParse('${j['rating']}'),
      categoryName: cat is Map ? cat['name'] as String? : null,
      authorName: author is Map ? '${author['first_name'] ?? ''} ${author['last_name'] ?? ''}'.trim() : null,
      owned: j['owned'] == true,
      status: j['status'] as String?,
    );
  }
}