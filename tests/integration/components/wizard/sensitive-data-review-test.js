import { module, test } from 'qunit';
import { setupRenderingTest } from 'frontend-openproceshuis/tests/helpers';
import { click, render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

import { SensitiveDataReview } from 'frontend-openproceshuis/utils/sensitive-data';

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1">
    <bpmn:task id="Task_1" name="Lotte Peeters belt terug" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_1">
    <bpmndi:BPMNPlane id="Plane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="Task_1_di" bpmnElement="Task_1">
        <dc:Bounds x="100" y="100" width="100" height="80" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

function results() {
  return [
    {
      id: 'Task_1',
      element_type: 'task',
      element_name: 'Lotte Peeters belt terug',
      location: 'name',
      entity: 'PERSON',
      match: 'Lotte Peeters',
      context: { before: '', after: ' belt terug' },
      occurrences: 3,
    },
    {
      id: 'Task_1',
      element_type: 'task',
      element_name: 'Lotte Peeters belt terug',
      location: 'documentation',
      entity: 'EMAIL_ADDRESS',
      match: 'lotte@example.org',
      context: { before: 'Mail naar ', after: '.' },
      occurrences: 1,
    },
  ];
}

module(
  'Integration | Component | wizard/sensitive-data-review',
  function (hooks) {
    setupRenderingTest(hooks);

    test('it lists the findings per file, all ticked', async function (assert) {
      this.reviews = [
        new SensitiveDataReview({ name: 'proces.bpmn' }, XML, results()),
      ];

      await render(
        hbs`<Wizard::SensitiveDataReview @reviews={{this.reviews}} />`,
      );

      assert.dom('[data-test-sensitive-data-file="proces.bpmn"]').exists();
      assert.dom('[data-test-sensitive-data-item]').exists({ count: 2 });
      assert.dom('[data-test-selected-count]').hasText('(2 van 2 aangevinkt)');
      assert
        .dom('[data-test-sensitive-data-item="Lotte Peeters"]')
        .includesText('Taak')
        .includesText('komt 3 keer voor');
      assert
        .dom('[data-test-sensitive-data-item="lotte@example.org"]')
        .includesText('Taak "Lotte Peeters belt terug" (documentatie)');
      assert
        .dom('[data-test-sensitive-data-item="lotte@example.org"] mark')
        .hasText('lotte@example.org');
      // the file, both groups and both items
      assert.dom('input[type="checkbox"]:checked').exists({ count: 5 });
      assert.dom('[data-test-sensitive-data-failed]').doesNotExist();
    });

    test('ticking and unticking updates the selection', async function (assert) {
      const review = new SensitiveDataReview({ name: 'proces.bpmn' }, XML, [
        ...results(),
        { ...results()[0], match: 'Ann Claes', occurrences: 1 },
      ]);
      this.reviews = [review];

      await render(
        hbs`<Wizard::SensitiveDataReview @reviews={{this.reviews}} />`,
      );
      const fileBox = '[data-test-select-all-file] input';
      const namesBox = '[data-test-select-group="PERSON"] input';

      assert.deepEqual(
        [
          ...this.element.querySelectorAll('[data-test-sensitive-data-item]'),
        ].map((el) => el.dataset.testSensitiveDataItem),
        ['Ann Claes', 'Lotte Peeters', 'lotte@example.org'],
        'alphabetically within each group',
      );

      await click(
        '[data-test-sensitive-data-item="Lotte Peeters"] input[type="checkbox"]',
      );
      assert.deepEqual(
        review.rejected.map((r) => r.match),
        ['Lotte Peeters'],
      );
      assert.dom('[data-test-selected-count]').hasText('(2 van 3 aangevinkt)');
      assert.dom(fileBox).isNotChecked();
      assert.dom(fileBox).hasProperty('indeterminate', true);
      assert.dom(namesBox).hasProperty('indeterminate', true);

      await click(namesBox);
      assert.deepEqual(
        review.selected.map((r) => r.match),
        ['lotte@example.org', 'Ann Claes', 'Lotte Peeters'],
        'ticking a partly ticked group ticks all of it',
      );
      assert.dom(namesBox).isChecked();

      await click(namesBox);
      assert.deepEqual(
        review.selected.map((r) => r.match),
        ['lotte@example.org'],
        'only the names are unticked',
      );
      assert.dom(namesBox).isNotChecked();
      assert.dom(namesBox).hasProperty('indeterminate', false);
      assert.dom(fileBox).hasProperty('indeterminate', true);

      await click(fileBox);
      assert.strictEqual(review.selected.length, 3);
      assert.dom(fileBox).isChecked();
      assert.dom(fileBox).hasProperty('indeterminate', false);

      await click(fileBox);
      assert.false(review.hasSelection);
      assert.dom('input[type="checkbox"]:checked').doesNotExist();
    });

    test('it warns about files that could not be checked', async function (assert) {
      this.failedFiles = [
        { name: 'kapot.bpmn', reason: 'geen geldig BPMN-bestand' },
      ];

      await render(
        hbs`<Wizard::SensitiveDataReview @reviews={{(array)}} @failedFiles={{this.failedFiles}} @anonymizationError="Anonimiseren mislukt" />`,
      );

      assert
        .dom('[data-test-sensitive-data-failed]')
        .includesText('kapot.bpmn (geen geldig BPMN-bestand)');
      assert
        .dom('[data-test-sensitive-data-error]')
        .hasText('Anonimiseren mislukt');
      assert.dom('[data-test-sensitive-data-item]').doesNotExist();
    });
  },
);
