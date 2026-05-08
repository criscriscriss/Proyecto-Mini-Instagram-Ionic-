<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PostController extends Controller
{
     public function index()
    {
        // feed simple: últimos posts con user, profile, likes, comments
        return Post::with(['user.profile', 'likes', 'comments.user.profile'])
            ->latest()
            ->paginate(20);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'image' => 'required|image|max:2048',
            'caption' => 'nullable|string'
        ]);

        $path = $request->file('image')->store('posts', 'public');

        $post = Post::create([
            'user_id' => $request->user()->id,
            'image' => $path,
            'caption' => $data['caption'] ?? null,
        ]);

        return $post->load('user.profile');
    }

    public function show(Post $post)
    {
        return $post->load(['user.profile','comments.user.profile','likes']);
    }

    public function destroy(Post $post, Request $request)
    {
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message'=>'No autorizado'], 403);
        }

        Storage::disk('public')->delete($post->image);
        $post->delete();
        return response()->json(['message'=>'Eliminado']);
    }

    /** Posts de amigos agrupados por usuario (para la barra de stories) */
    public function friendsPosts(Request $request)
    {
        $me = $request->user();

        // IDs de amigos aceptados (en ambas direcciones)
        $friendIds = \App\Models\Friendship::where(function ($q) use ($me) {
                $q->where('user_id', $me->id)->orWhere('friend_id', $me->id);
            })
            ->where('status', 'accepted')
            ->get()
            ->map(fn($f) => $f->user_id === $me->id ? $f->friend_id : $f->user_id)
            ->unique()
            ->values();

        $posts = Post::with(['user.profile', 'likes', 'comments'])
            ->whereIn('user_id', $friendIds)
            ->latest()
            ->get();

        // Agrupar por usuario
        $grouped = $posts->groupBy('user_id')->map(function ($userPosts) {
            return [
                'user'  => $userPosts->first()->user,
                'posts' => $userPosts->values(),
            ];
        })->values();

        return response()->json($grouped);
    }
}
