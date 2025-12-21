# Document Status System Documentation

## Overview
The document management system uses a 4-state status system to track the lifecycle of each document from initialization through completion or expiration.

## Status States

### 1. **Inicializado** (Initialized)
- **When Applied**: Automatically set when a document is first uploaded
- **Meaning**: Document has been registered in the system but no work has started
- **Transitions To**: 
  - **En progreso**: When the first to-do activity is created
  - **Vencido**: When due date passes (via cron job)

### 2. **En progreso** (In Progress)
- **When Applied**: 
  - When the first to-do activity is created
  - When any activity checkbox is marked as done (but not all)
- **Meaning**: Work has started on the document; at least one activity exists or is partially complete
- **Transitions To**:
  - **Completado**: When all activity checkboxes are marked as done
  - **Vencido**: When due date passes (via cron job)

### 3. **Completado** (Completed)
- **When Applied**: When ALL activity checkboxes are marked as done
- **Meaning**: All required work for this document has been finished
- **Transitions To**: 
  - **En progreso**: If an activity is unchecked (reopening work)
- **Note**: Completed documents do NOT automatically become "Vencido" even if the due date passes

### 4. **Vencido** (Expired)
- **When Applied**: 
  - Via cron job when `dueDate < current date` AND status is NOT "Completado"
  - Automatically via `/api/cron/check-expiration` endpoint
- **Meaning**: Response deadline has passed; document requires immediate attention
- **Transitions To**:
  - **Completado**: When all activity checkboxes are marked as done (even after expiration)
- **Note**: Once expired, a document can only become "Completado" if all work is finished

## Status Transition Logic

### Activity-Based Transitions

```typescript
// When adding first activity
if (document.status === 'Inicializado') {
  newStatus = 'En progreso';
}

// When checking/unchecking activity checkboxes
if (document.status !== 'Vencido') {
  if (allActivitiesCompleted && activitiesExist) {
    newStatus = 'Completado';
  } else if (anyActivityCompleted) {
    newStatus = 'En progreso';
  } else if (activitiesExist) {
    newStatus = 'En progreso'; // Has activities but none done
  } else {
    newStatus = 'Inicializado';
  }
}

// Special case: Expired documents
if (document.status === 'Vencido') {
  // Can only transition to Completado
  if (allActivitiesCompleted && activitiesExist) {
    newStatus = 'Completado';
  }
  // Otherwise stays Vencido
}
```

### Date-Based Transitions (Automated)

The cron job at `/api/cron/check-expiration` runs daily and:

1. **Updates Expired Documents**:
   ```sql
   UPDATE documents 
   SET status = 'Vencido' 
   WHERE dueDate < CURDATE() 
   AND status != 'Completado'
   AND status != 'Vencido'
   ```

2. **Creates Alerts** for:
   - Documents expiring today (0 days)
   - Documents expiring in 1 day
   - Documents expiring in 3 days
   - Documents expiring in 7 days

3. **Sends Email Notifications** to Admin and Operator roles

## Setting Up the Cron Job

### Method 1: Vercel Cron (Production)
Add to `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/check-expiration",
    "schedule": "0 0 * * *"
  }]
}
```

### Method 2: System Cron (Development/Self-Hosted)
Add to crontab:
```bash
# Run daily at midnight
0 0 * * * curl -X GET "https://your-domain.com/api/cron/check-expiration" -H "Authorization: Bearer YOUR_CRON_SECRET"
```

### Method 3: Manual Trigger (Testing)
```bash
curl -X GET "http://localhost:9002/api/cron/check-expiration" \
  -H "Authorization: Bearer your_secure_random_string_for_cron"
```

## Error Handling

### Document Details Page (`/dashboard/documents/[id]`)

All functions now include comprehensive try-catch blocks:

1. **handleActivityCheck**: 
   - Validates document exists
   - Catches update errors
   - Shows user-friendly toast notifications
   - Logs errors to console

2. **handleSaveNewActivity**:
   - Validates required fields
   - Validates document exists  
   - Awaits update completion
   - Shows detailed success/error messages
   - Logs status transitions

