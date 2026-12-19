<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', [
                'كتاب_رسمي',
                'طلب_مواطن',
                'نموذج_شكوى',
                'دعوة_اجتماع',
                'كتاب_توصية',
                'حضور_ومشاركة',
            ]);
            $table->string('title');
            $table->string('doc_number')->nullable();
            $table->json('data');
            $table->enum('status', ['draft', 'submitted'])->default('draft');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
};
