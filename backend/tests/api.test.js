import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-integration-suite';
process.env.AI_API_KEY = '';

const { createApp } = await import('../src/app.js');

let mongod;
let app;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

describe('SyncTask AI Backend Integration Tests', () => {
  let tokenA = '';
  let tokenB = '';
  let createdTaskId = '';

  it('GET /api/health returns service status and AI mode', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.aiMode, 'mock');
  });

  it('POST /api/auth/register creates user and rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'alice@example.com');
    assert.equal(res.body.data.user.password, undefined);
    tokenA = res.body.data.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);
  });

  it('POST /api/auth/login authenticates valid credentials and blocks invalid password', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword',
    });
    assert.equal(bad.status, 401);

    const good = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(good.status, 200);
    assert.ok(good.body.data.token);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${good.body.data.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, 'alice@example.com');
  });

  it('Protects private task & AI routes when unauthenticated', async () => {
    const tasksRes = await request(app).get('/api/tasks');
    assert.equal(tasksRes.status, 401);

    const aiRes = await request(app).get('/api/ai/insights');
    assert.equal(aiRes.status, 401);
  });

  it('Validates task creation payload and supports full CRUD + analytics', async () => {
    const invalid = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: '', priority: 'invalid_priority' });
    assert.equal(invalid.status, 400);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const t1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Build REST API Authentication',
        description: 'Implement JWT auth and validation middleware',
        priority: 'urgent',
        status: 'in_progress',
        category: 'Engineering',
        deadline: yesterday,
        subtasks: [{ title: 'Set up JWT middleware', completed: true }],
      });

    assert.equal(t1.status, 201);
    createdTaskId = t1.body.data.task._id;

    const t2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Write Project README',
        priority: 'low',
        status: 'completed',
        category: 'Work',
        deadline: tomorrow,
      });
    assert.equal(t2.status, 201);
    assert.ok(t2.body.data.task.completedAt);

    // Search + filter + semantic priority sort
    const listRes = await request(app)
      .get('/api/tasks?sortBy=priority&order=desc')
      .set('Authorization', `Bearer ${tokenA}`);

    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.tasks.length, 2);
    assert.equal(listRes.body.data.tasks[0].priority, 'urgent');
    assert.equal(listRes.body.data.tasks[1].priority, 'low');

    const { stats } = listRes.body.data;
    assert.equal(stats.total, 2);
    assert.equal(stats.completed, 1);
    assert.equal(stats.inProgress, 1);
    assert.equal(stats.overdue, 1);
    assert.equal(stats.completionRate, 50);

    // Search query
    const searchRes = await request(app)
      .get('/api/tasks?search=README')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.tasks.length, 1);
    assert.equal(searchRes.body.data.tasks[0].title, 'Write Project README');

    // Update task
    const patchRes = await request(app)
      .patch(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'completed' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.task.status, 'completed');
    assert.ok(patchRes.body.data.task.completedAt);
  });

  it('Enforces strict user-specific data isolation across accounts', async () => {
    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    tokenB = regB.body.data.token;

    const bobList = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bobList.status, 200);
    assert.equal(bobList.body.data.tasks.length, 0);

    const getA = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(getA.status, 404);

    const patchA = await request(app)
      .patch(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Hijacked' });
    assert.equal(patchA.status, 404);

    const delA = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(delA.status, 404);
  });

  it('AI endpoints generate descriptions, break down tasks, and provide insights', async () => {
    const descRes = await request(app)
      .post('/api/ai/generate-description')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Launch production monitoring',
        category: 'Engineering',
        priority: 'high',
      });
    assert.equal(descRes.status, 200);
    assert.equal(descRes.body.data.provider, 'mock');
    assert.ok(descRes.body.data.description.length > 20);

    const breakdownRes = await request(app)
      .post('/api/ai/breakdown-task')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Deploy REST API to cloud',
        category: 'Engineering',
        priority: 'high',
        maxSteps: 4,
      });
    assert.equal(breakdownRes.status, 200);
    assert.equal(breakdownRes.body.data.steps.length, 4);
    assert.equal(breakdownRes.body.data.steps[0].completed, false);

    const insightsRes = await request(app)
      .get('/api/ai/insights')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(insightsRes.status, 200);
    assert.ok(insightsRes.body.data.headline);
    assert.ok(Array.isArray(insightsRes.body.data.recommendations));

    const badAi = await request(app)
      .post('/api/ai/breakdown-task')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'A' });
    assert.equal(badAi.status, 400);
  });

  it('DELETE /api/tasks/:id deletes owned task', async () => {
    const delRes = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);

    const afterDel = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterDel.status, 404);
  });
});
