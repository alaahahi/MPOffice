<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Document extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'doc_number',
        'data',
        'status',
    ];

    protected $casts = [
        'data' => 'array',
    ];

    protected $appends = ['type_label'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(DocumentAttachment::class);
    }

    /** Title, number, the people named in the document and the internal fields. */
    public function scopeSearch(Builder $query, ?string $term): void
    {
        if (! filled($term)) {
            return;
        }

        $like = '%' . $term . '%';

        $query->where(function (Builder $sub) use ($like) {
            $sub->where('title', 'like', $like)->orWhere('doc_number', 'like', $like);

            foreach (['to_name', 'requester_name', 'complainant_name', 'person_name', 'against', 'internal_name', 'internal_phone', 'internal_note'] as $key) {
                $sub->orWhereRaw("json_extract(data, '$.{$key}') LIKE ?", [$like]);
            }
        });
    }

    public static function nextDocNumber(): string
    {
        $year = now()->year;
        $prefix = $year . '/';

        $last = static::withTrashed()
            ->where('doc_number', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->value('doc_number');

        $seq = $last ? (int) substr($last, strpos($last, '/') + 1) + 1 : 1;

        return $prefix . str_pad($seq, 3, '0', STR_PAD_LEFT);
    }

    public static function typeLabel(string $type): string
    {
        return match($type) {
            'كتاب_رسمي'      => 'كتاب رسمي',
            'طلب_مواطن'      => 'طلب مواطن',
            'نموذج_شكوى'     => 'نموذج شكوى',
            'دعوة_اجتماع'    => 'دعوة اجتماع',
            'كتاب_توصية'     => 'كتاب توصية',
            'حضور_ومشاركة'   => 'حضور ومشاركة',
            default          => $type,
        };
    }

    public function getTypeLabelAttribute(): string
    {
        // Documents made from an admin template keep its name, so deleting the template changes nothing.
        return $this->data['template_name'] ?? self::typeLabel($this->type);
    }
}
