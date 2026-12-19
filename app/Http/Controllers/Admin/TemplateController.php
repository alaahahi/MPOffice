<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TemplateController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/templates/index', [
            'templates' => DocumentTemplate::orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        DocumentTemplate::create($this->validated($request));

        return back()->with('success', 'تم إضافة القالب');
    }

    public function update(Request $request, DocumentTemplate $template)
    {
        $template->update($this->validated($request, $template));

        return back()->with('success', 'تم تحديث القالب');
    }

    public function destroy(DocumentTemplate $template)
    {
        $template->delete();

        return back()->with('success', 'تم حذف القالب');
    }

    private function validated(Request $request, ?DocumentTemplate $template = null): array
    {
        return $request->validate([
            'name'        => ['required', 'string', 'max:100', Rule::unique('document_templates')->ignore($template)],
            'description' => ['nullable', 'string', 'max:255'],
            'to_title'    => ['nullable', 'string', 'max:255'],
            'subject'     => ['nullable', 'string', 'max:255'],
            'body'        => ['required', 'string', 'max:10000'],
        ], [
            'name.required' => 'اسم القالب مطلوب.',
            'name.unique'   => 'يوجد قالب بهذا الاسم.',
            'body.required' => 'نص القالب مطلوب.',
        ]);
    }
}
