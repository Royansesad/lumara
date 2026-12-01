<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_preferences', function (Blueprint $table): void {
            $table->string('answer_style', 20)->default('ringkas')->after('theme');
            $table->decimal('temperature', 2, 1)->default(0.7)->after('answer_style');
            $table->boolean('show_usage')->default(true)->after('temperature');
            $table->boolean('include_references')->default(true)->after('show_usage');
            $table->boolean('format_output')->default(true)->after('include_references');
            $table->boolean('high_contrast')->default(false)->after('format_output');
            $table->boolean('quick_launcher')->default(true)->after('high_contrast');
        });
    }

    public function down(): void
    {
        Schema::table('user_preferences', function (Blueprint $table): void {
            $table->dropColumn([
                'answer_style', 'temperature', 'show_usage', 'include_references',
                'format_output', 'high_contrast', 'quick_launcher',
            ]);
        });
    }
};
