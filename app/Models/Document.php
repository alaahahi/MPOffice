<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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

    protected static function booted(): void
    {
        // What the printed code carries: random, so it says nothing and cannot be guessed.
        static::creating(fn (Document $document) => $document->qr_token ??= Str::random(32));
    }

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

    /**
     * Numbers run per year as 2026/001. A counter remembers the last one handed out, so a number
     * stays used even when its document was left blank to be numbered by hand, or was deleted.
     */
    public static function nextDocNumber(): string
    {
        $year = now()->year;

        return sprintf('%d/%03d', $year, static::lastSequence($year) + 1);
    }

    /** Uses up the next number and returns it. */
    public static function takeDocNumber(): string
    {
        return DB::transaction(function () {
            $year = now()->year;
            // Writing first makes two people saving at once wait for each other.
            OfficeSetting::query()->insertOrIgnore(['key' => "doc_seq_{$year}", 'value' => '0', 'created_at' => now(), 'updated_at' => now()]);
            $number = static::nextDocNumber();
            static::keepNumberUsed($number);

            return $number;
        });
    }

    /** Records a number in the counter, so it stays used after it leaves its document. */
    public static function keepNumberUsed(?string $number): void
    {
        if (preg_match('#^(\d{4})/(\d+)$#', (string) $number, $m) && (int) $m[2] > (int) OfficeSetting::get("doc_seq_{$m[1]}", '0')) {
            OfficeSetting::set("doc_seq_{$m[1]}", (string) (int) $m[2]);
        }
    }

    private static function lastSequence(int $year): int
    {
        $onDocuments = static::withTrashed()->where('doc_number', 'like', "{$year}/%")->pluck('doc_number')
            ->max(fn (string $number) => (int) substr($number, 5));

        return max((int) $onDocuments, (int) OfficeSetting::get("doc_seq_{$year}", '0'));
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
