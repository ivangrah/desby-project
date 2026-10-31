<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    private function base(Request $request)
    {
        return DB::table('notifications')
            ->where('notifiable_type', get_class($request->user()))
            ->where('notifiable_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        $items = $this->base($request)->orderByDesc('created_at')->limit(30)->get()->map(function ($n) {
            $data = json_decode($n->data, true) ?? [];
            return [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $data['title'] ?? '',
                'message' => $data['message'] ?? '',
                'url' => $data['url'] ?? null,
                'read' => $n->read_at !== null,
                'created_at' => $n->created_at,
            ];
        });

        $user = $request->user();
        $unreadMessages = Message::whereNull('read_at')
            ->where('sender_id', '!=', $user->id)
            ->whereHas('conversation', fn ($q) => $q->where('client_id', $user->id)->orWhere('artisan_id', $user->id))
            ->count();

        return response()->json([
            'notifications' => $items,
            'unread_count' => $this->base($request)->whereNull('read_at')->count(),
            'unread_messages' => $unreadMessages,
        ]);
    }

    public function markRead(Request $request, string $id)
    {
        $this->base($request)->where('id', $id)->update(['read_at' => now()]);
        return response()->json(['message' => 'Notification lue.']);
    }

    public function markAllRead(Request $request)
    {
        $this->base($request)->whereNull('read_at')->update(['read_at' => now()]);
        return response()->json(['message' => 'Toutes les notifications sont lues.']);
    }
}
