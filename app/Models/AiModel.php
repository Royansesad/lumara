<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $ai_provider_id
 * @property string $provider_preset
 * @property string $slug
 * @property string $label
 * @property string|null $family
 * @property string|null $version
 * @property string $kind
 * @property int|null $context_window
 * @property string $input_cost_per_1k
 * @property string $output_cost_per_1k
 * @property string $currency
 * @property bool $is_active
 * @property bool $is_default
 * @property bool $supports_vision
 * @property string|null $description
 * @property int $sort
 */
#[Fillable([
    'ai_provider_id', 'provider_preset', 'slug', 'label', 'family', 'version', 'kind',
    'context_window', 'input_cost_per_1k', 'output_cost_per_1k', 'currency',
    'is_active', 'is_default', 'supports_vision', 'description', 'sort',
])]
class AiModel extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_default' => 'boolean',
            'supports_vision' => 'boolean',
            'input_cost_per_1k' => 'float',
            'output_cost_per_1k' => 'float',
        ];
    }

    /**
     * @return BelongsTo<AiProvider, $this>
     */
    public function provider(): BelongsTo
    {
        return $this->belongsTo(AiProvider::class, 'ai_provider_id');
    }
}
