import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { ENTITIES } from '../src/lib/content/entities';
import { saveTranslations, translate } from '../src/lib/translate';
import { db, makeStaff, TAG } from './helpers';

const made: string[] = [];

after(async () => {
  await db.translation.deleteMany({ where: { entityId: { in: made } } });
  await db.faq.deleteMany({ where: { id: { in: made } } });
  await db.auditLog.deleteMany({ where: { entityId: { in: made } } });
  await db.user.deleteMany({ where: { email: { contains: TAG } } });
  await db.$disconnect();
});

describe('translations', () => {
  it('shows only checked text, in the language asked for, and only listed fields', async () => {
    const writer = await makeStaff('CONTENT_MANAGER', 'translator');
    const clerk = await makeStaff('BOOKING_STAFF', 'not-translator');
    const faq = await db.faq.create({ data: { question: 'Visa?', answer: 'Yes.' } });
    made.push(faq.id);
    const rows = [{ id: faq.id, question: 'Visa?', answer: 'Yes.', isPublished: false }];
    const save = (values: Record<string, string>, reviewed: boolean, actor = writer) => saveTranslations(actor, ENTITIES.faqs, faq.id, 'fr', values, reviewed);

    assert.equal((await save({ question: 'Visa ?' }, true, clerk)).ok, false);
    assert.equal((await save({ question: 'Visa ?', isPublished: 'true' }, false)).ok, true);
    assert.equal((await translate('fr', 'faq', rows))[0].question, 'Visa?', 'a draft is not shown');
    await save({ question: 'Visa ?', answer: '', isPublished: 'true' }, true);
    const [french] = await translate('fr', 'faq', rows);
    assert.equal(french.question, 'Visa ?');
    assert.equal(french.answer, 'Yes.', 'no translation falls back to English');
    assert.equal(french.isPublished, false);
    assert.equal((await translate('de', 'faq', rows))[0].question, 'Visa?');
    assert.equal((await translate('en', 'faq', rows))[0].question, 'Visa?');
    assert.equal(await db.translation.count({ where: { entityId: faq.id } }), 1);
  });
});
