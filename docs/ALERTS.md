# Alert System Documentation

## Overview
The TaxControl ECSA alert system automatically monitors documents and sends notifications for:
- **New Documents**: Alerts admins when a document is uploaded
- **Upcoming Deadlines**: Warns 7, 3, and 1 day(s) before expiration
- **Expired Documents**: Notifies all users when documents are overdue

## Components

### 1. Alert Creation (Real-time)
**File**: `src/pages/api/documents/upload.ts`

When a document is uploaded:
1. Creates an alert in the database
2. Sends email notification to all admin users
3. Alert appears immediately in the Alert Center

### 2. Expiration Monitoring (Scheduled)
**File**: `src/app/api/cron/check-expiration/route.ts`

This cron job should run daily (recommended: midnight) to:
1. Update document status to 'Vencido' if past due date
2. Create alerts for expired documents
3. Create alerts for upcoming deadlines (7/3/1 days)
4. Send email notifications to relevant users

### 3. Alert Display
**File**: `src/app/dashboard/alerts/page.tsx`

The alerts page dynamically displays:
- **New Admissions** (Admin only): Documents uploaded today
- **Upcoming Due Dates** (Admin & Operator): Documents expiring in 7/3/1 days
- **Expired Documents** (All users): Overdue documents

## Email Notifications

### Recipients by Alert Type:
| Alert Type | Recipients |
|------------|------------|
| New Document | Admins only |
| Upcoming (7/3/1 days) | Admins + Operators |
| Expired | All users |

### SMTP Configuration
Set these environment variables in `.env`:
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_SECURITY=tls
CRON_SECRET=your-secure-random-key
NEXT_PUBLIC_APP_URL=http://localhost:9002
```

**Note**: If SMTP is not configured, emails will be simulated (logged to console only).

## Setup & Deployment

### Local Development Testing

1. **Set environment variables** in `.env`:
```bash
CRON_SECRET=dev-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:9002
```

2. **Test new document alerts** by uploading a document:
   - Go to http://localhost:9002/dashboard/upload
   - Upload any document
   - Check Alert Center for new alert
   - Check console logs for email simulation

3. **Test expiration alerts** manually:
```bash
curl -X POST http://localhost:9002/api/cron/trigger-notifications \
  -H "Content-Type: application/json" \
  -d '{"secret": "dev-secret-key"}'
```

4. **View results** in:
   - Alert Center: http://localhost:9002/dashboard/alerts
   - Console logs: Terminal running `npm run dev`

### Production Deployment

#### Option 1: Google Cloud Scheduler (Recommended)

1. Deploy your app to Google Cloud Run or App Engine

2. Create a Cloud Scheduler job:
```bash
gcloud scheduler jobs create http check-expiration \
  --schedule="0 0 * * *" \
  --uri="https://your-app.com/api/cron/check-expiration" \
  --http-method=GET \
  --headers="Authorization=Bearer YOUR_CRON_SECRET"
```

3. Store secrets in Secret Manager:
```bash
gcloud secrets create CRON_SECRET --data-file=-
gcloud secrets create SMTP_PASS --data-file=-
```

#### Option 2: External Cron Service (Alternative)

Use services like:
- **Cron-job.org**: Free tier available
- **EasyCron**: Simple HTTP cron jobs
- **AWS EventBridge**: For AWS deployments

Configure to call:
```
GET https://your-app.com/api/cron/check-expiration
Header: Authorization: Bearer YOUR_CRON_SECRET
Frequency: Daily at 00:00
```

### Vercel Deployment

Vercel doesn't support cron jobs natively. Use **Vercel Cron** (Beta):

1. Create `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/check-expiration",
    "schedule": "0 0 * * *"
  }]
}
```

2. Add authorization in the route handler (already implemented)

## Testing Checklist

### ✅ Alert Creation
- [ ] Upload a new document
- [ ] Verify alert appears in Alert Center
- [ ] Check console for "Alert created" log

### ✅ Email Notifications (with SMTP configured)
- [ ] Upload a document
- [ ] Check admin email inbox
- [ ] Verify email contains document details and links

### ✅ Expiration Checking
- [ ] Create a document with past due date
- [ ] Run manual trigger: `/api/cron/trigger-notifications`
- [ ] Verify status updates to "Vencido"
- [ ] Check Alert Center for expiration alert

### ✅ Upcoming Deadlines
- [ ] Create documents with due dates: +7, +3, +1 days from today
- [ ] Run manual trigger
- [ ] Verify alerts created for each deadline
- [ ] Check emails sent to admins and operators

## Troubleshooting

### Alerts not appearing
1. Check browser console for errors
2. Verify document upload succeeded (check database)
3. Clear browser cache and reload

### Emails not sending
1. Check SMTP credentials in `.env`
2. Review console logs for error messages
3. Test SMTP connection separately
4. Verify firewall allows outbound port 587/465

### Cron job not running
1. Verify `CRON_SECRET` environment variable is set
2. Check scheduler service is configured correctly
3. Review application logs for errors
4. Test manually using trigger endpoint

### Date/Time issues
1. Ensure server timezone is set correctly
2. Database should store dates in UTC
3. Frontend displays dates in user's locale

## API Endpoints

### GET /api/cron/check-expiration
Checks for expired documents and upcoming deadlines.

**Headers**:
```
Authorization: Bearer YOUR_CRON_SECRET
```

**Response**:
```json
{
  "success": true,
  "message": "Expiration check completed",
  "expiredDocuments": 2,
  "alertsCreated": 5,
  "emailsSent": 3,
  "errors": []
}
```

### POST /api/cron/trigger-notifications
Manual trigger for testing (development only).

**Body**:
```json
{
  "secret": "dev-secret-key"
}
```

### GET /api/alerts
Gets all alerts from database.

**Headers**:
```
Authorization: Bearer YOUR_AUTH_TOKEN
```

**Response**:
```json
[
  {
    "id": "uuid",
    "type": "new_document",
    "title": "Nuevo Documento Ingresado",
    "description": "Se ha ingresado el documento...",
    "date": "2025-12-17T00:00:00.000Z",
    "documentId": "uuid"
  }
]
```

## Database Schema

### Alert Model
```prisma
model Alert {
  id          String    @id @default(uuid())
  type        String    // 'new_document', 'upcoming', 'overdue', 'system'
  title       String
  description String
  date        DateTime
  documentId  String?
  createdAt   DateTime  @default(now())
  document    Document? @relation(fields: [documentId], references: [id])
}
```

## Monitoring & Analytics

Consider adding:
- Dashboard showing alert statistics
- Email delivery rate tracking
- User engagement metrics (alert views/clicks)
- Failed email notification logs

## Future Enhancements

Potential improvements:
- [ ] User-specific notification preferences
- [ ] Digest emails (daily/weekly summary)
- [ ] SMS notifications for urgent alerts
- [ ] In-app notification center with badges
- [ ] Alert acknowledgment/dismissal
- [ ] Custom alert rules per document type
- [ ] Escalation policies for overdue documents
