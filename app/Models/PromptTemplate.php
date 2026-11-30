<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $title
 * @property string $body
 * @property string $category
 * @property string $mode
 * @property int $uses
 * @property bool $is_public
 */
#[Fillable(['user_id', 'title', 'body', 'category', 'mode', 'uses', 'is_public'])]
class PromptTemplate extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_public' => 'boolean',
        ];
    }
}
