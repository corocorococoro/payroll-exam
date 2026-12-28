<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payroll_lab_passes', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('exercise', 64);
            $table->char('revision', 64);
            $table->timestamp('passed_at');
            $table->primary(['user_id', 'exercise', 'revision']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_lab_passes');
    }
};
