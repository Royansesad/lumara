<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $key
 * @property string|null $value
 */
#[Fillable(['key', 'value'])]
class WorkspaceSetting extends Model
{
    public static function value(string $key, ?string $default = null): ?string
    {
        return self::query()->where('key', $key)->value('value') ?? $default;
    }

    public static function put(string $key, string $value): void
    {
        self::query()->updateOrCreate(['key' => $key], ['value' => $value]);
    }

    public static function flag(string $key, bool $default = false): bool
    {
        $value = self::value($key);

        if ($value === null) {
            return $default;
        }

        return in_array($value, ['1', 'true', 'yes', 'on'], true);
    }
}
