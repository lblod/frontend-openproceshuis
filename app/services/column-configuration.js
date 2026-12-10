import Service from '@ember/service';

import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

import {
  byDefaultOrder,
  isAttachedField,
  isFixedField,
  mainFieldKeyOf,
} from 'frontend-openproceshuis/services/field';

export default class ColumnConfigurationService extends Service {
  @tracked configuration = [];
  @tracked savedConfiguration = [];

  fields = [];
  context = null;

  initialize(fields, context) {
    const isInitialized =
      this.context === context && this.savedConfiguration.length > 0;

    this.fields = fields;
    this.context = context;

    if (isInitialized) {
      return;
    }

    this.savedConfiguration = this.storedConfiguration;
    this.configuration = this.savedConfiguration;
  }

  @action
  revertConfiguration() {
    this.configuration = this.savedConfiguration;
  }

  get storedConfiguration() {
    return this.withAttachedColumnsResolved(
      this.fields.map((field, index) => {
        return {
          key: field.key,
          isFixed: isFixedField(field),
          isSelected: Boolean(
            isFixedField(field) || (field.isVisible ?? field.isDefault),
          ),
          position: index,
        };
      }),
    );
  }

  get defaultConfiguration() {
    return this.withAttachedColumnsResolved(
      [...this.fields].sort(byDefaultOrder).map((field, index) => {
        return {
          key: field.key,
          isFixed: isFixedField(field),
          isSelected: Boolean(field.isDefault),
          position: index,
        };
      }),
    );
  }

  withAttachedColumnsResolved(configuration) {
    const selectedKeys = new Set(
      configuration
        .filter((column) => column.isSelected)
        .map((column) => column.key),
    );

    return configuration.map((column) => {
      const field = this.fields.find((item) => item.key === column.key);
      const mainKey = field ? mainFieldKeyOf(field) : null;

      if (!mainKey || selectedKeys.has(mainKey)) {
        return column;
      }

      return { ...column, isSelected: false };
    });
  }

  isColumnSelectable(field) {
    const mainKey = mainFieldKeyOf(field);

    if (this.isColumnFixed(field.key)) {
      return false;
    }

    return !mainKey || this.isColumnSelected(mainKey);
  }

  isColumnSelected(key) {
    return Boolean(
      this.configuration.find((column) => column.key === key)?.isSelected,
    );
  }

  isColumnFixed(key) {
    return Boolean(
      this.configuration.find((column) => column.key === key)?.isFixed,
    );
  }

  @action
  resetConfiguration() {
    this.configuration = this.defaultConfiguration;
  }

  get sortedConfiguration() {
    return [...this.configuration].sort((a, b) => a.position - b.position);
  }

  get isDefaultConfiguration() {
    const draft = this.sortedConfiguration;
    const defaults = this.defaultConfiguration;

    return (
      draft.length === defaults.length &&
      draft.every(
        (column, index) =>
          column.key === defaults[index].key &&
          column.isSelected === defaults[index].isSelected &&
          column.isFixed === defaults[index].isFixed,
      )
    );
  }

  get isConfigurationChanged() {
    const draft = this.sortedConfiguration;
    const saved = [...this.savedConfiguration].sort(
      (a, b) => a.position - b.position,
    );

    return (
      draft.length !== saved.length ||
      draft.some(
        (column, index) =>
          column.key !== saved[index].key ||
          column.isSelected !== saved[index].isSelected ||
          column.isFixed !== saved[index].isFixed,
      )
    );
  }

  get selectedColumns() {
    return [...this.savedConfiguration]
      .sort((a, b) => a.position - b.position)
      .filter((column) => column.isSelected);
  }

  get columns() {
    const fields = this.selectedColumns
      .map((column) => {
        const field = this.fields.find((item) => item.key === column.key);

        if (!field) {
          return null;
        }

        return { ...field, isFixed: column.isFixed };
      })
      .filter(Boolean);

    return fields
      .filter((field) => !isAttachedField(field))
      .map((field) => {
        return {
          ...field,
          attachedFields: Object.fromEntries(
            fields
              .filter(
                (attached) =>
                  attached.tooltipFor === field.key ||
                  attached.iconFor === field.key,
              )
              .map((attached) => [attached.key, true]),
          ),
        };
      });
  }

