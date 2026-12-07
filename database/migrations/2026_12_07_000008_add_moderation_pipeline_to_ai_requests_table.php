<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->text('prompt_excerpt')->nullable();
            $table->string('guardrail_signal', 40)->nullable();
            $table->string('risk_level', 10)->nullable();
            $table->string('risk_signal', 40)->nullable();
            $table->foreignId('moderation_assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('api_token_id')->nullable()->constrained('api_tokens')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('moderation_assigned_to');
            $table->dropConstrainedForeignId('api_token_id');
            $table->dropColumn(['prompt_excerpt', 'guardrail_signal', 'risk_level', 'risk_signal']);
        });
    }
};
