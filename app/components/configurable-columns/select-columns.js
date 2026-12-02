import Component from '@glimmer/component';

import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';

import { byDefaultOrder } from 'frontend-openproceshuis/services/field';

export default class ConfigurableColumnsSelectColumns extends Component {
  @service('field') fieldService;
  @service('column-configuration') columnConfigurationService;

  @tracked searchFieldValue = '';

  get availableFields() {
    return this.fieldService
      .availableFieldsFor(this.args.context)
      .sort(byDefaultOrder)
      .map((field) => {
        return {
          key: field.key,
          label: field.label,
          category: field.category,
          helpText: field.helpText,
          isDisabled:
            !this.columnConfigurationService.isColumnSelectable(field),
        };
      });
  }

  get matchingFields() {
    const query = this.searchFieldValue?.trim().toLowerCase();

    if (!query) {
      return this.availableFields;
    }

    return this.availableFields.filter((field) => {
      return field.label?.toLowerCase().includes(query) ?? false;
    });
  }

  get fieldCategories() {
    const fieldsByCategory = new Map();

    for (const field of this.matchingFields) {
      const category = field.category ?? '';

      if (!fieldsByCategory.has(category)) {
        fieldsByCategory.set(category, []);
      }

      fieldsByCategory.get(category).push(field);
    }

    return Array.from(fieldsByCategory, ([label, fields]) => {
      return {
        label,
        name: `select-columns-${label.toLowerCase().replace(/\s+/g, '-')}`,
        fields,
      };
    });
  }

  get selectedColumns() {
    return this.columnConfigurationService.configuration
      .filter((column) => column.isSelected)
      .map((column) => column.key);
  }

  get areAllColumnsSelected() {
    return this.columnConfigurationService.areAllColumnsSelected;
  }

  @action
  updateSearchFieldValue(event) {
    this.searchFieldValue = event.target?.value;
  }

  @action
  toggleAllColumns() {
    this.columnConfigurationService.toggleAllColumns();
  }

  @action
  updateSelectedColumns(selectedKeys) {
    this.columnConfigurationService.setSelectedColumns(selectedKeys);
  }
}
