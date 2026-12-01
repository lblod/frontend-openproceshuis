import Service, { service } from '@ember/service';

import { tracked } from '@glimmer/tracking';
import { task } from 'ember-concurrency';

export function isAttachedField(field) {
  return Boolean(field.tooltipFor || field.iconFor);
}

export default class FieldService extends Service {
  @service store;

  @tracked availableFields = [];

  loadedContext = null;

  loadFieldsTask = task({ drop: true }, async (context) => {
    if (this.loadedContext === context) {
      return this.availableFields;
    }

    const tableColumns = await this.store.query('table-column', {
      include: 'field,tooltip-for,icon-for',
      filter: { field: { ':exact:context': context } },
      page: { size: 999 },
    });

    this.availableFields = await Promise.all(
      tableColumns.map((tableColumn) => this.toField(tableColumn)),
    );
    this.loadedContext = context;

    return this.availableFields;
  });

  async toField(tableColumn) {
    const [field, tooltipFor, iconFor] = await Promise.all([
      tableColumn.field,
      tableColumn.tooltipFor,
      tableColumn.iconFor,
    ]);

    return {
      key: field?.key,
      context: field?.context,
      label: field?.label,
      category: field?.category,
      resourcesPath: field?.resourcesPath,
      defaultOrder: field?.order,
      helpText: tableColumn.helpText,
      isSortable: tableColumn.isSortable,
      isDefault: tableColumn.isDefault,
      isFixed: tableColumn.isFixed,
      tooltipFor: tooltipFor?.key,
      iconFor: iconFor?.key,
      tableColumn,

      get order() {
        return tableColumn.order ?? field?.order;
      },
      get isVisible() {
        return tableColumn.isVisible;
      },
    };
  }

  availableFieldsFor(context) {
    return this.availableFields
      .filter((field) => field.context === context)
      .sort(
        (a, b) =>
          (a.order ?? Number.MAX_SAFE_INTEGER) -
          (b.order ?? Number.MAX_SAFE_INTEGER),
      );
  }

  fixedFieldsFor(context) {
    return this.availableFieldsFor(context).filter((field) => field.isFixed);
  }

  dynamicFieldsFor(context) {
    return this.availableFieldsFor(context).filter(
      (field) => !field.isFixed && !isAttachedField(field),
    );
  }
}
