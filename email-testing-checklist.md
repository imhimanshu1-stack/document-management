# Email Testing Checklist

## Test Configuration
- **Test Email**: himanshuverma131213@gmail.com
- **SMTP Server**: inpro1.fcomet.com:465 (SSL)
- **From Address**: himanshu@hitoritech.co.uk
- **Environment**: Development (localhost:9002)

## Pre-Testing Setup ✅

### 1. SMTP Configuration Verified
- [x] Host: inpro1.fcomet.com
- [x] Port: 465 (SSL)
- [x] Security: SSL (corrected from TLS)
- [x] Username: himanshu@hitoritech.co.uk
- [x] Password: Configured in .env

### 2. Test Email Setup
- [x] Test recipient: himanshuverma131213@gmail.com
- [x] Environment variable added: TEST_EMAIL
- [x] Admin dashboard updated with test email info

## Email Testing Scenarios

### Test 1: 📧 Basic SMTP Connection Test
**Purpose**: Verify SMTP server connectivity and authentication

**Steps**:
1. Navigate to http://localhost:9002/dashboard/admin
2. Click "Prueba Básica SMTP" button
3. Check for success toast notification
4. Check himanshu@hitoritech.co.uk inbox for test email

**Expected Results**:
- ✅ Success notification in admin dashboard
- ✅ Email received at himanshu@hitoritech.co.uk
- ✅ Subject: "Prueba de Conexión SMTP - TaxControl ECSA"
- ✅ Content: Basic connectivity confirmation message

**Status**: [ ] Pass / [ ] Fail
**Notes**: ________________________________

---

### Test 2: 🔑 Password Reset Email Test  
**Purpose**: Test password reset email functionality

**Steps**:
1. Click "Prueba Reset Password" button
2. Check for success toast notification
3. Check himanshuverma131213@gmail.com inbox and spam folder

**Expected Results**:
- ✅ Success notification mentioning himanshuverma131213@gmail.com
- ✅ Email received at himanshuverma131213@gmail.com
- ✅ Subject: "Restablecimiento de Contraseña - TaxControl ECSA"
- ✅ Content: Professional HTML with reset link
- ✅ Reset link format: http://localhost:9002/reset-password?token=...

**Status**: [ ] Pass / [ ] Fail
**Notes**: ________________________________

---

### Test 3: 👥 User Invitation Email Test
**Purpose**: Test user invitation email with temporary credentials

**Steps**:
1. Click "Prueba Invitación" button  
2. Check for success toast notification
3. Check himanshuverma131213@gmail.com inbox and spam folder
4. Verify temporary user cleanup after 5 seconds

**Expected Results**:
- ✅ Success notification mentioning himanshuverma131213@gmail.com
- ✅ Email received at himanshuverma131213@gmail.com
- ✅ Subject: "Bienvenido a TaxControl ECSA"
- ✅ Content: Welcome message with temporary credentials
- ✅ Login link: http://localhost:9002/login
- ✅ Temporary password included in email
- ✅ Test user automatically deleted after 5 seconds

**Status**: [ ] Pass / [ ] Fail
**Notes**: ________________________________

---

### Test 4: 🚨 Alert Notification Email Test
**Purpose**: Test alert notification system

**Steps**:
1. Click "Prueba Alerta" button
2. Check for success toast notification  
3. Check himanshuverma131213@gmail.com inbox and spam folder
4. Verify test alert cleanup after 1 second

**Expected Results**:
- ✅ Success notification mentioning himanshuverma131213@gmail.com
- ✅ Email received at himanshuverma131213@gmail.com
- ✅ Subject: "Alerta TaxControl: Alerta de Prueba SMTP - TaxControl"
- ✅ Content: Rich HTML with alert details
- ✅ Alert type badge: "Prueba SMTP"
- ✅ Action buttons: "Ver Todas las Alertas"
- ✅ Professional styling with colors and responsive design
- ✅ Test alert automatically deleted after 1 second

**Status**: [ ] Pass / [ ] Fail
**Notes**: ________________________________

---

## Email Content Verification

### Check Email Headers
For each received email, verify:
- **From**: "TaxControl ECSA" <himanshu@hitoritech.co.uk>
- **To**: himanshuverma131213@gmail.com
- **Content-Type**: text/html
- **Encoding**: UTF-8

### Check Email Content Quality
- [ ] HTML renders correctly in Gmail
- [ ] All links are clickable and functional
- [ ] Images and styling display properly
- [ ] Spanish text displays correctly (no encoding issues)
- [ ] Mobile-responsive design works on phone
- [ ] Email doesn't go to spam folder

## Advanced Testing

### Test 5: Real User Invitation (Optional)
**Purpose**: Test complete user invitation workflow

**Steps**:
1. Go to Users section in admin dashboard
2. Click "Invitar Usuario" 
3. Enter himanshuverma131213@gmail.com
4. Select "Lector" role
5. Click "Send Invite"
6. Check email and try logging in with received credentials

**Expected Results**:
- ✅ User created in database
- ✅ Invitation email sent  
- ✅ Able to login with temporary credentials
- ✅ Prompted to change password on first login

**Status**: [ ] Pass / [ ] Fail
**Notes**: ________________________________

---

### Test 6: SMTP Error Handling
**Purpose**: Test system behavior when SMTP fails

**Steps**:
1. Temporarily change SMTP password in admin settings
2. Try sending a test email
3. Check error handling and user feedback
4. Restore correct SMTP settings

**Expected Results**:
- ✅ Clear error message displayed
- ✅ No system crashes or hangs
- ✅ Logs show detailed error information
- ✅ System continues to function normally

**Status**: [ ] Pass / [ ] Fail  
**Notes**: ________________________________

---

## Troubleshooting Guide

### If Emails Are Not Received:

1. **Check Spam/Junk Folders**
   - Gmail may filter automated emails
   - Check Promotions and Updates tabs in Gmail

2. **Verify SMTP Settings**  
   - Host: inpro1.fcomet.com
   - Port: 465
   - Security: SSL (not TLS)
   - Credentials are correct

3. **Check Server Logs**
   - Look for SMTP connection errors in terminal
   - Verify authentication success messages

4. **Test with Different Email**
   - Try sending to a different email address
   - Test with multiple email providers

### Common Issues:

**Authentication Failed**: 
- Verify SMTP credentials
- Check if account requires app passwords

**Connection Timeout**:
- Verify host and port settings  
- Check firewall restrictions

**Emails in Spam**:
- Add sender to contacts
- Check email content for spam triggers

## Final Verification

### Complete Test Summary
- [ ] Basic SMTP Test: Pass/Fail
- [ ] Password Reset Test: Pass/Fail  
- [ ] User Invitation Test: Pass/Fail
- [ ] Alert Notification Test: Pass/Fail
- [ ] Email Content Quality: Pass/Fail
- [ ] Error Handling: Pass/Fail

### Overall System Status
- [ ] ✅ All email functions working correctly
- [ ] ⚠️ Some issues need attention  
- [ ] ❌ Major problems require fixing

### Next Steps
- [ ] Deploy to production with same SMTP settings
- [ ] Set up monitoring for email delivery
- [ ] Configure automated alerts for document due dates
- [ ] Train users on email notification features

---

**Test Date**: _______________
**Tester**: _______________
**Environment**: Development (localhost:9002)
**SMTP Provider**: inpro1.fcomet.com