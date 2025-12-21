# SMTP Email System Documentation

## Overview
The TaxControl ECSA application includes a comprehensive email system that supports various types of automated email notifications using SMTP with SSL/TLS security protocols.

## Email Functions & Triggers

### 1. 📧 **SMTP Test Email**
- **Function**: `sendTestEmail()`
- **File**: `/src/ai/flows/send-test-email.ts`
- **API Endpoint**: Called directly from admin dashboard
- **Trigger**: Manual - Admin clicks "Prueba Básica SMTP" button
- **Recipient**: SMTP configured user (himanshu@hitoritech.co.uk)
- **Purpose**: Verify SMTP configuration and connectivity
- **Content**: Basic connectivity confirmation message

### 2. 🔑 **Password Reset Emails**
- **Function**: `sendPasswordResetEmail()`
- **File**: `/src/ai/flows/send-password-reset-email.ts`
- **API Endpoint**: `/api/auth/request-password-reset`
- **Triggers**:
  - Admin clicks "Reset Password" for any user in user management
  - Admin clicks "Prueba Reset Password" for testing
  - Future: User requests password reset from login page
- **Recipients**: Target user email address
- **Content**: Password reset link with secure token
- **Security**: Includes reset token and app URL

### 3. 👥 **User Invitation Emails**
- **Function**: `sendInvitationEmail()`
- **File**: `/src/ai/flows/send-invitation-email.ts`
- **API Endpoint**: `/api/users/invite`
- **Trigger**: Admin clicks "Invite User" and provides email/role
- **Recipients**: Newly invited user's email address
- **Content**: Welcome message with temporary credentials
- **Features**: 
  - Auto-generated secure temporary password
  - Login instructions
  - App access link

### 4. 🚨 **Alert Notification Emails**
- **Function**: `sendAlertNotification()`
- **File**: `/src/ai/flows/send-alert-notification.ts`  
- **API Endpoint**: `/api/alerts/send-notification`
- **Triggers**:
  - Admin clicks "Prueba Alerta" for testing
  - Future: Automatic alerts for document due dates
  - Future: Manual alert broadcasts from alerts dashboard
- **Recipients**: 
  - Admin and Operator role users (default)
  - Custom email list (when specified)
- **Content**: Rich HTML alert notification with:
  - Alert title and description
  - Alert type and priority
  - Due dates (if applicable)
  - Document links (if associated)
  - Action buttons to view alerts

## SMTP Configuration

### Current Settings
```
Host: inpro1.fcomet.com
Port: 465 (SSL)
Security: SSL
Username: himanshu@hitoritech.co.uk
Password: [App Password]
```

### Supported Protocols
- **SSL (Port 465)**: Direct encrypted connection
- **TLS/STARTTLS (Port 587)**: Encrypted connection with upgrade
- **None (Port 25)**: Unencrypted (not recommended)

### Configuration Options
1. **Environment Variables** (`.env` file):
   ```
   SMTP_HOST=your-smtp-server.com
   SMTP_PORT=465
   SMTP_USER=your-email@domain.com
   SMTP_PASS=your-app-password
   SMTP_SECURITY=ssl
   ```

2. **Admin Dashboard**: Real-time configuration in `/dashboard/admin`
3. **API Parameters**: Per-request SMTP configuration override

## Testing Configuration

### Test Email Address
- **Primary Test Recipient**: himanshuverma131213@gmail.com
- **SMTP Sender**: himanshu@hitoritech.co.uk
- **Test Environment**: Development (localhost:9002)

### Test Scenarios

#### 1. Basic SMTP Test
```bash
# Trigger: Admin Dashboard → "Prueba Básica SMTP"
# Expected: Email sent to himanshu@hitoritech.co.uk
# Content: Basic connectivity confirmation
```

#### 2. Password Reset Test  
```bash
# Trigger: Admin Dashboard → "Prueba Reset Password"
# Expected: Email sent to current user's email
# Content: Password reset link with token
```

