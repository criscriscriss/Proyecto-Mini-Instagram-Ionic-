<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\LikeController;
use App\Http\Controllers\FriendshipController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\UserController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', function (Request $request) {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'ok']);
    });

    Route::get('/me', [AuthController::class, 'me']);

    // posts — /friends debe ir ANTES de /{post} para no ser capturada como ID
    Route::get('/posts/friends', [PostController::class, 'friendsPosts']);
    Route::get('/posts', [PostController::class, 'index']);
    Route::post('/posts', [PostController::class, 'store']);
    Route::get('/posts/{post}', [PostController::class, 'show']);
    Route::delete('/posts/{post}', [PostController::class, 'destroy']);

    // comments
    Route::get('/posts/{post}/comments', [CommentController::class, 'index']);
    Route::post('/posts/{post}/comments', [CommentController::class, 'store']);

    // likes
    Route::post('/posts/{post}/like', [LikeController::class, 'like']);
    Route::delete('/posts/{post}/like', [LikeController::class, 'unlike']);

    // friendships
    Route::post('/users/{user}/friend', [FriendshipController::class, 'send']);
    Route::get('/friends', [FriendshipController::class, 'myFriends']);
    Route::post('/friendships/{friendship}/accept', [FriendshipController::class, 'accept']);
    Route::get('/friendships/pending', [FriendshipController::class, 'pending']);

    // users — /search debe ir ANTES de /{user}
    Route::get('/users/search', [UserController::class, 'search']);

    // messages — rutas fijas antes de las con parámetro
    Route::get('/messages/conversations', [MessageController::class, 'conversations']);
    Route::get('/messages/unread', [MessageController::class, 'unreadCount']);
    Route::get('/messages/{user}', [MessageController::class, 'history']);
    Route::post('/messages/{user}', [MessageController::class, 'send']);
    Route::post('/messages/{user}/read', [MessageController::class, 'markRead']);
});
