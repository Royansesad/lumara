<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('user')->index();
            $table->string('headline')->nullable();
            $table->string('bio', 500)->nullable();
            $table->string('avatar_path')->nullable();
            $table->string('timezone')->default('Asia/Jakarta');
            $table->timestamp('last_seen_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'headline', 'bio', 'avatar_path', 'timezone', 'last_seen_at']);
        });
    }
};
