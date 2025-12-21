# Alert System Implementation Summary

## Overview
Implemented a comprehensive alert and email notification system for TaxControl ECSA to monitor document lifecycle events including new uploads, upcoming deadlines, and expirations.

## Changes Made

### 1. New Files Created

#### `/src/app/api/cron/check-expiration/route.ts`
**Purpose**: Scheduled cron job to check for expired and upcoming documents

**Features**:
- Updates document status to "Vencido" when past due date
- Creates alerts for expired documents
- Creates alerts for upcoming deadlines (7, 3, 1 days before expiration)
- Sends email notifications to role-appropriate users
- Prevents duplicate alerts (checks for existing alerts in last 24 hours)
- Comprehensive error handling and logging

**Security**: Requires `Authorization: Bearer CRON_SECRET` header

**Response**:
```json
{
  "expiredDocuments": 0,
  "alertsCreated": 0,
  "emailsSent": 0,
  "errors": []
}
```

#### `/src/app/api/cron/trigger-notifications/route.ts`
**Purpose**: Manual trigger endpoint for testing

**Usage**:
```bash
curl -X POST http://localhost:9002/api/cron/trigger-notifications \
  -H "Content-Type: application/json" \
  -d '{"secret": "your_cron_secret"}'
```

#### `/docs/ALERTS.md`
**Purpose**: Comprehensive documentation for alert system

**Includes**:
- System architecture overview
- Email notification rules
- SMTP configuration guide
- Deployment instructions (Cloud Scheduler, Vercel Cron, external services)
- Troubleshooting guide
- API endpoint documentation

#### `/docs/TESTING-ALERTS.md`
**Purpose**: Step-by-step testing guide

**Includes**:
- Manual testing procedures
- Expected results for each test
- Database verification queries
- Production deployment checklist

#### `/scripts/test-alerts.js`
**Purpose**: Automated test script

**Tests**:
1. Expiration check endpoint access
2. Alerts API security
3. Manual trigger functionality
4. Environment configuration

**Usage**: `node scripts/test-alerts.js`

### 2. Modified Files

#### `/src/pages/api/documents/upload.ts`
**Changes**:
- Added automatic alert creation when document is uploaded
- Sends email notification to all admin users
- Non-blocking: upload succeeds even if alert/email fails

**Alert Created**:
```javascript
{
  type: 'new_document',
  title: 'Nuevo Documento Ingresado',
  description: `Se ha ingresado el documento "${newDoc.name}".`,
  date: new Date(),
  documentId: newDoc.id
}
```

**Email Notification**:
- Recipients: All users with role='Admin'
- Subject: "Nuevo Documento Ingresado: [Document Name]"
- Content: Document details, due date, link to view document

#### `/src/app/dashboard/alerts/page.tsx`
**Changes**:
- Added import for `formatDate` utility
- Updated alert date display from `{alert.date}` to `{formatDate(alert.date)}`
- Result: Dates now show as "17 Dec 2025" instead of "2025-12-17T00:00:00.000Z"

#### `/.env`
**Changes**:
- Added `NEXT_PUBLIC_APP_URL=http://localhost:9002`
- This variable is used to generate email links

## Email Notification Rules

### New Documents
- **Recipients**: Admin users only
- **Trigger**: Immediately upon upload
- **Content**: Document name, company, authority, due date, view link

### Upcoming Deadlines
- **Recipients**: Admin + Operator users
- **Trigger**: 7, 3, and 1 day(s) before due date (via cron job)
- **Content**: Days until expiration, document details, view link

### Expired Documents
- **Recipients**: All users
- **Trigger**: When document passes due date (via cron job)
- **Content**: Expiration date, document details, view link

## Alert Types in Database

| Type | Display Title | Recipients | Trigger |
|------|--------------|-----------|---------|
| `new_document` | Nuevo Documento Ingresado | Admins | On upload |
| `upcoming` | Vencimiento próximo | Admins + Operators | 7/3/1 days before |
| `overdue` | Documento vencido | All users | After due date |

## How It Works

### Flow 1: New Document Alert
```
1. User uploads document
   ↓
2. Document saved to database
   ↓
3. Alert created (type='new_document')
   ↓
4. Admin users fetched from database
   ↓
5. Email sent to all admins
   ↓
6. Alert visible in Alert Center
```

### Flow 2: Expiration Check (Scheduled)
```
1. Cron job triggered (daily at midnight)
   ↓
2. Find documents with dueDate < today
   ↓
3. Update status to "Vencido"
   ↓
4. Create alerts for expired documents
   ↓
5. Send emails to all users
   ↓
6. Find documents with upcoming deadlines (7/3/1 days)
   ↓
7. Create alerts for upcoming deadlines
   ↓
8. Send emails to admins + operators
   ↓
9. Return summary of actions taken
```

