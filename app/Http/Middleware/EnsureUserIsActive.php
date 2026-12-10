<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! ($user instanceof User)) {
            return $next($request);
        }

        $isActive = $user->exists
            ? (bool) User::query()->whereKey($user->getKey())->value('is_active')
            : $user->isActive();

        if (! $isActive) {
            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return redirect('/login')
                ->with('error', 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.');
        }

        return $next($request);
    }
}
