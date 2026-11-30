<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_models', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_provider_id')->nullable()->constrained()->nullOnDelete();
            $table->string('provider_preset')->default('platform');
            $table->string('slug');
            $table->string('label');
            $table->string('family')->nullable();
            $table->string('version')->nullable();
            $table->string('kind')->default('chat');
            $table->unsignedInteger('context_window')->nullable();
            $table->decimal('input_cost_per_1k', 12, 4)->default(0);
            $table->decimal('output_cost_per_1k', 12, 4)->default(0);
            $table->string('currency', 3)->default('IDR');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_default')->default(false);
            $table->boolean('supports_vision')->default(false);
            $table->text('description')->nullable();
            $table->unsignedInteger('sort')->default(0);
            $table->timestamps();

            $table->unique(['provider_preset', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_models');
    }
};
