<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $primaryKey = 'key';
    public $incrementing = false;
    protected $keyType = 'string';
    protected $fillable = ['key', 'value'];

    public static function get(string $key, $default = null)
    {
        return Cache::remember("setting:$key", 30, fn () => optional(static::find($key))->value) ?? $default;
    }

    public static function put(string $key, $value): void
    {
        static::updateOrCreate(['key' => $key], ['value' => is_bool($value) ? ($value ? '1' : '0') : (string) $value]);
        Cache::forget("setting:$key");
    }

    public static function maintenance(): array
    {
        return [
            'enabled' => static::get('maintenance_enabled', '0') === '1',
            'message' => static::get('maintenance_message', ''),
            'eta' => static::get('maintenance_eta', ''),
        ];
    }
}
