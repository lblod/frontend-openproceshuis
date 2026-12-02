import Component from '@glimmer/component';

import { action } from '@ember/object';
import { cached } from '@glimmer/tracking';
import { service } from '@ember/service';

export default class ConfigurableColumnsManageColumns extends Component {
  @service('field') fieldService;
  @service('column-configuration') columnConfigurationService;

  @cached
  get selectedKeys() {
    return new Set(
      this.columnConfigurationService.sortedConfiguration
        .filter((column) => column.isSelected)
        .map((column) => column.key),
    );
  }

  @cached
  get fixedColumns() {
    return this.fieldService
      .fixedFieldsFor(this.args.context)
      .flatMap((field) => [
        field,
        ...this.fieldService
          .attachedFieldsFor(this.args.context, field.key)
          .filter((attached) => this.selectedKeys.has(attached.key)),
      ]);
  }

  @cached
  get selectedColumns() {
    const dynamicFields = this.fieldService.dynamicFieldsFor(this.args.context);

    return this.columnConfigurationService.sortedConfiguration
      .filter((column) => column.isSelected)
      .map((column) => dynamicFields.find((field) => field.key === column.key))
      .filter(Boolean);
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
  removeColumn(key) {
    this.columnConfigurationService.deselectColumn(key);
  }

  @action
  resetConfiguration() {
    this.columnConfigurationService.resetConfiguration();
  }
}
