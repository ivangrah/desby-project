class ConversationItem {
  final int id;
  final int clientId;
  final int artisanId;
  final DateTime? lastMessageAt;
  final String? otherName;
  final String? otherAvatar;
  final String? lastMessageText;
  final String? lastMessageType;
  final int unreadCount;

  ConversationItem({
    required this.id,
    required this.clientId,
    required this.artisanId,
    this.lastMessageAt,
    this.otherName,
    this.otherAvatar,
    this.lastMessageText,
    this.lastMessageType,
    this.unreadCount = 0,
  });

  factory ConversationItem.fromJson(Map<String, dynamic> j, {required bool iAmClient}) {
    final other = (iAmClient ? j['artisan'] : j['client']) as Map<String, dynamic>?;
    final last = j['last_message'] as Map<String, dynamic>?;
    String? text;
    if (last != null) {
      final type = (last['type'] ?? 'text').toString();
      if (type == 'text' || type == 'offer' || type == 'quote') {
        text = last['content']?.toString();
      } else if (type == 'image') {
        text = 'Photo';
      } else if (type == 'audio') {
        text = 'Message vocal';
      } else {
        text = 'Pièce jointe';
      }
    }
    DateTime? at;
    final raw = j['last_message_at'] ?? last?['created_at'];
    if (raw != null) at = DateTime.tryParse(raw.toString());
    return ConversationItem(
      id: j['id'] as int,
      clientId: j['client_id'] as int,
      artisanId: j['artisan_id'] as int,
      lastMessageAt: at,
      otherName: other == null ? null : '${other['first_name'] ?? ''} ${other['last_name'] ?? ''}'.trim(),
      otherAvatar: other?['avatar'] as String?,
      lastMessageText: text,
      lastMessageType: last?['type']?.toString(),
      unreadCount: (j['unread_count'] ?? 0) is int ? j['unread_count'] as int : int.tryParse('${j['unread_count']}') ?? 0,
    );
  }
}

class ChatMessage {
  final int id;
  final int senderId;
  final String content;
  final String type;
  final String? fileUrl;
  final DateTime? createdAt;
  final Map<String, dynamic>? replyTo;

  ChatMessage({required this.id, required this.senderId, required this.content, required this.type, this.fileUrl, this.createdAt, this.replyTo});

  factory ChatMessage.fromJson(Map<String, dynamic> j) => ChatMessage(
        id: j['id'] as int,
        senderId: j['sender_id'] as int,
        content: (j['content'] ?? '').toString(),
        type: (j['type'] ?? 'text').toString(),
        fileUrl: j['file_url'] as String?,
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at'].toString()) : null,
        replyTo: j['reply_to'] is Map<String, dynamic> ? j['reply_to'] as Map<String, dynamic> : null,
      );
}