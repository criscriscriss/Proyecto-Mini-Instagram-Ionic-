<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;

class UserController extends Controller
{
    /** Búsqueda de usuarios por nombre o username (coincidencia parcial) */
    public function search(Request $request)
    {
        $q = $request->query('q', '');

        if (strlen($q) < 2) {
            return response()->json([]);
        }

        $term = '%' . $q . '%';

        $users = User::with('profile')
            ->where(function ($query) use ($term) {
                $query->where('name', 'LIKE', $term)
                      ->orWhereHas('profile', function ($pq) use ($term) {
                          $pq->where('username', 'LIKE', $term);
                      });
            })
            ->where('id', '!=', $request->user()->id)
            ->limit(10)
            ->get()
            ->map(fn($u) => [
                'id'       => $u->id,
                'name'     => $u->name,
                'username' => $u->profile?->username,
                'avatar'   => $u->profile?->avatar,
            ]);

        return response()->json($users);
    }
}
