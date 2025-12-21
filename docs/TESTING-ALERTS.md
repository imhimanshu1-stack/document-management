# Alert System Testing Guide

## Quick Start Testing

### 1. Environment Setup (✅ DONE)
The following environment variables are configured in `.env`:
- ✅ `CRON_SECRET` - For securing cron endpoints
- ✅ `NEXT_PUBLIC_APP_URL` - For generating email links
- ✅ `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` - Email configuration
- ✅ `SMTP_SECURITY` - SSL/TLS configuration

### 2. Test New Document Alerts

**Step-by-step:**
1. Start the development server:
   ```bash
   npm run dev
   ```

2. Login to the application:
   - Go to: http://localhost:9002/login
   - Email: `galo@castrillon.net`
   - Password: `Galo@2024`

3. Upload a new document:
   - Go to: http://localhost:9002/dashboard/upload
   - Fill in the form with any test data
   - Upload a PDF or DOCX file
   - Click "Upload Document"

4. Verify the alert was created:
   - Go to: http://localhost:9002/dashboard/alerts
   - You should see a new alert under "New Admissions"
   - Alert should show: "Nuevo Documento Ingresado"

5. Check email notification (in console):
   - Look at the terminal running `npm run dev`
   - You should see logs like:
   ```
   ✅ Alert created for new document: [Document Name]
   ✅ Email notification sent to X admin(s)
   --- SMTP CONFIGURATION ---
   Email sent successfully to: [admin email]
   ```

**Expected Results:**
- ✅ Alert appears in Alert Center immediately
- ✅ Email sent to all admin users
- ✅ Alert shows clean date (e.g., "17 Dec 2025", not "2025-12-17T00:00:00.000Z")

### 3. Test Expiration Alerts

**Creating Test Documents:**

You'll need to create documents with specific due dates. Here's how:

#### A. Test Expired Document
1. Go to upload page
2. Set due date to a past date (e.g., yesterday)
3. Upload document
4. Run expiration check:
   ```bash
   curl -X POST http://localhost:9002/api/cron/trigger-notifications \
     -H "Content-Type: application/json" \
     -d '{"secret": "your_secure_random_string_for_cron"}'
   ```
5. Check results:
   - Document status should change to "Vencido"
   - Alert should appear in "Expired Documents" section
   - Email sent to all users

#### B. Test Upcoming Deadlines (7 days)
1. Calculate date 7 days from today
2. Upload document with that due date
3. Run expiration check (same curl command)
4. Check Alert Center for "Vencimiento próximo" alert
5. Email sent to admins and operators

#### C. Test Upcoming Deadlines (3 days)
- Repeat with due date 3 days from now

#### D. Test Upcoming Deadlines (1 day)
- Repeat with due date tomorrow

### 4. Manual Trigger Testing

**Command:**
```bash
curl -X POST http://localhost:9002/api/cron/trigger-notifications \
  -H "Content-Type: application/json" \
  -d '{"secret": "your_secure_random_string_for_cron"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Notification check triggered",
  "result": {
    "success": true,
    "message": "Expiration check completed",
    "expiredDocuments": 0,
    "alertsCreated": 0,
    "emailsSent": 0,
    "errors": []
  }
}
```

**Response Fields:**
- `expiredDocuments`: Number of documents updated to "Vencido" status
- `alertsCreated`: Total alerts created (expired + upcoming)
- `emailsSent`: Number of email notifications sent
- `errors`: Array of any errors encountered

### 5. Email Testing

#### With SMTP Configured (Production)
Your SMTP is configured with:
- Host: `inpro1.fcomet.com`
- Port: `465` (SSL)
- User: `himanshu@hitoritech.co.uk`

Emails will be ACTUALLY SENT to:
- New documents → Admin users only
- Upcoming deadlines → Admins + Operators
- Expired documents → All users

**Test:**
1. Upload a document
2. Check email inbox for admin user
3. Verify email contains:
   - Document name and details
   - Due date formatted in Spanish
   - "Ver Documento Relacionado" button linking to document
   - "Ver Todas las Alertas" button linking to alerts page

#### Without SMTP (Development)
If you comment out SMTP variables, emails will be SIMULATED:
- Check terminal console for email logs
- You'll see: "SMTP CONFIGURATION MISSING - Skipping actual email sending"
- Email content will be logged to console

