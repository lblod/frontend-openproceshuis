import { module, test } from 'qunit';
import { setupTest } from 'frontend-openproceshuis/tests/helpers';

import {
  fixedFallbackFor,
  isAttachedField,
  isFixedField,
  mainFieldKeyOf,
} from 'frontend-openproceshuis/services/field';

const FIELDS = [
  {
    key: 'title',
    context: 'processes',
    label: 'Titel',
    isFixed: true,
    order: 1,
  },
  {
    key: 'description',
    context: 'processes',
    label: 'Beschrijving',
    isFixed: true,
    tooltipFor: 'title',
    order: 2,
  },
  {
    key: 'blueprint',
    context: 'processes',
    label: 'Blauwdruk',
    iconFor: 'title',
    order: 3,
  },
  { key: 'created', context: 'processes', label: 'Aangemaakt op' },
  {
    key: 'organization',
    context: 'processes',
    label: 'Opgeladen door',
    order: 4,
  },
  { key: 'elsewhere', context: 'other-context', label: 'Elders', order: 1 },
];

module('AI generated | Unit | Service | field', function (hooks) {
  setupTest(hooks);

  hooks.beforeEach(function () {
    this.service = this.owner.lookup('service:field');
    this.service.availableFields = FIELDS;
  });

  module('isAttachedField', function () {
    test('returns true for a field with tooltipFor or iconFor', function (assert) {
      assert.true(isAttachedField({ key: 'description', tooltipFor: 'title' }));
      assert.true(isAttachedField({ key: 'blueprint', iconFor: 'title' }));
    });

    test('returns false for a plain field', function (assert) {
      assert.false(isAttachedField({ key: 'title' }));
    });
  });

  module('mainFieldKeyOf', function () {
    test('returns the key of the field an attached field belongs to', function (assert) {
      assert.strictEqual(
        mainFieldKeyOf({ key: 'description', tooltipFor: 'title' }),
        'title',
      );
      assert.strictEqual(
        mainFieldKeyOf({ key: 'blueprint', iconFor: 'title' }),
        'title',
      );
      assert.strictEqual(mainFieldKeyOf({ key: 'title' }), null);
    });
  });

  module('isFixedField', function () {
    test('treats an attached field as not fixed, even when it is flagged', function (assert) {
      assert.true(isFixedField({ key: 'title', isFixed: true }));
      assert.false(
        isFixedField({
          key: 'description',
          isFixed: true,
          tooltipFor: 'title',
        }),
      );
      assert.false(isFixedField({ key: 'created' }));
    });
  });

  module('fixedFallbackFor', function () {
    test('returns nothing when a field is already flagged as fixed', function (assert) {
      assert.strictEqual(fixedFallbackFor(FIELDS), null);
    });

    test('falls back to the first default field in catalogue order', function (assert) {
      const fields = [
        { key: 'organization', isDefault: true, defaultOrder: 4 },
        { key: 'title', isDefault: true, defaultOrder: 1 },
        { key: 'created', defaultOrder: 2 },
      ];

      assert.strictEqual(fixedFallbackFor(fields).key, 'title');
    });

    test('never falls back to an attached field', function (assert) {
      const fields = [
        {
          key: 'description',
          isDefault: true,
          defaultOrder: 1,
          tooltipFor: 'title',
        },
        { key: 'title', isDefault: true, defaultOrder: 2 },
      ];

      assert.strictEqual(fixedFallbackFor(fields).key, 'title');
    });

    test('returns nothing when none of the fields is a default', function (assert) {
      assert.strictEqual(
        fixedFallbackFor([{ key: 'title', defaultOrder: 1 }]),
        null,
      );
    });

    test('leaves the given fields untouched', function (assert) {
      const fields = [{ key: 'title', isDefault: true, defaultOrder: 1 }];

      fixedFallbackFor(fields);

      assert.notOk(fields[0].isFixed);
    });
  });

  module('availableFieldsFor', function () {
    test('returns only the fields of the given context', function (assert) {
      const keys = this.service
        .availableFieldsFor('processes')
        .map((f) => f.key);

      assert.deepEqual(keys, [
        'title',
        'description',
        'blueprint',
        'organization',
        'created',
      ]);
      assert.deepEqual(
        this.service.availableFieldsFor('other-context').map((f) => f.key),
        ['elsewhere'],
      );
      assert.deepEqual(this.service.availableFieldsFor('unknown'), []);
    });

    test('sorts by order and puts fields without an order last', function (assert) {
      const fields = this.service.availableFieldsFor('processes');

      assert.deepEqual(
        fields.map((f) => f.order),
        [1, 2, 3, 4, undefined],
      );
    });
  });

  module('fixedFieldsFor', function () {
    test('returns the fields flagged isFixed, without the attached ones', function (assert) {
      assert.deepEqual(
        this.service.fixedFieldsFor('processes').map((f) => f.key),
        ['title'],
      );
    });
  });

  module('attachedFieldsFor', function () {
    test('returns the tooltip and icon fields of the given field', function (assert) {
      assert.deepEqual(
        this.service.attachedFieldsFor('processes', 'title').map((f) => f.key),
        ['description', 'blueprint'],
      );
      assert.deepEqual(
        this.service.attachedFieldsFor('processes', 'organization'),
        [],
      );
    });
  });

  module('dynamicFieldsFor', function () {
    test('excludes both fixed and attached fields', function (assert) {
      assert.deepEqual(
        this.service.dynamicFieldsFor('processes').map((f) => f.key),
        ['organization', 'created'],
      );
    });
  });
});
