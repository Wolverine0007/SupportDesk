const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../app');
const User = require('../models/User');

const TEST_URI = process.env.TEST_MONGODB_URI;

if (!TEST_URI) {
  console.log(
    'Skipping API integration tests: set TEST_MONGODB_URI to an isolated test MongoDB URI to run them.'
  );
  process.exit(0);
}

// Use an ephemeral secret strictly for the isolated test run
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.NODE_ENV = 'test';

let server;
let baseUrl;
let passed = 0;

const test = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`PASS: ${name}`);
};

const api = async (path, { method = 'GET', token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
};

const run = async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;

  let userAToken;
  let userAId;
  let userBToken;
  let userBId;
  let adminToken;
  let adminId;
  let ticketId;
  let deleteTicketId;

  await test('Health endpoint returns ok and connected DB', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.database, 'connected');
  });

  await test('Unknown route returns 404 JSON', async () => {
    const res = await api('/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.data.success, false);
  });

  await test('Rejects invalid registration fields', async () => {
    const res = await api('/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.success, false);
  });

  await test('Registers User A and forces role=user even when admin is requested', async () => {
    const res = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice User',
        email: 'Alice@Example.com',
        password: 'password123',
        role: 'admin',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, 'user');
    assert.equal(res.data.user.email, 'alice@example.com');
    assert.equal(res.data.user.password, undefined);
    assert.ok(res.data.token);
    userAToken = res.data.token;
    userAId = res.data.user.id;
  });

  await test('Rejects duplicate email registration', async () => {
    const res = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Two', email: 'alice@example.com', password: 'password123' },
    });
    assert.equal(res.status, 409);
  });

  await test('Registers User B', async () => {
    const res = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Bob User', email: 'bob@example.com', password: 'password123' },
    });
    assert.equal(res.status, 201);
    userBToken = res.data.token;
    userBId = res.data.user.id;
  });

  await test('Login succeeds with valid password and rejects invalid password', async () => {
    const bad = await api('/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'wrongpassword' },
    });
    assert.equal(bad.status, 401);

    const good = await api('/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'password123' },
    });
    assert.equal(good.status, 200);
    assert.equal(good.data.user.password, undefined);
  });

  await test('Handles missing, invalid, and expired tokens on /auth/me', async () => {
    const missing = await api('/auth/me');
    assert.equal(missing.status, 401);

    const invalid = await api('/auth/me', { token: 'invalid.jwt.token' });
    assert.equal(invalid.status, 401);

    const expiredToken = jwt.sign(
      { id: userAId, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expired = await api('/auth/me', { token: expiredToken });
    assert.equal(expired.status, 401);
    assert.match(expired.data.message, /expired/i);

    const ok = await api('/auth/me', { token: userAToken });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.email, 'alice@example.com');
  });

  await test('Creates tickets for User A and validates fields', async () => {
    const bad = await api('/tickets', {
      method: 'POST',
      token: userAToken,
      body: { title: 'Hi', description: 'Short', category: 'Invalid' },
    });
    assert.equal(bad.status, 400);

    const created = await api('/tickets', {
      method: 'POST',
      token: userAToken,
      body: {
        title: 'Cannot reset password',
        description: 'The reset password link returns a blank page on Chrome.',
        category: 'Account Issue',
        priority: 'medium',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.ticket.status, 'open');
    ticketId = created.data.ticket._id;

    const second = await api('/tickets', {
      method: 'POST',
      token: userAToken,
      body: {
        title: 'Duplicate invoice charge',
        description: 'My card was charged twice for the monthly subscription.',
        category: 'Billing',
        priority: 'high',
      },
    });
    assert.equal(second.status, 201);
    deleteTicketId = second.data.ticket._id;
  });

  await test('User A lists and searches own tickets; User B sees none', async () => {
    const listA = await api('/tickets?search=password&status=open', { token: userAToken });
    assert.equal(listA.status, 200);
    assert.equal(listA.data.tickets.length, 1);
    assert.equal(listA.data.stats.total, 2);
    assert.equal(listA.data.stats.open, 2);

    const listB = await api('/tickets', { token: userBToken });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.tickets.length, 0);
  });

  await test('User A can edit and delete own open ticket', async () => {
    const edited = await api(`/tickets/${deleteTicketId}`, {
      method: 'PUT',
      token: userAToken,
      body: { title: 'Updated duplicate invoice charge' },
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.ticket.title, 'Updated duplicate invoice charge');

    const deleted = await api(`/tickets/${deleteTicketId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(deleted.status, 200);
  });

  await test('User B cannot view, edit, delete, or comment on User A ticket', async () => {
    assert.equal((await api(`/tickets/${ticketId}`, { token: userBToken })).status, 403);
    assert.equal(
      (
        await api(`/tickets/${ticketId}`, {
          method: 'PUT',
          token: userBToken,
          body: { title: 'Hijacked title' },
        })
      ).status,
      403
    );
    assert.equal(
      (await api(`/tickets/${ticketId}`, { method: 'DELETE', token: userBToken })).status,
      403
    );
    assert.equal(
      (await api(`/tickets/${ticketId}/comments`, { token: userBToken })).status,
      403
    );
    assert.equal(
      (
        await api(`/tickets/${ticketId}/comments`, {
          method: 'POST',
          token: userBToken,
          body: { message: 'Unauthorized comment' },
        })
      ).status,
      403
    );
  });

  await test('Regular user cannot access admin endpoints or status/priority patches', async () => {
    assert.equal((await api('/admin/analytics', { token: userAToken })).status, 403);
    assert.equal((await api('/admin/tickets', { token: userAToken })).status, 403);
    assert.equal(
      (
        await api(`/tickets/${ticketId}/status`, {
          method: 'PATCH',
          token: userAToken,
          body: { status: 'resolved' },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await api(`/tickets/${ticketId}/priority`, {
          method: 'PATCH',
          token: userAToken,
          body: { priority: 'high' },
        })
      ).status,
      403
    );
  });

  await test('Invalid ObjectId returns 400 and missing ticket returns 404', async () => {
    assert.equal((await api('/tickets/not-an-id', { token: userAToken })).status, 400);
    const missingId = new mongoose.Types.ObjectId().toString();
    assert.equal((await api(`/tickets/${missingId}`, { token: userAToken })).status, 404);
  });

  await test('Comments validation and creation work for owner', async () => {
    const empty = await api(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: userAToken,
      body: { message: '   ' },
    });
    assert.equal(empty.status, 400);

    const added = await api(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: userAToken,
      body: { message: 'I also tried clearing cookies and it still happens.' },
    });
    assert.equal(added.status, 201);
    assert.equal(added.data.comment.userId.role, 'user');
    assert.equal(added.data.comment.userId.password, undefined);
  });

  await test('Admin can view all tickets, analytics, update status/priority, assign, and reply', async () => {
    const adminUser = await User.create({
      name: 'Support Admin',
      email: 'admin@example.com',
      password: 'adminPassword123',
      role: 'admin',
    });
    adminId = adminUser._id.toString();

    const loginRes = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@example.com', password: 'adminPassword123' },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, 'admin');
    adminToken = loginRes.data.token;

    const allTickets = await api('/admin/tickets', { token: adminToken });
    assert.equal(allTickets.status, 200);
    assert.equal(allTickets.data.tickets.length, 1);

    const badAssign = await api(`/admin/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      token: adminToken,
      body: { assignedTo: userBId },
    });
    assert.equal(badAssign.status, 400);

    const assigned = await api(`/admin/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      token: adminToken,
      body: { assignedTo: adminId },
    });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.data.ticket.assignedTo._id, adminId);

    const statusRes = await api(`/tickets/${ticketId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'in-progress' },
    });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.ticket.status, 'in-progress');

    const prioRes = await api(`/tickets/${ticketId}/priority`, {
      method: 'PATCH',
      token: adminToken,
      body: { priority: 'high' },
    });
    assert.equal(prioRes.status, 200);
    assert.equal(prioRes.data.ticket.priority, 'high');

    const replyRes = await api(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: adminToken,
      body: { message: 'Investigating this now and will update shortly.' },
    });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.data.comment.userId.role, 'admin');

    const analytics = await api('/admin/analytics', { token: adminToken });
    assert.equal(analytics.status, 200);
    assert.equal(analytics.data.analytics.total, 1);
    assert.equal(analytics.data.analytics.inProgress, 1);
    assert.equal(analytics.data.analytics.byPriority.high, 1);
    assert.equal(analytics.data.analytics.unassigned, 0);
    assert.equal(analytics.data.analytics.totalUsers, 2);
    assert.equal(analytics.data.analytics.totalAdmins, 1);
  });

  await test('Owner cannot edit/delete once in-progress, but can still comment', async () => {
    const edit = await api(`/tickets/${ticketId}`, {
      method: 'PUT',
      token: userAToken,
      body: { title: 'Attempting edit while in progress' },
    });
    assert.equal(edit.status, 403);

    const del = await api(`/tickets/${ticketId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(del.status, 403);

    const comment = await api(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      token: userAToken,
      body: { message: 'Thank you for checking on this!' },
    });
    assert.equal(comment.status, 201);

    const listComments = await api(`/tickets/${ticketId}/comments`, { token: userAToken });
    assert.equal(listComments.status, 200);
    assert.equal(listComments.data.comments.length, 3);
  });

  console.log(`\nAll ${passed} integration tests passed.`);
};

run()
  .catch((err) => {
    console.error('\nTEST FAILED:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.connection.close();
    }
  });
