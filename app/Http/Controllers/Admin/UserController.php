<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(): Response
    {
        $users = User::withCount('documents')
            ->orderBy('name')
            ->paginate(20);

        return Inertia::render('admin/users/index', [
            'users' => $users,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/users/create');
    }

    public function edit(User $user): Response
    {
        return Inertia::render('admin/users/edit', ['user' => $user]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|min:8',
            'role'     => 'required|in:admin,user',
        ]);

        $validated['password'] = Hash::make($validated['password']);
        User::create($validated);

        return redirect()->route('admin.users.index')
            ->with('success', 'تم إضافة المستخدم');
    }

    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name'  => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,'.$user->id,
            'role'  => 'required|in:admin,user',
        ]);

        // The last thing an admin should be able to do by accident is lock themselves out.
        if ($user->is($request->user()) && $validated['role'] !== 'admin') {
            throw ValidationException::withMessages(['role' => 'لا يمكنك إزالة صلاحية المدير عن حسابك.']);
        }

        if ($request->filled('password')) {
            $request->validate(['password' => 'min:8']);
            $validated['password'] = Hash::make($request->password);
        }

        $user->update($validated);

        return back()->with('success', 'تم تحديث المستخدم');
    }

    public function destroy(User $user)
    {
        if ($user->id === auth()->id()) {
            return back()->with('error', 'لا يمكنك حذف حسابك الخاص');
        }

        if ($user->documents()->withTrashed()->exists()) {
            return back()->with('error', 'لا يمكن حذف مستخدم لديه مستندات، لأن حذفه يمسحها نهائياً.');
        }

        if (\App\Models\Scan::where('user_id', $user->id)->exists()) {
            return back()->with('error', 'لا يمكن حذف مستخدم له ملفات ممسوحة في الأرشيف.');
        }

        $user->delete();

        return back()->with('success', 'تم حذف المستخدم');
    }
}
