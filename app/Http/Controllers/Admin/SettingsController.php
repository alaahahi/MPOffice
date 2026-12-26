<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OfficeSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('admin/settings', [
            'settings' => OfficeSetting::all_settings(),
        ]);
    }

    public function update(Request $request)
    {
        $fields = [
            'office_name_ar', 'office_name_en',
            'mp_name_ar', 'mp_name_en',
            'mp_title_ar', 'mp_title_en',
            'committee_ar', 'committee_en',
            'phone', 'email', 'address',
            'print_margin_top', 'preprinted_paper', 'signature_gold', 'signature_print',
        ];

        // Check everything before saving anything.
        $request->validate([
            'email'            => 'nullable|email',
            'print_margin_top' => 'nullable|integer|min:0|max:200',
            'preprinted_paper' => 'nullable|boolean',
            'signature_gold'   => 'nullable|boolean',
            'signature_print'  => 'nullable|boolean',
            'logo'             => 'nullable|image|max:2048',
            'signature'        => 'nullable|image|mimes:png|max:2048',
            'letterhead'       => 'nullable|image|mimes:png,jpg,jpeg|max:5120',
        ]);

        foreach ($fields as $field) {
            if ($request->has($field)) {
                OfficeSetting::set($field, $request->input($field));
            }
        }

        if ($request->hasFile('logo')) {
            $old = OfficeSetting::get('logo_path');
            if ($old) Storage::disk('public')->delete($old);
            $path = $request->file('logo')->store('office', 'public');
            OfficeSetting::set('logo_path', $path);
        }

        $signature = $request->file('signature');
        if ($signature || $request->boolean('remove_signature')) {
            $old = OfficeSetting::get('signature_path');
            if ($old) Storage::disk('public')->delete($old);
            OfficeSetting::set('signature_path', $signature?->store('office', 'public'));
        }

        $letterhead = $request->file('letterhead');
        if ($letterhead || $request->boolean('remove_letterhead')) {
            $old = OfficeSetting::get('letterhead_path');
            if ($old) Storage::disk('public')->delete($old);
            OfficeSetting::set('letterhead_path', $letterhead?->store('office', 'public'));
        }

        return back()->with('success', 'تم حفظ الإعدادات');
    }

    public function deleteCopyPreset(Request $request)
    {
        $request->validate(['line' => 'required|string']);
        OfficeSetting::deleteCopyPreset($request->input('line'));
        return response()->json(['ok' => true]);
    }
}
