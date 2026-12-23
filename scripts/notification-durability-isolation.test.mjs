import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../server/notification-center.ts', import.meta.url), 'utf8');

test('notification persistence must succeed before channel delivery', () => {
  const sendStart = source.indexOf('async send(payload: NotificationPayload)');
  const persist = source.indexOf('const persisted = await this.persistNotification(payload)', sendStart);
  const delivery = source.indexOf('await this.deliverToChannel(channel, payload)', sendStart);
  assert.ok(persist > sendStart);
  assert.ok(delivery > persist);
  assert.match(source.slice(sendStart, delivery), /if \(!persisted\)/);
  assert.match(source.slice(sendStart, delivery), /Notification persistence failed/);
});

test('unconfigured external providers are never reported as delivered', () => {
  const delivery = source.slice(source.indexOf('private async deliverToChannel'), source.indexOf('private async persistNotification'));
  assert.match(delivery, /Delivery provider is not configured/);
  assert.match(delivery, /status: "queued"/);
});

test('notification list pagination and account IDs are bounded', () => {
  const list = source.slice(source.indexOf('async getUserNotifications'), source.indexOf('async markAsRead'));
  assert.match(list, /Number\.isSafeInteger\(userId\)/);
  assert.match(list, /Math\.min\(requestedLimit, 100\)/);
  assert.match(list, /Math\.min\(requestedOffset, 100000\)/);
});

test('mark-as-read rejects invalid user and notification identifiers', () => {
  const mark = source.slice(source.indexOf('async markAsRead'), source.indexOf('async getUnreadCount'));
  assert.match(mark, /Number\.isSafeInteger\(userId\)/);
  assert.match(mark, /notificationIds\.some\(id => !Number\.isSafeInteger\(id\)/);
  assert.match(mark, /notificationIds.length > 100/);
  assert.match(mark, /notificationIds !== undefined && notificationIds.length === 0/);
  assert.match(mark, /eq\(schema\.notifications\.userId, userId\)/);
  assert.match(mark, /inArray\(schema\.notifications\.id, notificationIds\)/);
  assert.doesNotMatch(mark, /for \(const id of notificationIds\)/);
});

test('grouped notifications are counted only after durable persistence', () => {
  const flush = source.slice(source.indexOf('async flushGroups'), source.indexOf('private interpolateTemplate'));
  assert.match(flush, /if \(persisted\)/);
  assert.match(flush, /flushed \+= notifications\.length/);
  assert.match(flush, /this\.groupedNotifications\.delete\(groupKey\)/);
});
