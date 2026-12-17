import { module, test } from 'qunit';
import {
  describeLocation,
  isBpmnFileWrapper,
  SensitiveDataReview,
} from 'frontend-openproceshuis/utils/sensitive-data';

const results = [
  { id: 'Task_1', entity: 'EMAIL_ADDRESS', match: 'info@example.org' },
  { id: 'Task_1', entity: 'PERSON', match: 'Lotte Peeters' },
  { id: 'Lane_1', entity: 'PERSON', match: 'Tom Claes' },
  { id: 'Task_2', entity: 'SOMETHING_NEW', match: 'x' },
];

module('Unit | Utility | sensitive-data', function () {
  test('everything is selected by default', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', results);

    assert.strictEqual(review.selected.length, 4);
    assert.true(review.hasSelection);
    assert.deepEqual(review.rejected, []);
  });

  test('toggling keeps track of what is rejected', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', results);
    review.maskedFileWrapper = {};

    review.toggle(results[2], false);
    assert.deepEqual(review.rejected, [results[2]]);
    assert.false(review.isSelected(results[2]));
    assert.strictEqual(
      review.maskedFileWrapper,
      null,
      'a change in the selection invalidates the masked file',
    );

    review.toggle(results[2], true);
    assert.deepEqual(review.rejected, []);

    review.selectAll(false);
    assert.false(review.hasSelection);
    assert.strictEqual(review.rejected.length, 4);

    review.selectAll(true);
    assert.strictEqual(review.selected.length, 4);
  });

  test('results are grouped by entity in a fixed order', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', results);

    assert.deepEqual(
      review.groups.map((group) => [group.label, group.results.length]),
      [
        ['Namen', 2],
        ['E-mailadressen', 1],
        ['SOMETHING_NEW', 1],
      ],
    );
  });

  test('marked elements are the distinct elements with a finding', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', [
      { ...results[1], element_ids: ['Task_1', 'Task_3'] },
      results[0],
      results[2],
    ]);

    assert.deepEqual(review.markedElementIds, ['Task_1', 'Task_3', 'Lane_1']);
  });

  test('describeLocation', function (assert) {
    assert.strictEqual(
      describeLocation({ element_type: 'userTask', location: 'name' }),
      'Taak',
    );
    assert.strictEqual(
      describeLocation({
        element_type: 'task',
        element_name: 'Aanvraag controleren',
        location: 'documentation',
      }),
      'Taak "Aanvraag controleren" (documentatie)',
    );
    assert.strictEqual(
      describeLocation({ element_type: 'unknownThing', location: 'text' }),
      'Element',
    );
  });

  test('isBpmnFileWrapper', function (assert) {
    assert.true(isBpmnFileWrapper({ name: 'Proces.BPMN' }));
    assert.false(isBpmnFileWrapper({ name: 'proces.vsdx' }));
    assert.notOk(isBpmnFileWrapper(undefined));
  });

  test('results are sorted alphabetically within a group', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', [
      { id: 'a', entity: 'PERSON', match: 'tom Claes' },
      { id: 'b', entity: 'PERSON', match: 'Émile Dubois' },
      { id: 'c', entity: 'PERSON', match: 'Ann Peeters' },
      { id: 'd', entity: 'PHONE_NUMBER', match: '0478 10' },
      { id: 'e', entity: 'PHONE_NUMBER', match: '0478 9' },
    ]);

    assert.deepEqual(
      review.groups.map((group) => group.results.map((r) => r.match)),
      [
        ['Ann Peeters', 'Émile Dubois', 'tom Claes'],
        ['0478 9', '0478 10'],
      ],
    );
  });

  test('selectionState and setSelected work on a part of the results', function (assert) {
    const review = new SensitiveDataReview({ name: 'a.bpmn' }, '', results);
    const names = review.groups[0].results;
    review.maskedFileWrapper = {};

    assert.strictEqual(review.selectionState(names), 'all');

    review.setSelected(names, false);
    assert.strictEqual(review.selectionState(names), 'none');
    assert.strictEqual(review.selectionState(review.results), 'some');
    assert.strictEqual(review.selected.length, 2, 'the others stay ticked');
    assert.strictEqual(review.maskedFileWrapper, null);

    review.toggle(names[0], true);
    assert.strictEqual(review.selectionState(names), 'some');

    review.setSelected(names, true);
    assert.strictEqual(review.selectionState(review.results), 'all');
    assert.strictEqual(review.selected.length, 4, 'no result is ticked twice');
  });
});