3. **handleSaveActivity**:
   - Validates document and editingActivity
   - Handles date conversion errors
   - Awaits update completion
   - User feedback via toasts

4. **handleSummarySave/handleDescriptionSave**:
   - Validates document exists
   - Awaits update completion
   - Error-specific toast messages

### Document Context (`/contexts/secure-document-context.tsx`)

Error handling in CRUD operations:

1. **refreshDocuments**:
   - Network error handling
   - Empty array fallback
   - Console logging

2. **addDocument**:
   - Throws descriptive errors
   - Refreshes list on success
   - Logs operations

3. **updateDocument**:
   - Throws on API errors
   - Refreshes list on success
   - Preserves error stack

4. **deleteDocument**:
   - Error propagation
   - Automatic refresh

### Cron Job (`/api/cron/check-expiration`)

Robust error handling:

1. **Authorization Check**: Returns 401 if invalid secret
2. **Per-Document Error Tracking**: Continues processing even if one document fails
3. **Error Array Collection**: `results.errors` contains all failures
4. **Email Error Handling**: Continues processing if email fails
5. **Database Disconnect**: Always disconnects Prisma in finally block
6. **Comprehensive Response**: Returns success status, counts, and error details

Example error response:
```json
{
  "success": true,
  "message": "Expiration check completed",
  "expiredDocuments": 5,
  "alertsCreated": 8,
  "emailsSent": 6,
  "errors": [
    "Email failed for document: Tax Report 2024",
    "Failed to process Document ABC: Network timeout"
  ]
}
```

## Testing the Status System

### Test Case 1: New Document → In Progress
1. Upload a new document
2. **Verify**: Status = "Inicializado"
3. Add a to-do activity
4. **Verify**: Status = "En progreso"

### Test Case 2: In Progress → Completed
1. Create document with activities
2. Check all activity checkboxes
3. **Verify**: Status = "Completado"

### Test Case 3: Completed → In Progress (Reopening)
1. Start with completed document
2. Uncheck one activity
3. **Verify**: Status = "En progreso"

### Test Case 4: Expiration
1. Create document with past due date
2. Run cron job manually
3. **Verify**: Status = "Vencido"
4. Mark all activities complete
5. **Verify**: Status = "Completado"

### Test Case 5: Error Resilience
1. Disconnect database temporarily
2. Try to update activity
3. **Verify**: Error toast shown
4. **Verify**: UI state remains consistent
5. Reconnect database
6. **Verify**: Retry succeeds

## Common Issues & Solutions

### Issue: Documents stay "Inicializado" forever
**Cause**: No activities created
**Solution**: Create at least one to-do activity to transition to "En progreso"

### Issue: Status doesn't update to "Vencido"
**Cause**: Cron job not running
**Solution**: 
1. Check cron job is configured
2. Verify CRON_SECRET matches
3. Run manual trigger to test
4. Check logs for errors

### Issue: "Completado" documents become "Vencido"
**Cause**: Bug in cron job logic (should be fixed)
**Solution**: Verify cron job has `AND status != 'Completado'` condition

### Issue: Activity updates fail silently
**Cause**: Missing error handling (now fixed)
**Solution**: Check console logs and toast notifications for error details

## Code Locations

- **Status Display**: `/src/app/dashboard/documents/[id]/page.tsx` (getStatusBadge)
- **Activity Management**: `/src/app/dashboard/documents/[id]/page.tsx` (handleActivityCheck, handleSaveNewActivity)
- **Cron Job**: `/src/app/api/cron/check-expiration/route.ts`
- **Document Context**: `/src/contexts/secure-document-context.tsx`
- **Status Constants**: `/src/lib/data.ts` (Document type)

## Best Practices

1. **Always use try-catch** when calling updateDocument
2. **Validate document exists** before state changes
3. **Use async/await** for all update operations
4. **Show user feedback** via toast notifications
5. **Log important transitions** to console
6. **Check array types** before operations (activities, contestaciones)
7. **Handle edge cases** (expired + completed, no activities, etc.)
8. **Test cron job** regularly in production
9. **Monitor error logs** for failed status updates
10. **Keep status logic centralized** in activity handlers
