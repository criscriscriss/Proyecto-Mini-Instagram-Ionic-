<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Message;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    /** Lista de conversaciones del usuario actual con último mensaje y no leídos */
    public function conversations(Request $request)
    {
        $userId = $request->user()->id;

        $conversations = Message::where('sender_id', $userId)
            ->orWhere('receiver_id', $userId)
            ->get()
            ->groupBy(function ($msg) use ($userId) {
                return $msg->sender_id === $userId ? $msg->receiver_id : $msg->sender_id;
            })
            ->map(function ($msgs, $friendId) use ($userId) {
                $last = $msgs->sortByDesc('created_at')->first();
                $unread = $msgs->where('receiver_id', $userId)->whereNull('read_at')->count();
                $friend = User::with('profile')->find($friendId);

                return [
                    'friend'       => $friend,
                    'last_message' => $last,
                    'unread_count' => $unread,
                ];
            })
            ->sortByDesc(fn($c) => $c['last_message']->created_at)
            ->values();

        return response()->json($conversations);
    }

    /** Total de mensajes no leídos (para el badge global) */
    public function unreadCount(Request $request)
    {
        $count = Message::where('receiver_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json(['unread' => $count]);
    }

    /** Historial de mensajes entre el usuario actual y otro usuario */
    public function history(Request $request, User $user)
    {
        $myId = $request->user()->id;

        $messages = Message::where(function ($q) use ($myId, $user) {
                $q->where('sender_id', $myId)->where('receiver_id', $user->id);
            })
            ->orWhere(function ($q) use ($myId, $user) {
                $q->where('sender_id', $user->id)->where('receiver_id', $myId);
            })
            ->with(['sender.profile', 'receiver.profile'])
            ->orderBy('created_at')
            ->get();

        // Marcar como leídos los mensajes recibidos
        Message::where('sender_id', $user->id)
            ->where('receiver_id', $myId)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json($messages);
    }

    /** Enviar mensaje (solo entre amigos) */
    public function send(Request $request, User $user)
    {
        $me = $request->user();

        $areFriends = \App\Models\Friendship::where(function ($q) use ($me, $user) {
                $q->where('user_id', $me->id)->where('friend_id', $user->id);
            })
            ->orWhere(function ($q) use ($me, $user) {
                $q->where('user_id', $user->id)->where('friend_id', $me->id);
            })
            ->where('status', 'accepted')
            ->exists();

        if (!$areFriends) {
            return response()->json(['message' => 'Solo puedes escribir a tus amigos'], 403);
        }

        $data = $request->validate(['content' => 'required|string|max:1000']);

        $message = Message::create([
            'sender_id'   => $me->id,
            'receiver_id' => $user->id,
            'content'     => $data['content'],
        ]);

        return response()->json($message->load('sender.profile'));
    }

    /** Marcar conversación como leída */
    public function markRead(Request $request, User $user)
    {
        Message::where('sender_id', $user->id)
            ->where('receiver_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['ok' => true]);
    }
}
