<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OfficeSetting extends Model
{
    protected $fillable = ['key', 'value'];

    public static function get(string $key, string $default = ''): string
    {
        return static::where('key', $key)->value('value') ?? $default;
    }

    public static function set(string $key, ?string $value): void
    {
        static::updateOrCreate(['key' => $key], ['value' => $value]);
    }

    public static function all_settings(): array
    {
        return static::pluck('value', 'key')->toArray();
    }

    public static function getCopyPresets(): array
    {
        $v = static::get('copy_presets', '[]');
        return json_decode($v, true) ?: [];
    }

    public static function mergeCopyPresets(array $lines): void
    {
        $existing = static::getCopyPresets();
        $merged = array_values(array_unique(array_merge($existing, array_filter($lines))));
        static::set('copy_presets', json_encode($merged, JSON_UNESCAPED_UNICODE));
    }

    public static function deleteCopyPreset(string $line): void
    {
        $presets = array_values(array_filter(static::getCopyPresets(), fn($p) => $p !== $line));
        static::set('copy_presets', json_encode($presets, JSON_UNESCAPED_UNICODE));
    }
}