#### 3. Alert Notification Test
```bash
# Trigger: Admin Dashboard → "Prueba Alerta"
# Expected: Email sent to current user's email  
# Content: Rich HTML alert notification
```

#### 4. User Invitation Test
```bash
# Trigger: Admin Dashboard → "Invite User" → Enter himanshuverma131213@gmail.com
# Expected: Email sent to himanshuverma131213@gmail.com
# Content: Welcome email with temporary credentials
```

## Email Templates

### 1. Test Email Template
- **Subject**: "Prueba de Conexión SMTP - TaxControl ECSA"
- **Style**: Simple HTML confirmation
- **Language**: Spanish

### 2. Password Reset Template  
- **Subject**: "Restablecimiento de Contraseña - TaxControl ECSA"
- **Style**: Professional HTML with branded styling
- **Features**: Action button, backup URL, security notice
- **Language**: Spanish

### 3. User Invitation Template
- **Subject**: "Bienvenido a TaxControl ECSA"  
- **Style**: Welcome HTML with credentials box
- **Features**: Login credentials, access button, security notice
- **Language**: Spanish

### 4. Alert Notification Template
- **Subject**: "Alerta TaxControl: [Alert Title]"
- **Style**: Rich HTML with color-coded sections
- **Features**: 
  - Alert type badges
  - Due date highlights  
  - Document links
  - Action buttons
  - Responsive design
- **Language**: Spanish

## API Endpoints

### Email Testing Endpoints
```typescript
POST /api/auth/request-password-reset
Body: { email, smtpConfig }
Auth: Admin required

POST /api/alerts/send-notification  
Body: { alertId, emails?, smtpConfig }
Auth: Admin/Operator required

POST /api/users/invite
Body: { email, role, name?, smtpConfig }
Auth: Admin required
```

### Authentication Requirements
- **Admin Only**: Password resets, user invitations, SMTP testing
- **Admin + Operator**: Alert notifications
- **JWT Required**: All email endpoints require valid authentication

## Security Features

### Email Security
- **SSL/TLS Encryption**: All SMTP connections encrypted
- **App Password Support**: Compatible with Gmail/Outlook app passwords
- **Token-based Reset**: Secure password reset tokens
- **Input Validation**: Zod schemas prevent email injection
- **Role-based Access**: Proper permission controls

### Error Handling
- **Graceful Degradation**: Continues operation if SMTP fails
- **Detailed Logging**: Comprehensive error messages
- **Fallback Simulation**: Logs email content when SMTP unavailable
- **User Feedback**: Clear success/error notifications

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Use app passwords for Gmail/Outlook
   - Verify username/password combination
   - Check 2FA settings on email account

2. **Connection Timeout**
   - Verify SMTP host and port
   - Check firewall/network restrictions
   - Ensure correct security protocol (SSL/TLS)

3. **Emails Not Received**
   - Check spam/junk folders
   - Verify recipient email addresses
   - Review SMTP server logs
   - Test with different email providers

### Debug Steps
1. **Test Basic SMTP**: Start with connectivity test
2. **Check Logs**: Review browser console and server logs  
3. **Verify Config**: Ensure SMTP settings are correct
4. **Test Recipients**: Try different email addresses
5. **Protocol Check**: Verify SSL/TLS configuration

## Future Enhancements

### Planned Features
- **Automated Alerts**: Document due date notifications
- **Email Templates**: Customizable email templates
- **Bulk Operations**: Mass email notifications
- **Email History**: Log of sent emails
- **Template Editor**: Visual email template designer
- **Scheduling**: Delayed email sending
- **Analytics**: Email delivery statistics

### Integration Opportunities  
- **Document Workflows**: Email notifications for document status changes
- **User Management**: Account activation emails
- **Reporting**: Automated report delivery
- **Backup Notifications**: System backup confirmations