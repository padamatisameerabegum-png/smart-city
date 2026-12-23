import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://localhost:5000/api';

async function req(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log('--- Running AI Smart City Auth & RBAC Verification Suite ---');

  // 1. Health check
  const health = await req('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.success, true);
  console.log('PASS: Health check OK (db=' + health.data.database + ')');

  // 2. Public registration MUST reject government role spoofing
  const spoofReg = await req('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Hacker',
      email: 'hacker@test.com',
      mobile: '9999999999',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      city: 'City',
      address: 'Addr',
      role: 'GOV_ADMIN',
    },
  });
  assert.equal(spoofReg.status, 403);
  console.log('PASS: Public registration blocks GOV_ADMIN role spoofing (403)');

  // 3. Citizen registration succeeds and forces CITIZEN role
  const randEmail = `citizen_${Date.now()}@test.com`;
  const reg = await req('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Test Citizen',
      email: randEmail,
      mobile: '9876501234',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      city: 'Bengaluru',
      address: '10 Test Road',
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.role, 'CITIZEN');
  const citizenToken = reg.data.token;
  console.log('PASS: Citizen self-registration succeeded (201, role=CITIZEN)');

  // 4. Role mismatch rejected on login
  const mismatch = await req('/auth/login', {
    method: 'POST',
    body: { email: randEmail, password: 'Password@123', role: 'GOV_ADMIN' },
  });
  assert.equal(mismatch.status, 403);
  console.log('PASS: Login rejects frontend role mismatch (403)');

  // 5. Pending government account CANNOT log in
  const pendingLogin = await req('/auth/login', {
    method: 'POST',
    body: { email: 'nikhil.joshi@municipal.gov', password: 'Password@123', role: 'MUNICIPAL_OFFICER' },
  });
  assert.equal(pendingLogin.status, 403);
  console.log('PASS: Pending government account blocked from login (403)');

  // 6. Citizen CANNOT access admin or commissioner APIs
  const citAdmin = await req('/admin/users', { token: citizenToken });
  assert.equal(citAdmin.status, 403);
  const citComm = await req('/commissioner/overview', { token: citizenToken });
  assert.equal(citComm.status, 403);
  console.log('PASS: Citizen blocked from /admin/users and /commissioner/overview (403)');

  // 7. All 9 seeded authorized roles can log in securely
  const rolesToCheck = [
    ['citizen@smartcity.gov', 'CITIZEN'],
    ['admin@smartcity.gov', 'GOV_ADMIN'],
    ['commissioner@smartcity.gov', 'MUNICIPAL_COMMISSIONER'],
    ['officer@smartcity.gov', 'MUNICIPAL_OFFICER'],
    ['traffic@smartcity.gov', 'TRAFFIC_DEPT'],
    ['sanitation@smartcity.gov', 'SANITATION_DEPT'],
    ['water@smartcity.gov', 'WATER_DEPT'],
    ['electricity@smartcity.gov', 'ELECTRICITY_DEPT'],
    ['pwd@smartcity.gov', 'PWD_DEPT'],
  ];

  const tokens = {};
  for (const [email, role] of rolesToCheck) {
    const login = await req('/auth/login', {
      method: 'POST',
      body: { email, password: 'Password@123', role },
    });
    assert.equal(login.status, 200, `Login failed for ${role}`);
    assert.equal(login.data.user.role, role);
    tokens[role] = login.data.token;
  }
  console.log('PASS: All 9 authorized roles logged in cleanly');

  // 8. Department scoping enforced strictly on backend
  const trafficList = await req('/complaints', { token: tokens.TRAFFIC_DEPT });
  assert.equal(trafficList.status, 200);
  assert.ok(trafficList.data.complaints.length > 0);
  assert.ok(trafficList.data.complaints.every((c) => c.department === 'TRAFFIC'));
  console.log('PASS: Traffic Department sees only TRAFFIC complaints');

  // 9. Admin analytics & Commissioner overview accessible to authorized roles
  const adminAna = await req('/admin/analytics', { token: tokens.GOV_ADMIN });
  assert.equal(adminAna.status, 200);
  const commOv = await req('/commissioner/overview', { token: tokens.MUNICIPAL_COMMISSIONER });
  assert.equal(commOv.status, 200);
  console.log('PASS: Admin analytics & Commissioner overview working');

  // 10. Complaint creation triggers AI agent triage
  const newCmp = await req('/complaints', {
    method: 'POST',
    token: citizenToken,
    body: {
      title: 'Burst water pipeline emergency near school',
      description: 'Urgent water leakage flooding road outside primary school gate.',
      category: 'OTHER',
      location: 'Main Road, Sector 4',
      ward: 'Ward 12',
    },
  });
  assert.equal(newCmp.status, 201);
  assert.equal(newCmp.data.complaint.department, 'WATER');
  assert.equal(newCmp.data.complaint.priority, 'CRITICAL');
  console.log('PASS: Citizen complaint created & AI classified as WATER / CRITICAL');

  // 11. AI Chat endpoint responds
  const chat = await req('/ai/chat', {
    method: 'POST',
    token: tokens.GOV_ADMIN,
    body: { message: 'Show live status brief' },
  });
  assert.equal(chat.status, 200);
  assert.ok(chat.data.reply.length > 20);
  console.log('PASS: AI Problem Solving Agent chat responds accurately');

  // 12. Forgot password & reset password flow works
  const forgot = await req('/auth/forgot-password', {
    method: 'POST',
    body: { email: randEmail },
  });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.data.devResetToken);
  const reset = await req('/auth/reset-password', {
    method: 'POST',
    body: {
      email: randEmail,
      token: forgot.data.devResetToken,
      newPassword: 'NewPassword@456',
      confirmPassword: 'NewPassword@456',
    },
  });
  assert.equal(reset.status, 200);
  const relogin = await req('/auth/login', {
    method: 'POST',
    body: { email: randEmail, password: 'NewPassword@456', role: 'CITIZEN' },
  });
  assert.equal(relogin.status, 200);
  console.log('PASS: Forgot & reset password flow verified end-to-end');

  // Clean up test user via admin
  await req(`/admin/users/${reg.data.user.id}`, {
    method: 'DELETE',
    token: tokens.GOV_ADMIN,
  });
  await req(`/complaints/${newCmp.data.complaint.id}`, {
    method: 'DELETE',
    token: tokens.GOV_ADMIN,
  });

  console.log('\nALL 12 SECURITY, RBAC, AI & API CHECKS PASSED!\n');
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
