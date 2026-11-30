<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('theme')->default('system');
            $table->string('language')->default('id');
            $table->string('density')->default('comfortable');
            $table->string('editor_font')->default('geist');
            $table->boolean('reduce_motion')->default(false);
            $table->string('default_mode')->default('menulis');
            $table->boolean('email_digest')->default(true);
            $table->boolean('notify_product')->default(true);
            $table->boolean('notify_usage')->default(true);
            $table->boolean('notify_security')->default(true);
            $table->json('meta')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_preferences');
    }
};
