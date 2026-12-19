<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentLog extends Model
{
    public $timestamps = false;

    protected $fillable = ['document_id', 'user_id', 'action', 'meta'];

    protected $casts = [
        'meta' => 'array',
        'created_at' => 'datetime',
    ];

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class)->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getActionLabelAttribute(): string
    {
        return match ($this->action) {
            'created'   => 'إنشاء',
            'updated'   => 'تعديل',
            'deleted'   => 'حذف',
            'restored'  => 'استعادة',
            'submitted' => 'إرسال',
            'printed'   => 'طباعة',
            default     => $this->action,
        };
    }

    public function getActionColorAttribute(): string
    {
        return match ($this->action) {
            'created'   => 'green',
            'updated'   => 'blue',
            'deleted'   => 'red',
            'restored'  => 'purple',
            'submitted' => 'teal',
            'printed'   => 'gray',
            default     => 'gray',
        };
    }
}
