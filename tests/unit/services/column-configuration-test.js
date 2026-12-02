import { module, test } from 'qunit';
import { setupTest } from 'frontend-openproceshuis/tests/helpers';

const CONTEXT = 'test-context';

class FakeTableColumn {
  order = null;
  isVisible = null;
  isFixed = null;
  saveCount = 0;

  #persisted = { order: null, isVisible: null, isFixed: null };

  get hasDirtyAttributes() {
    return (
      this.order !== this.#persisted.order ||
      this.isVisible !== this.#persisted.isVisible ||
      this.isFixed !== this.#persisted.isFixed
    );
  }

  resetToDefaults() {
    this.order = null;
    this.isVisible = null;
    this.isFixed = null;
  }

  async save() {
    this.saveCount += 1;
    this.#persisted = {
      order: this.order,
      isVisible: this.isVisible,
      isFixed: this.isFixed,
    };
  }
}

function buildFields(overrides = {}) {
  return [
    { key: 'title', label: 'Titel', isFixed: true, isDefault: true },
    {
      key: 'description',
      label: 'Beschrijving',
      isDefault: true,
      tooltipFor: 'title',
    },
    { key: 'blueprint', label: 'Blauwdruk', iconFor: 'title' },
    { key: 'organization', label: 'Opgeladen door', isDefault: true },
    { key: 'created', label: 'Aangemaakt op' },
  ].map((field, index) => {
    const tableColumn = new FakeTableColumn();
    tableColumn.isVisible = overrides[field.key]?.isVisible ?? null;
    tableColumn.isFixed = field.isFixed ?? null;

    return {
      ...field,
      defaultOrder: index + 1,
      tableColumn,
      get isVisible() {
        return tableColumn.isVisible;
      },
      get isFixed() {
        return tableColumn.isFixed;
      },
    };
  });
}

function buildAttachedFields() {
  return buildFields().map((field) => {
    if (field.key !== 'created') {
      return field;
    }

    return {
      ...field,
      key: 'organizationIcon',
      label: 'Icoon opgeladen door',
      isDefault: true,
      iconFor: 'organization',
    };
  });
}

function keysOf(columns) {
  return columns.map((column) => column.key);
}

function draftSelection(service) {
  return keysOf(
    service.sortedConfiguration.filter((column) => column.isSelected),
  );
}

function savedSelection(service) {
  return keysOf(service.selectedColumns);
}

