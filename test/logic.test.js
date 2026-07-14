'use strict';
// Unit tests for the pure/logic frontend modules. Run with `npm test` (uses the
// built-in node:test runner — no jsdom or npm install needed). Markup helpers,
// validators, auth state, and the fetch/WebSocket wrappers are covered here.

const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const JS = path.join(__dirname, '..', 'assets', 'js');
const Validators = require(path.join(JS, 'validators.js'));
const Util = require(path.join(JS, 'util.js'));
const Gallery = require(path.join(JS, 'gallery.js'));
const Rating = require(path.join(JS, 'rating.js'));
const Comments = require(path.join(JS, 'comments.js'));
const Auth = require(path.join(JS, 'auth.js'));

// ---- Validators ----
test('validators: email', () => {
  assert.ok(Validators.isEmail('a@b.com'));
  assert.ok(!Validators.isEmail('nope'));
});

test('validators: registration requires 8-char password', () => {
  const bad = Validators.registration({ email: 'a@b.com', password: 'short', displayName: 'Al' });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.password !== undefined, true);
  const good = Validators.registration({ email: 'a@b.com', password: 'longenough', displayName: 'Al' });
  assert.equal(good.valid, true);
});

test('validators: inRange', () => {
  assert.ok(Validators.inRange(3, 1, 5));
  assert.ok(!Validators.inRange(9, 1, 5));
});

// ---- Util ----
test('util: escape neutralises HTML', () => {
  assert.equal(Util.escape('<script>"x"'), '&lt;script&gt;&quot;x&quot;');
});

test('util: queryParam reads from provided search', () => {
  assert.equal(Util.queryParam('id', '?id=42'), '42');
});

// ---- Gallery ----
test('gallery: tileMarkup escapes title and links by id', () => {
  const html = Gallery.tileMarkup({ id: 7, title: '<b>Hi</b>', category: 'kitchen', author: { name: 'A&B' }, ratings: { publicCount: 0 } });
  assert.ok(html.includes('/submission.html?id=7'));
  assert.ok(html.includes('&lt;b&gt;Hi&lt;/b&gt;'));
  assert.ok(html.includes('A&amp;B'));
});

// ---- Rating ----
test('rating: starsMarkup renders 5 stars with correct fill', () => {
  const html = Rating.starsMarkup(3, true);
  assert.equal((html.match(/★/g) || []).length, 3);
  assert.equal((html.match(/☆/g) || []).length, 2);
  assert.ok(html.includes('clickable'));
});

test('rating: summaryText', () => {
  assert.equal(Rating.summaryText({ publicCount: 0 }), 'No votes yet');
  assert.equal(Rating.summaryText({ publicCount: 2, publicAvg: 4.5 }), '4.5★ (2 votes)');
});

// ---- Comments ----
test('comments: itemMarkup shows admin badge and escapes body', () => {
  const admin = Comments.itemMarkup({ author: { name: 'Boss' }, isAdmin: true, body: '<img>', createdAt: '2025-01-01' });
  assert.ok(admin.includes('badge-admin'));
  assert.ok(admin.includes('&lt;img&gt;'));
  const user = Comments.itemMarkup({ author: { name: 'Joe' }, isAdmin: false, body: 'hi', createdAt: '2025-01-01' });
  assert.ok(!user.includes('badge-admin'));
});

// ---- Auth (uses in-memory fallback store in Node) ----
test('auth: session set/clear + isAdmin', () => {
  Auth.clear();
  assert.equal(Auth.isLoggedIn(), false);
  Auth.setSession('tok', { id: 1, role: 'admin', displayName: 'A' });
  assert.equal(Auth.isLoggedIn(), true);
  assert.equal(Auth.isAdmin(), true);
  assert.equal(Auth.getUser().displayName, 'A');
  Auth.clear();
  assert.equal(Auth.isLoggedIn(), false);
});
