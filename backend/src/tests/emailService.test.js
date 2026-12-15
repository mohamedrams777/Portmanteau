const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

const env = require('../config/env');
const emailService = require('../services/emailService');

describe('Email Service', () => {
  const originalEmailConfig = { ...env.email };
  const originalFetch = global.fetch;
  const originalCreateTransport = nodemailer.createTransport;

  afterEach(() => {
    Object.assign(env.email, originalEmailConfig);
    global.fetch = originalFetch;
    nodemailer.createTransport = originalCreateTransport;
  });

  it('reports unconfigured when neither SMTP nor Resend is set', async () => {
    env.email.resendApiKey = '';
    env.email.smtpUrl = '';
    env.email.smtpHost = '';
    env.email.smtpUser = '';
    env.email.smtpPass = '';

    assert.equal(emailService.isEmailConfigured(), false);
    const result = await emailService.sendPasswordResetEmail({
      to: 'user@example.com',
      fullName: 'Test User',
      resetToken: 'tok123'
    });
    assert.deepEqual(result, { sent: false, configured: false });
  });

  it('sends password reset email via Resend when RESEND_API_KEY is configured', async () => {
    env.email.resendApiKey = 're_test_key';
    env.email.from = 'Portmanteau <no-reply@portmanteau.app>';

    let capturedRequest = null;
    global.fetch = async (url, options) => {
      capturedRequest = { url, options, body: JSON.parse(options.body) };
      return { ok: true, status: 200, text: async () => '{"id":"msg_1"}' };
    };

    const result = await emailService.sendPasswordResetEmail({
      to: 'creator@example.com',
      fullName: 'Maya Lin',
      resetToken: 'reset-token-abc'
    });

    assert.deepEqual(result, { sent: true, provider: 'resend' });
    assert.equal(capturedRequest.url, 'https://api.resend.com/emails');
    assert.deepEqual(capturedRequest.body.to, ['creator@example.com']);
    assert.ok(capturedRequest.body.text.includes('reset-token-abc'));
    assert.ok(capturedRequest.body.html.includes('reset-token-abc'));
  });
});
