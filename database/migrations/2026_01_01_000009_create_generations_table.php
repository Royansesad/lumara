<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('generations', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('ai_provider_id')->nullable()->constrained('ai_providers')->nullOnDelete();
            $table->text('prompt');
            $table->text('negative_prompt')->nullable();
            $table->string('style')->nullable();
            $table->string('aspect_ratio')->default('16:9');
            $table->string('kind')->default('text-to-image');
            $table->unsignedInteger('count')->default(1);
            $table->string('model_slug')->nullable();
            $table->string('status')->default('queued');
            $table->json('paths')->nullable();
            $table->string('source_path')->nullable();
            $table->text('error')->nullable();
            $table->decimal('cost', 12, 4)->default(0);
            $table->boolean('is_favorite')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('generations');
    }
};