  get areAllColumnsSelected() {
    return (
      this.configuration.length > 0 &&
      this.configuration.every((column) => column.isSelected)
    );
  }

  @action
  toggleAllColumns() {
    if (this.areAllColumnsSelected) {
      this.deselectAllColumns();
    } else {
      this.selectAllColumns();
    }
  }

  @action
  selectAllColumns() {
    this.configuration = this.configuration.map((column) => {
      return { ...column, isSelected: true };
    });
  }

  @action
  deselectAllColumns() {
    this.configuration = this.withAttachedColumnsResolved(
      this.configuration.map((column) => {
        return { ...column, isSelected: column.isFixed };
      }),
    );
  }

  @action
  setSelectedColumns(keys) {
    this.configuration = this.withAttachedColumnsResolved(
      this.configuration.map((column) => {
        return {
          ...column,
          isSelected: column.isFixed || keys.includes(column.key),
        };
      }),
    );
  }

  @action
  deselectColumn(key) {
    this.configuration = this.withAttachedColumnsResolved(
      this.configuration.map((column) => {
        if (column.key !== key) {
          return column;
        }

        return { ...column, isSelected: false, isFixed: false };
      }),
    );
  }

  @action
  unpinColumn(key) {
    this.configuration = this.configuration.map((column) => {
      if (column.key !== key) {
        return column;
      }

      return { ...column, isFixed: false };
    });
  }

  @action
  pinColumn(key) {
    const ordered = this.sortedConfiguration;
    const target = ordered.find((column) => column.key === key);

    if (!target) {
      return;
    }

    const positions = ordered.map((column) => column.position);
    const reordered = [
      target,
      ...ordered.filter((column) => column.isFixed && column.key !== key),
      ...ordered.filter((column) => !column.isFixed && column.key !== key),
    ];

    this.configuration = reordered.map((column, index) => {
      return {
        ...column,
        isFixed: column.key === key,
        isSelected: column.key === key ? true : column.isSelected,
        position: positions[index],
      };
    });
  }

  @action
  reorderColumns(keys) {
    const positions = this.configuration
      .filter((column) => keys.includes(column.key))
      .map((column) => column.position)
      .sort((a, b) => a - b);

    this.configuration = this.configuration.map((column) => {
      const index = keys.indexOf(column.key);

      if (index === -1) {
        return column;
      }

      return { ...column, position: positions[index] };
    });
  }

  tableColumnFor(key) {
    return this.fields.find((field) => field.key === key)?.tableColumn;
  }

  async saveConfiguration() {
    const configuration = this.sortedConfiguration.map((column, index) => {
      return { ...column, position: index };
    });

    const isRestoredToDefaults = this.isDefaultConfiguration;

    const savedColumns = new Map(
      this.savedConfiguration.map((column) => [column.key, column]),
    );

    const tableColumns = configuration
      .map((column) => {
        const tableColumn = this.tableColumnFor(column.key);

        if (!tableColumn) {
          return null;
        }

        if (isRestoredToDefaults) {
          tableColumn.resetToDefaults();

          return tableColumn;
        }

        const savedColumn = savedColumns.get(column.key);

        if (
          savedColumn &&
          savedColumn.position === column.position &&
          savedColumn.isSelected === column.isSelected &&
          savedColumn.isFixed === column.isFixed
        ) {
          return null;
        }

        tableColumn.order = column.position;
        tableColumn.isVisible = column.isSelected;
        tableColumn.isFixed = column.isFixed;

        return tableColumn;
      })
      .filter((tableColumn) => tableColumn?.hasDirtyAttributes);

    await Promise.all(tableColumns.map((tableColumn) => tableColumn.save()));

    this.configuration = configuration;
    this.savedConfiguration = configuration;
  }
}
