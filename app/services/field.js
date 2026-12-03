import Service, { service } from '@ember/service';

import { tracked } from '@glimmer/tracking';

export function isAttachedField(field) {
  return Boolean(field.tooltipFor || field.iconFor);
}

export function mainFieldKeyOf(field) {
  return field.tooltipFor ?? field.iconFor ?? null;
}

export function byDefaultOrder(a, b) {
  return (
    (a.defaultOrder ?? Number.MAX_SAFE_INTEGER) -
    (b.defaultOrder ?? Number.MAX_SAFE_INTEGER)
  );
}

export function isFixedField(field) {
  return Boolean(field.isFixed) && !isAttachedField(field);
}

export default class FieldService extends Service {
  @service store;

  @tracked availableFields = [];

  loadedContext = null;

  async loadFields(context) {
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
  }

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
      tooltipFor: tooltipFor?.key,
      iconFor: iconFor?.key,
      tableColumn,

      get order() {
        return tableColumn.order ?? field?.order;
      },
      get isVisible() {
        return tableColumn.isVisible;
      },
      get isFixed() {
        return tableColumn.isFixed;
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
    return this.availableFieldsFor(context).filter(isFixedField);
  }

  attachedFieldsFor(context, key) {
    return this.availableFieldsFor(context).filter(
      (field) => mainFieldKeyOf(field) === key,
    );
  }

  dynamicFieldsFor(context) {
    return this.availableFieldsFor(context).filter(
      (field) => !isFixedField(field) && !isAttachedField(field),
    );
  }
}