### 6. Alert Center UI Verification

**Check these elements:**

1. **Date Format** ✅
   - Dates should show as "17 Dec 2025"
   - NO timestamps like "2025-12-17T00:00:00.000Z"

2. **Alert Categories** (Role-based):
   - **Admins see:**
     - New Admissions
     - Upcoming Due Dates
     - Expired Documents
   
   - **Operators see:**
     - Upcoming Due Dates
     - Expired Documents
   
   - **Lectors see:**
     - Expired Documents only

3. **Alert Content:**
   - Each alert has title, description, date
   - "See" button links to specific document
   - Icons match alert type (bell, warning, file, info)

### 7. Database Verification

**Check alerts in database:**
```bash
docker exec -it project-mysql-1 mysql -u taxuser -ptaxpass taxcontrol \
  -e "SELECT type, title, DATE_FORMAT(date, '%Y-%m-%d'), documentId FROM Alert ORDER BY date DESC LIMIT 10;"
```

**Expected columns:**
- `type`: 'new_document', 'upcoming', 'overdue'
- `title`: Alert title in Spanish
- `date`: Date alert was created
- `documentId`: UUID of related document

### 8. Cron Job Scheduling (Production)

**For production deployment, schedule the cron job:**

#### Option A: Google Cloud Scheduler
```bash
gcloud scheduler jobs create http check-expiration \
  --schedule="0 0 * * *" \
  --uri="https://your-app.com/api/cron/check-expiration" \
  --http-method=GET \
  --headers="Authorization=Bearer your_secure_random_string_for_cron"
```

#### Option B: Cron-job.org
1. Sign up at https://cron-job.org
2. Create new job:
   - URL: `https://your-app.com/api/cron/check-expiration`
   - Schedule: `0 0 * * *` (daily at midnight)
   - HTTP Method: GET
   - HTTP Headers: `Authorization: Bearer your_secure_random_string_for_cron`

#### Option C: Vercel Cron (if deploying to Vercel)
Add to `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/check-expiration",
    "schedule": "0 0 * * *"
  }]
}
```

### 9. Troubleshooting

#### Alerts not showing
- Clear browser cache
- Check browser console for errors
- Verify document was uploaded successfully
- Check database: `SELECT * FROM Alert;`

#### Emails not sending
- Verify SMTP credentials
- Check terminal logs for SMTP errors
- Test SMTP connection separately
- Check spam folder in email

#### Dates showing timestamps
- Verify you imported `formatDate` from `/lib/date-utils`
- Check that you're using `formatDate(date)` not just `{date}`
- Clear browser cache and reload

#### Status not updating to "Vencido"
- Verify document due date is in the past
- Run manual trigger endpoint
- Check database: `SELECT name, status, dueDate FROM Document;`
- Look for errors in cron job response

### 10. Production Checklist

Before deploying to production:

- [ ] Update `CRON_SECRET` to a strong random value
- [ ] Set `NEXT_PUBLIC_APP_URL` to production URL
- [ ] Verify SMTP credentials work from production environment
- [ ] Test alert creation with real users
- [ ] Configure cron scheduler (Cloud Scheduler, Vercel Cron, etc.)
- [ ] Set up monitoring/logging for cron job failures
- [ ] Test email delivery to all user roles
- [ ] Verify alert dates display correctly in production
- [ ] Document the cron schedule for team

## Current Status

✅ **Implemented:**
- Alert creation on document upload
- Automatic status update to "Vencido" for expired documents
- Alert generation for upcoming deadlines (7/3/1 days)
- Email notifications to role-appropriate users
- Clean date formatting (no timestamps)
- Manual trigger endpoint for testing
- Comprehensive documentation

✅ **Tested:**
- Cron endpoint authentication
- Environment configuration
- Manual trigger functionality
- Alert API security

⏳ **Ready for Testing:**
- Upload new document → verify alert + email
- Create expired document → verify status update
- Create upcoming deadline docs → verify alerts at 7/3/1 days
- Check Alert Center UI formatting
- Verify email delivery to correct users

## Support

For issues or questions:
1. Check logs in terminal console
2. Review `/docs/ALERTS.md` for detailed documentation
3. Run test script: `node scripts/test-alerts.js`
4. Check database directly for alert records