## Testing the System

### Quick Test
1. Start dev server: `npm run dev`
2. Login as admin: `galo@castrillon.net` / `Galo@2024`
3. Upload a document
4. Check Alert Center: http://localhost:9002/dashboard/alerts
5. Verify alert appears with clean date format
6. Check terminal logs for email notification

### Test Expiration
1. Upload document with past due date
2. Run: `curl -X POST http://localhost:9002/api/cron/trigger-notifications -H "Content-Type: application/json" -d '{"secret": "your_secure_random_string_for_cron"}'`
3. Verify document status changed to "Vencido"
4. Check Alert Center for expiration alert

### Automated Test
```bash
node scripts/test-alerts.js
```

## Deployment Guide

### Development
Already configured! Environment variables in `.env`:
- ✅ `CRON_SECRET`
- ✅ `NEXT_PUBLIC_APP_URL`
- ✅ SMTP configuration

### Production

#### Step 1: Update Environment Variables
```bash
CRON_SECRET=strong_random_value_here
NEXT_PUBLIC_APP_URL=https://your-production-domain.com
SMTP_HOST=your.smtp.server
SMTP_PORT=465
SMTP_USER=your-email@domain.com
SMTP_PASS=your-secure-password
SMTP_SECURITY=ssl
```

#### Step 2: Schedule Cron Job

**Option A: Google Cloud Scheduler**
```bash
gcloud scheduler jobs create http check-expiration \
  --schedule="0 0 * * *" \
  --uri="https://your-app.com/api/cron/check-expiration" \
  --http-method=GET \
  --headers="Authorization=Bearer YOUR_CRON_SECRET"
```

**Option B: Vercel Cron**
Create `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/check-expiration",
    "schedule": "0 0 * * *"
  }]
}
```

**Option C: External Service (Cron-job.org)**
1. Create account
2. Add cron job with URL and Authorization header
3. Set schedule: `0 0 * * *` (daily at midnight)

#### Step 3: Test in Production
```bash
curl -X POST https://your-app.com/api/cron/trigger-notifications \
  -H "Content-Type: application/json" \
  -d '{"secret": "YOUR_CRON_SECRET"}'
```

## Verification Checklist

After deployment, verify:

- [ ] New document upload creates alert
- [ ] Alert appears in Alert Center
- [ ] Alert date shows clean format (no timestamp)
- [ ] Email sent to admin users
- [ ] Email contains correct document details
- [ ] Email links work (document view, alerts page)
- [ ] Cron job runs successfully
- [ ] Expired documents get status updated
- [ ] Upcoming deadline alerts created at 7/3/1 days
- [ ] Emails sent to correct user roles
- [ ] No duplicate alerts for same event

## Code Locations

### Alert Creation
- Upload: `/src/pages/api/documents/upload.ts` (lines ~170-210)
- Expiration: `/src/app/api/cron/check-expiration/route.ts`

### Email Sending
- Flow: `/src/ai/flows/send-alert-notification.ts`
- Used by: Upload API and cron job

### Alert Display
- UI: `/src/app/dashboard/alerts/page.tsx`
- Date formatting: `/src/lib/date-utils.ts`

### Database
- Schema: `/prisma/schema.prisma` (Alert model)
- Migrations: Already applied

## Performance Considerations

- **Alert Deduplication**: Checks for existing alerts created in last 24 hours
- **Non-blocking**: Upload succeeds even if alert creation fails
- **Connection Pooling**: Using 20 database connections
- **Error Isolation**: Email failures don't affect document upload

## Security

- **Cron Authentication**: Bearer token required
- **API Authorization**: Alerts API requires user authentication
- **SMTP Credentials**: Stored in environment variables
- **No Sensitive Data**: Emails don't contain passwords or tokens

## Monitoring

Recommended monitoring:
- Track alert creation rate
- Monitor email delivery success rate
- Log cron job execution results
- Alert on repeated failures

## Future Enhancements

Possible improvements:
- User notification preferences (email on/off)
- Digest emails (daily/weekly summary)
- SMS notifications
- In-app notification badge
- Alert acknowledgment/dismissal
- Custom alert rules per document type
- Webhook integration for external systems

## Support

For issues:
1. Check `/docs/TESTING-ALERTS.md` for troubleshooting
2. Review terminal logs for errors
3. Run `node scripts/test-alerts.js`
4. Check database: `SELECT * FROM Alert ORDER BY date DESC LIMIT 10;`

## Summary

✅ **Completed**:
- Automatic status updates for expired documents
- Alert creation for new documents, upcoming deadlines, and expirations
- Email notifications to role-appropriate users
- Clean date formatting throughout UI
- Comprehensive testing and documentation
- Production-ready deployment guide

🎯 **Result**: Fully functional alert and notification system ready for production deployment!