module(
  'AI generated | Unit | Service | column-configuration',
  function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
      this.fields = buildFields();
      this.service = this.owner.lookup('service:column-configuration');
    });

    module('initialize', function () {
      test('builds the default configuration for the given fields and context', async function (assert) {
        this.service.initialize(this.fields, CONTEXT);

        assert.strictEqual(this.service.context, CONTEXT);
        assert.deepEqual(this.service.configuration, [
          { key: 'title', isFixed: true, isSelected: true, position: 0 },
          { key: 'description', isFixed: false, isSelected: true, position: 1 },
          { key: 'blueprint', isFixed: false, isSelected: false, position: 2 },
          {
            key: 'organization',
            isFixed: false,
            isSelected: true,
            position: 3,
          },
          { key: 'created', isFixed: false, isSelected: false, position: 4 },
        ]);
      });

      test('starts with the draft and the saved configuration in sync', async function (assert) {
        this.service.initialize(this.fields, CONTEXT);

        assert.deepEqual(
          this.service.savedConfiguration,
          this.service.configuration,
        );
      });

      test('keeps the saved configuration when re-initialized with the same context', async function (assert) {
        this.service.initialize(this.fields, CONTEXT);
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();
        this.service.initialize(this.fields, CONTEXT);

        assert.false(savedSelection(this.service).includes('organization'));
      });

      test('discards an unsaved draft when re-initialized with the same context', async function (assert) {
        this.service.initialize(this.fields, CONTEXT);
        this.service.deselectColumn('organization');
        this.service.initialize(this.fields, CONTEXT);

        assert.true(savedSelection(this.service).includes('organization'));
      });

      test('rebuilds the configuration when initialized with a different context', async function (assert) {
        this.service.initialize(this.fields, CONTEXT);
        this.service.deselectColumn('organization');
        this.service.initialize(buildFields(), 'another-context');

        assert.strictEqual(this.service.context, 'another-context');
        assert.true(
          savedSelection(this.service).includes('organization'),
          'the unsaved draft from the previous context is gone',
        );
      });
    });

    module('derived state', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      test('sortedConfiguration returns the draft columns ordered by position', async function (assert) {
        this.service.reorderColumns(['organization', 'title']);

        assert.deepEqual(keysOf(this.service.sortedConfiguration), [
          'organization',
          'description',
          'blueprint',
          'title',
          'created',
        ]);
      });

      test('selectedColumns returns only the saved selected columns, in position order', async function (assert) {
        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
          'organization',
        ]);
      });

      test('selectedColumns only follows the draft once it is saved', async function (assert) {
        this.service.setSelectedColumns(['created']);

        assert.deepEqual(draftSelection(this.service), ['title', 'created']);
        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
          'organization',
        ]);

        await this.service.saveConfiguration();

        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'created',
        ]);
      });

      test('selectedColumns only follows a reorder once it is saved', async function (assert) {
        this.service.reorderColumns(['organization', 'title']);

        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
          'organization',
        ]);

        await this.service.saveConfiguration();

        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'organization',
          'description',
          'title',
        ]);
      });

      test('selectedColumns reports the saved selection, not the draft', async function (assert) {
        this.service.deselectColumn('organization');

        assert.true(savedSelection(this.service).includes('organization'));

        await this.service.saveConfiguration();

        assert.false(savedSelection(this.service).includes('organization'));
      });

      test('areAllColumnsSelected is true only when every draft column is selected', async function (assert) {
        assert.false(this.service.areAllColumnsSelected);

        this.service.selectAllColumns();

        assert.true(this.service.areAllColumnsSelected);
      });
    });

    module('columns', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      test('maps the saved keys back onto the field definitions, excluding attached fields', async function (assert) {
        const columns = this.service.columns;

        assert.deepEqual(keysOf(columns), ['title', 'organization']);
        assert.strictEqual(columns[0].label, 'Titel');
        assert.strictEqual(columns[1].label, 'Opgeladen door');
      });

      test('exposes saved attached fields on their host column, and omits unselected ones', async function (assert) {
        assert.deepEqual(this.service.columns[0].attachedFields, {
          description: true,
        });

        this.service.setSelectedColumns([
          'description',
          'organization',
          'blueprint',
        ]);
        await this.service.saveConfiguration();

        assert.deepEqual(this.service.columns[0].attachedFields, {
          description: true,
          blueprint: true,
        });
      });

      test('ignores an unsaved draft', async function (assert) {
        this.service.setSelectedColumns(['created']);

        assert.deepEqual(keysOf(this.service.columns), [
          'title',
          'organization',
        ]);
      });
    });

    module('selection mutations', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      test('selectAllColumns selects every column in the draft', async function (assert) {
        this.service.selectAllColumns();

        assert.deepEqual(draftSelection(this.service), keysOf(this.fields));
      });

      test('deselectAllColumns keeps the fixed columns selected in the draft', async function (assert) {
        this.service.deselectAllColumns();

        assert.deepEqual(draftSelection(this.service), ['title']);
      });

      test('toggleAllColumns flips between selecting and deselecting everything', async function (assert) {
        this.service.toggleAllColumns();

        assert.deepEqual(draftSelection(this.service), keysOf(this.fields));

        this.service.toggleAllColumns();

        assert.deepEqual(draftSelection(this.service), ['title']);
      });

      test('setSelectedColumns selects exactly the given keys plus the fixed ones', async function (assert) {
        this.service.setSelectedColumns(['created']);

        assert.deepEqual(draftSelection(this.service), ['title', 'created']);
      });

      test('deselectColumn deselects the given key', async function (assert) {
        this.service.deselectColumn('organization');

        assert.false(draftSelection(this.service).includes('organization'));
      });

      test('deselectColumn unpins the column it removes', async function (assert) {
        this.service.deselectColumn('title');

        assert.false(draftSelection(this.service).includes('title'));
        assert.false(this.service.isColumnFixed('title'));
      });
    });

    module('pinColumn', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      test('makes the given column the only fixed one and puts it first', async function (assert) {
        this.service.pinColumn('organization');

        assert.true(this.service.isColumnFixed('organization'));
        assert.false(this.service.isColumnFixed('title'));
        assert.deepEqual(keysOf(this.service.sortedConfiguration), [
          'organization',
          'title',
          'description',
          'blueprint',
          'created',
        ]);
      });

      test('leaves the previously fixed column selected', async function (assert) {
        this.service.pinColumn('organization');

        assert.true(draftSelection(this.service).includes('title'));
      });

      test('counts as a change even when the selection is untouched', async function (assert) {
        assert.false(this.service.isConfigurationChanged);

        this.service.pinColumn('organization');

        assert.true(this.service.isConfigurationChanged);
      });

      test('unpinColumn moves the column back to the dynamic ones, still selected', async function (assert) {
        this.service.unpinColumn('title');

        assert.false(this.service.isColumnFixed('title'));
        assert.true(draftSelection(this.service).includes('title'));
      });

      test('restoring the defaults unpins the column again', async function (assert) {
        this.service.pinColumn('organization');
        await this.service.saveConfiguration();

        this.service.resetConfiguration();

        assert.false(this.service.isColumnFixed('organization'));
        assert.true(this.service.isDefaultConfiguration);

        await this.service.saveConfiguration();

        assert.strictEqual(
          this.service.tableColumnFor('organization').isFixed,
          null,
        );
      });

      test('only reaches the table and the database once it is saved', async function (assert) {
        this.service.pinColumn('organization');

        assert.deepEqual(keysOf(this.service.columns), [
          'title',
          'organization',
        ]);

        await this.service.saveConfiguration();

        assert.deepEqual(keysOf(this.service.columns), [
          'organization',
          'title',
        ]);
        assert.true(this.service.columns[0].isFixed);
        assert.false(this.service.columns[1].isFixed);
        assert.true(this.service.tableColumnFor('organization').isFixed);
        assert.false(this.service.tableColumnFor('title').isFixed);
      });
    });

    module('attached columns', function (hooks) {
      hooks.beforeEach(function () {
        this.fields = buildAttachedFields();
        this.service.initialize(this.fields, CONTEXT);
      });

      test('an attached field is never a fixed column, even when it is flagged', async function (assert) {
        const description = this.service.configuration.find(
          (column) => column.key === 'description',
        );

        assert.false(description.isFixed);
      });

      test('deselecting a column also deselects the fields attached to it', async function (assert) {
        assert.deepEqual(draftSelection(this.service), [
          'title',
          'description',
          'organization',
          'organizationIcon',
        ]);

        this.service.deselectColumn('organization');

        assert.deepEqual(draftSelection(this.service), [
          'title',
          'description',
        ]);
      });

      test('setSelectedColumns drops an attached field without its own column', async function (assert) {
        this.service.setSelectedColumns(['organizationIcon']);

        assert.deepEqual(draftSelection(this.service), ['title']);
      });

      test('deselectAllColumns drops the attached fields of the fixed columns too', async function (assert) {
        this.service.deselectAllColumns();

        assert.deepEqual(draftSelection(this.service), ['title']);
      });

      test('isColumnSelectable follows the column an attached field belongs to', async function (assert) {
        const fieldFor = (key) =>
          this.fields.find((field) => field.key === key);

        assert.false(
          this.service.isColumnSelectable(fieldFor('title')),
          'a fixed column cannot be toggled',
        );
        assert.true(this.service.isColumnSelectable(fieldFor('description')));
        assert.true(
          this.service.isColumnSelectable(fieldFor('organizationIcon')),
        );

        this.service.deselectColumn('organization');

        assert.false(
          this.service.isColumnSelectable(fieldFor('organizationIcon')),
        );
      });
    });

    module('reorderColumns', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      test('reassigns the existing positions to the given key order', async function (assert) {
        this.service.reorderColumns(['organization', 'title']);

        const positions = Object.fromEntries(
          this.service.configuration.map((column) => [
            column.key,
            column.position,
          ]),
        );

        assert.strictEqual(positions.organization, 0);
        assert.strictEqual(positions.title, 3);
      });

      test('leaves columns outside the given keys untouched', async function (assert) {
        this.service.reorderColumns(['organization', 'title']);

        const positions = Object.fromEntries(
          this.service.configuration.map((column) => [
            column.key,
            column.position,
          ]),
        );

        assert.strictEqual(positions.description, 1);
        assert.strictEqual(positions.blueprint, 2);
        assert.strictEqual(positions.created, 4);
      });
    });

    module('persistence', function (hooks) {
      hooks.beforeEach(function () {
        this.service.initialize(this.fields, CONTEXT);
      });

      function tableColumnsByKey(fields) {
        return Object.fromEntries(
          fields.map((field) => [field.key, field.tableColumn]),
        );
      }

      test('writes sequential positions and the selection to the records', async function (assert) {
        this.service.reorderColumns(['organization', 'title']);
        await this.service.saveConfiguration();

        const records = tableColumnsByKey(this.fields);

        assert.deepEqual(
          keysOf(this.service.savedConfiguration),
          ['organization', 'description', 'blueprint', 'title', 'created'],
          'the draft is renumbered before it is written',
        );
        assert.strictEqual(records.organization.order, 0);
        assert.strictEqual(records.title.order, 3);
        assert.true(records.organization.isVisible);
        assert.strictEqual(
          records.created.isVisible,
          null,
          'an unchanged column keeps its empty override',
        );
      });

      test('only saves the records that actually changed', async function (assert) {
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();

        const records = tableColumnsByKey(this.fields);

        assert.strictEqual(records.organization.saveCount, 1);

        await this.service.saveConfiguration();

        assert.strictEqual(
          records.organization.saveCount,
          1,
          'a second save with an unchanged draft writes nothing',
        );
      });

      test('saveConfiguration promotes the draft to the saved configuration', async function (assert) {
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();

        assert.deepEqual(
          this.service.savedConfiguration,
          this.service.configuration,
        );
        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
        ]);
      });

      test('revertConfiguration restores the draft to the last saved configuration', async function (assert) {
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();
        this.service.selectAllColumns();
        this.service.revertConfiguration();

        assert.deepEqual(draftSelection(this.service), [
          'title',
          'description',
        ]);
        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
        ]);
      });

      test('resetConfiguration restores the default draft', async function (assert) {
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();
        this.service.resetConfiguration();

        assert.deepEqual(
          this.service.configuration,
          this.service.defaultConfiguration,
        );
        assert.true(draftSelection(this.service).includes('organization'));
      });

      test('resetConfiguration leaves the saved configuration untouched until saved', async function (assert) {
        this.service.deselectColumn('organization');
        await this.service.saveConfiguration();
        this.service.resetConfiguration();

        assert.false(savedSelection(this.service).includes('organization'));

        await this.service.saveConfiguration();

        assert.true(savedSelection(this.service).includes('organization'));
      });

      test('saving a draft that matches the defaults clears the overrides', async function (assert) {
        this.service.deselectColumn('organization');
        this.service.reorderColumns(['created', 'title']);
        await this.service.saveConfiguration();

        const records = tableColumnsByKey(this.fields);

        assert.strictEqual(records.title.order, 4);
        assert.false(records.organization.isVisible);

        this.service.resetConfiguration();
        await this.service.saveConfiguration();

        assert.deepEqual(
          Object.values(records).map((record) => record.order),
          [null, null, null, null, null],
          'restoring deletes the order override rather than rewriting it',
        );
        assert.deepEqual(
          Object.values(records).map((record) => record.isVisible),
          [null, null, null, null, null],
        );
      });

      test('reads the stored order and visibility back from the records', async function (assert) {
        this.service.initialize(
          buildFields({
            created: { isVisible: true },
            organization: { isVisible: false },
          }),
          'another-context',
        );

        assert.deepEqual(keysOf(this.service.selectedColumns), [
          'title',
          'description',
          'created',
        ]);
      });

      test('a fixed column stays selected even when hidden in the stored state', async function (assert) {
        this.service.initialize(
          buildFields({ title: { isVisible: false } }),
          'another-context',
        );

        assert.true(savedSelection(this.service).includes('title'));
      });
    });
  },
);
