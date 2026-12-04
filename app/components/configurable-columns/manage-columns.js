import Component from '@glimmer/component';

import { action } from '@ember/object';
import { cached } from '@glimmer/tracking';
import { service } from '@ember/service';

import {
  isAttachedField,
  mainFieldKeyOf,
} from 'frontend-openproceshuis/services/field';

export default class ConfigurableColumnsManageColumns extends Component {
  @service('field') fieldService;
  @service('column-configuration') columnConfigurationService;

  get canEditFixedColumn() {
    return this.args.canEditFixedColumn ?? true;
  }

  @cached
  get fields() {
    return new Map(
      this.fieldService
        .availableFieldsFor(this.args.context)
        .map((field) => [field.key, field]),
    );
  }

  @cached
  get selectedConfiguration() {
    return this.columnConfigurationService.sortedConfiguration.filter(
      (column) => column.isSelected && this.fields.has(column.key),
    );
  }

  @cached
  get fixedColumns() {
    return this.selectedConfiguration
      .filter((column) => column.isFixed)
      .flatMap((column) => [
        this.toEntry(column),
        ...this.selectedConfiguration
          .filter(
            (attached) =>
              mainFieldKeyOf(this.fields.get(attached.key)) === column.key,
          )
          .map((attached) => this.toEntry(attached)),
      ]);
  }

  @cached
  get selectedColumns() {
    return this.selectedConfiguration
      .filter(
        (column) =>
          !column.isFixed && !isAttachedField(this.fields.get(column.key)),
      )
      .map((column) => this.toEntry(column));
  }

  toEntry(column) {
    const field = this.fields.get(column.key);

    return {
      key: column.key,
      label: field.label,
      helpText: field.helpText,
      isAttached: isAttachedField(field),
    };
  }

  @action
  updateColumnOrder({ sourceList, sourceIndex, targetList, targetIndex }) {
    if (sourceList === targetList && sourceIndex === targetIndex) {
      return;
    }

    const keys = this.selectedColumns.map((field) => field.key);
    const [movedKey] = keys.splice(sourceIndex, 1);
    keys.splice(targetIndex, 0, movedKey);

    this.columnConfigurationService.reorderColumns(keys);
  }

  @action
  pinColumn(key) {
    this.columnConfigurationService.pinColumn(key);
  }

  @action
  unpinColumn(key) {
    this.columnConfigurationService.unpinColumn(key);
  }

  @action
  removeColumn(key) {
    this.columnConfigurationService.deselectColumn(key);
  }

  @action
  resetConfiguration() {
    this.columnConfigurationService.resetConfiguration();
  }
}
