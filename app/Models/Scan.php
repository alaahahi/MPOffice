<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A scanned paper kept in the office archive, on its own, not tied to a letter. */
class Scan extends Model
{
    protected $fillable = ['user_id', 'title', 'note', 'original_name', 'path', 'mime_type', 'size'];

    protected $hidden = ['path'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
