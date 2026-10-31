<?php

namespace App\Services;

use App\Models\AuditLog;

// Journal des actions d'administration (qui a fait quoi, quand)
class Audit
{
    public static function log(string $action, ?string $targetType = null, $targetId = null, array $meta = []): void
    {
        AuditLog::create([
            'admin_id' => auth('sanctum')->id(),
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'meta' => $meta ?: null,
        ]);
    }
}
