const fs = require('node:fs');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';

const app = require('../app');
const { seedDevelopmentData } = require('../services/seedService');

let mongod;

describe('AdBridge MEAN API End-to-End Integration Tests', () => {
  before(async () => {
    const systemMongod = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
    const opts = { instance: { launchTimeout: 30000 } };
    if (fs.existsSync(systemMongod)) {
      opts.binary = { systemBinary: systemMongod };
    }
    mongod = await MongoMemoryServer.create(opts);
    await mongoose.connect(mongod.getUri());
    await seedDevelopmentData();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('supports registration, login, and role-based access control', async () => {
    const regOrg = await request(app).post('/api/auth/register').send({
      email: 'newbrand@test.com',
      password: 'Password123!',
      fullName: 'Nova Gear',
      role: 'organization',
      organizationName: 'Nova Gear Co',
      industry: 'Consumer Tech'
    });
    assert.equal(regOrg.status, 201);
    assert.ok(regOrg.body.token);
    assert.equal(regOrg.body.user.role, 'organization');

    const regCreator = await request(app).post('/api/auth/register').send({
      email: 'newcreator@test.com',
      password: 'Password123!',
      fullName: 'Jordan Vance',
      role: 'influencer',
      headline: 'Tech & Lifestyle Storyteller'
    });
    assert.equal(regCreator.status, 201);
    const creatorToken = regCreator.body.token;
    const orgToken = regOrg.body.token;

    // Creator cannot create a campaign
    const forbiddenCampaign = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        title: 'Unauthorized',
        description: 'Should fail',
        collaborationType: 'brand_collaborator',
        category: 'Tech'
      });
    assert.equal(forbiddenCampaign.status, 403);

    // Organization creates a campaign
    const createdCamp = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${orgToken}`)
      .send({
        title: 'Nova Smart Watch Launch',
        description: 'Seeking tech creators for 60-second launch reels.',
        collaborationType: 'brand_collaborator',
        targetRole: 'influencer',
        category: 'Tech & Gadgets',
        requiredPlatforms: ['youtube', 'instagram'],
        requiredSkills: ['Instagram Reels'],
        budget: { min: 1000, max: 2000, currency: 'USD', compensationType: 'fixed' },
        deliverables: ['1x Instagram Reel']
      });
    assert.equal(createdCamp.status, 201);
    const campaignId = createdCamp.body.data._id;

    // Creator discovers and applies to campaign
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        campaignId,
        coverMessage: 'I would love to produce a high-energy launch reel for Nova Smart Watch.',
        expectedCompensation: { amount: 1500, currency: 'USD' }
      });
    assert.equal(appRes.status, 201);
    const applicationId = appRes.body.data._id;

    // Organization accepts application -> creates Collaboration + Conversation
    const acceptRes = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ status: 'Accepted', note: 'Approved!' });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.data.application.status, 'Collaboration Active');
    assert.ok(acceptRes.body.data.collaboration.conversation);

    // Both parties can access the private conversation and exchange messages
    const convId = acceptRes.body.data.collaboration.conversation;
    const msgRes = await request(app)
      .post(`/api/messages/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ content: 'Hi Jordan, welcome to the launch campaign!' });
    assert.equal(msgRes.status, 201);

    // Unauthorized third user cannot read that private conversation
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@adbridge.dev',
      password: 'Password123!'
    });
    assert.equal(adminLogin.status, 200);
    const unauthMsg = await request(app)
      .get(`/api/messages/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    assert.equal(unauthMsg.status, 403);
  });

  it('supports social feed categories, likes, comments, and recommendations', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'maya@creatorstudio.dev',
      password: 'Password123!'
    });
    assert.equal(loginRes.status, 200);
    const token = loginRes.body.token;

    const feedRes = await request(app).get('/api/posts?category=campaigns');
    assert.equal(feedRes.status, 200);
    assert.ok(feedRes.body.data.length >= 1);

    const postRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Studio Microphone Test',
        content: 'Testing dynamic range in an untreated room for creator podcasts.',
        postType: 'text',
        tags: ['Audio', 'CreatorGear']
      });
    assert.equal(postRes.status, 201);
    const postId = postRes.body.data._id;

    const likeRes = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.body.data.liked, true);

    const commentRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Great acoustic insight!' });
    assert.equal(commentRes.status, 201);
    assert.equal(commentRes.body.data.commentsCount, 1);

    // Dashboard includes personalized campaign recommendations
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.role, 'influencer');
    assert.ok(Array.isArray(dashRes.body.data.recommendedCampaigns));
  });

  it('never fabricates social API metrics when API credentials are unconfigured', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'maya@creatorstudio.dev',
      password: 'Password123!'
    });
    const res = await request(app)
      .post('/api/social-accounts/connect')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .send({ platform: 'instagram', handle: 'mayalintech_real' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.dataSource, 'user_declared');
    assert.equal(res.body.data.metrics.followersOrSubscribers, null);
  });
});

