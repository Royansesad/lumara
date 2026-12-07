<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->string('moderation_status', 20)->nullable()->index();
            $table->string('moderation_reason')->nullable();
            $table->timestamp('moderation_reviewed_at')->nullable();
            $table->foreignId('moderation_reviewed_by')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('ai_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('moderation_reviewed_by');
            $table->dropColumn(['moderation_status', 'moderation_reason', 'moderation_reviewed_at']);
        });
    }
};
