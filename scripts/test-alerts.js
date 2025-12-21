/**
 * Test script for alert system functionality
 * Run with: node scripts/test-alerts.js
 */

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
const CRON_SECRET = process.env.CRON_SECRET || 'dev-secret-key';

async function testAlertSystem() {
  console.log('🧪 Testing TaxControl Alert System\n');
  console.log('=' .repeat(60));

  const results = {
    passed: 0,
    failed: 0,
    tests: []
  };

  // Test 1: Check if expiration endpoint is accessible
  console.log('\n📋 Test 1: Expiration Check Endpoint Access');
  try {
    const response = await fetch(`${BASE_URL}/api/cron/check-expiration`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CRON_SECRET}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ PASSED: Expiration endpoint accessible');
      console.log(`   - Expired documents: ${data.expiredDocuments || 0}`);
      console.log(`   - Alerts created: ${data.alertsCreated || 0}`);
      console.log(`   - Emails sent: ${data.emailsSent || 0}`);
      if (data.errors && data.errors.length > 0) {
        console.log(`   ⚠️  Errors: ${data.errors.join(', ')}`);
      }
      results.passed++;
      results.tests.push({ name: 'Expiration Endpoint', status: 'PASSED', details: data });
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Expiration Endpoint', status: 'FAILED', error: error.message });
  }

  // Test 2: Check alerts API endpoint
  console.log('\n📋 Test 2: Alerts API Endpoint');
  try {
    const response = await fetch(`${BASE_URL}/api/alerts`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (response.status === 401) {
      console.log('⚠️  WARNING: Endpoint requires authentication (expected)');
      console.log('✅ PASSED: Alerts endpoint is properly secured');
      results.passed++;
      results.tests.push({ name: 'Alerts API Security', status: 'PASSED', details: 'Properly secured with auth' });
    } else if (response.ok) {
      const data = await response.json();
      console.log('✅ PASSED: Alerts endpoint accessible');
      console.log(`   - Total alerts in database: ${data.length || 0}`);
      results.passed++;
      results.tests.push({ name: 'Alerts API Access', status: 'PASSED', details: { alertCount: data.length } });
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Alerts API Endpoint', status: 'FAILED', error: error.message });
  }

  // Test 3: Test manual trigger endpoint
  console.log('\n📋 Test 3: Manual Trigger Endpoint');
  try {
    const response = await fetch(`${BASE_URL}/api/cron/trigger-notifications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ secret: CRON_SECRET })
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ PASSED: Manual trigger works');
      console.log(`   - Trigger successful: ${data.success}`);
      if (data.result) {
        console.log(`   - Processed: ${JSON.stringify(data.result, null, 2)}`);
      }
      results.passed++;
      results.tests.push({ name: 'Manual Trigger', status: 'PASSED', details: data });
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Manual Trigger', status: 'FAILED', error: error.message });
  }

  // Test 4: Check environment variables
  console.log('\n📋 Test 4: Environment Configuration');
  try {
    const requiredVars = ['CRON_SECRET', 'NEXT_PUBLIC_APP_URL'];
    const optionalVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
    
    const configured = {};
    const missing = [];

    // Check required
    requiredVars.forEach(varName => {
      if (process.env[varName]) {
        configured[varName] = '✓ Set';
      } else {
        configured[varName] = '✗ Missing';
        missing.push(varName);
      }
    });

    // Check optional (SMTP)
    optionalVars.forEach(varName => {
      if (process.env[varName]) {
        configured[varName] = '✓ Set (emails will be sent)';
      } else {
        configured[varName] = '○ Not set (emails will be simulated)';
      }
    });

    console.log('   Environment variables:');
    Object.entries(configured).forEach(([key, value]) => {
      console.log(`   - ${key}: ${value}`);
    });

    if (missing.length === 0) {
      console.log('✅ PASSED: All required environment variables configured');
      results.passed++;
      results.tests.push({ name: 'Environment Config', status: 'PASSED', details: configured });
    } else {
      throw new Error(`Missing required variables: ${missing.join(', ')}`);
    }
  } catch (error) {
    console.log(`❌ FAILED: ${error.message}`);
    results.failed++;
    results.tests.push({ name: 'Environment Config', status: 'FAILED', error: error.message });
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Results Summary');
  console.log('='.repeat(60));
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Total:  ${results.passed + results.failed}`);
  console.log(`🎯 Success Rate: ${((results.passed / (results.passed + results.failed)) * 100).toFixed(1)}%`);

  if (results.failed === 0) {
    console.log('\n🎉 All tests passed! Alert system is working correctly.');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the errors above.');
  }

  console.log('\n💡 Next Steps:');
  console.log('   1. Upload a test document to trigger new document alert');
  console.log('   2. Create documents with past due dates to test expiration');
  console.log('   3. Create documents with +7, +3, +1 day due dates');
  console.log('   4. Run: npm run dev and check http://localhost:9002/dashboard/alerts');
  console.log('   5. Monitor console logs for email simulations\n');

  return results;
}

// Run tests
testAlertSystem()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  });
